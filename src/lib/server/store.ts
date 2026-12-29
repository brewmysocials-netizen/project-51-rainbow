import "server-only";
import {
  COLLECTION_IDS,
  COLLECTIONS,
  categoriesOf,
  slugify,
  withCategories,
  type BulkAction,
  type Collection,
  type CollectionId,
  type Entry,
  type EntryData,
  type EntryInput,
  type MediaFile,
} from "@/lib/content/collections";
import { bindings, type D1 } from "./cloudflare";

interface Row {
  id: string;
  position: number;
  published: number;
  data: string;
  updated_at: number;
}

export class SlugTakenError extends Error {}
/** The message is shown to the admin. */
export class CategoryInUseError extends Error {}

const toEntry = (row: Row): Entry => ({
  id: row.id,
  position: row.position,
  published: row.published === 1,
  data: JSON.parse(row.data) as EntryData,
  updatedAt: row.updated_at,
});

const SELECT =
  "SELECT id, position, published, data, updated_at FROM entries WHERE collection = ?";

export async function listEntries(collection: CollectionId): Promise<Entry[]> {
  const { DB } = await bindings();
  const { results } = await DB.prepare(`${SELECT} ORDER BY position, created_at, id`)
    .bind(collection)
    .all<Row>();
  return results.map(toEntry);
}

const cache = new Map<CollectionId, { version: number; entries: Entry[] }>();

/**
 * Published entries. Each call reads one version row; the full list is only read again
 * after an edit, so pages are always current without scanning the table on every visit.
 */
export async function listPublished(collection: CollectionId): Promise<Entry[]> {
  const { DB } = await bindings();
  const row = await DB.prepare("SELECT version FROM content_versions WHERE collection = ?")
    .bind(collection)
    .first<{ version: number }>();
  if (!row) throw new Error(`No version row for ${collection}.`);
  const cached = cache.get(collection);
  if (cached?.version === row.version) return cached.entries;
  const entries = (await listEntries(collection)).filter((e) => e.published);
  cache.set(collection, { version: row.version, entries });
  return entries;
}

const bumpVersion = (DB: D1, collection: CollectionId) =>
  DB.prepare(
    "UPDATE content_versions SET version = version + 1 WHERE collection = ?"
  ).bind(collection);

const slugOf = (data: EntryData) => (typeof data.slug === "string" ? data.slug : null);

function rethrow(error: unknown): never {
  if (String(error).includes("UNIQUE constraint failed: entries.collection, entries.slug")) {
    throw new SlugTakenError();
  }
  throw error;
}

export async function createEntry(
  collection: Collection,
  input: EntryInput
): Promise<string> {
  const { DB } = await bindings();
  const id = crypto.randomUUID();
  const now = Date.now();
  const nextPosition =
    collection.newEntries === "first"
      ? "(SELECT COALESCE(MIN(position), 1) - 1 FROM entries WHERE collection = ?2)"
      : "(SELECT COALESCE(MAX(position), 0) + 1 FROM entries WHERE collection = ?2)";
  try {
    await DB.batch([
      DB.prepare(
        `INSERT INTO entries (id, collection, slug, position, published, data, created_at, updated_at)
         VALUES (?1, ?2, ?3, COALESCE(?4, ${nextPosition}), ?5, ?6, ?7, ?7)`
      ).bind(
        id,
        collection.id,
        slugOf(input.data),
        input.position,
        input.published ? 1 : 0,
        JSON.stringify(input.data),
        now
      ),
      bumpVersion(DB, collection.id),
    ]);
  } catch (error) {
    rethrow(error);
  }
  return id;
}

/** Every entry in every collection, hidden ones included. Only for the admin area. */
export async function listAll(): Promise<Record<CollectionId, Entry[]>> {
  const { DB } = await bindings();
  const { results } = await DB.prepare(
    `SELECT id, collection, position, published, data, updated_at FROM entries
     ORDER BY position, created_at, id`
  ).all<Row & { collection: CollectionId }>();
  const all = Object.fromEntries(COLLECTION_IDS.map((id) => [id, []])) as unknown as Record<
    CollectionId,
    Entry[]
  >;
  for (const row of results) all[row.collection]?.push(toEntry(row));
  return all;
}

/** Returns false when the entry does not exist. */
export async function updateEntry(
  collection: Collection,
  id: string,
  input: EntryInput
): Promise<boolean> {
  const { DB } = await bindings();
  try {
    const [updated] = await DB.batch([
      DB.prepare(
        `UPDATE entries SET slug = ?1, position = COALESCE(?2, position), published = ?3,
         data = ?4, updated_at = ?5
         WHERE collection = ?6 AND id = ?7 AND (?8 = 0 OR slug = ?1)`
      ).bind(
        slugOf(input.data),
        input.position,
        input.published ? 1 : 0,
        JSON.stringify(input.data),
        Date.now(),
        collection.id,
        id,
        // A category keeps its slug, because products and posts refer to it.
        collection.parent ? 1 : 0
      ),
      bumpVersion(DB, collection.id),
    ]);
    return updated.meta.changes > 0;
  } catch (error) {
    rethrow(error);
  }
}

/** The collection with its current category choices filled in. */
export async function editableCollection(id: CollectionId): Promise<Collection> {
  const source = categoriesOf(COLLECTIONS[id]);
  return source
    ? withCategories(COLLECTIONS[id], await listEntries(source))
    : COLLECTIONS[id];
}

/** Stops a category from being deleted while products or posts still use it. */
async function checkUnused(collection: CollectionId, ids: string[]): Promise<void> {
  const { parent } = COLLECTIONS[collection];
  if (!parent) return;
  const [categories, entries] = await Promise.all([listEntries(collection), listEntries(parent)]);
  for (const { id, data } of categories) {
    if (!ids.includes(id)) continue;
    const used = entries.filter((e) => slugify(String(e.data.category)) === data.slug).length;
    if (used) {
      const what = parent === "products" ? "product" : "blog post";
      throw new CategoryInUseError(
        `“${data.name}” still has ${used} ${what}${used === 1 ? "" : "s"}. Move them to another category first.`
      );
    }
  }
}

/**
 * Applies one action to many entries. "reorder" expects ids in their new order; entries that
 * are not listed keep their place, so a filtered list can be reordered too.
 */
export async function bulkUpdate(
  collection: CollectionId,
  action: BulkAction,
  ids: string[]
): Promise<void> {
  const { DB } = await bindings();
  // Ids are passed as one JSON value because D1 limits parameters and queries per request.
  const where = "WHERE collection = ?1 AND id IN (SELECT value FROM json_each(?2))";
  const list = JSON.stringify(ids);
  let change: ReturnType<D1["prepare"]>;
  if (action === "delete") {
    await checkUnused(collection, ids);
    change = DB.prepare(`DELETE FROM entries ${where}`).bind(collection, list);
  } else if (action === "reorder") {
    const current = (await listEntries(collection)).map((entry) => entry.id);
    const known = new Set(current);
    const queue = ids.filter((id) => known.has(id));
    const moving = new Set(queue);
    const order = current.map((id) => (moving.has(id) ? (queue.shift() ?? id) : id));
    change = DB.prepare(
      `UPDATE entries SET position = (SELECT key + 1 FROM json_each(?2) WHERE value = entries.id)
       ${where}`
    ).bind(collection, JSON.stringify(order));
  } else {
    change = DB.prepare(`UPDATE entries SET published = ?3, updated_at = ?4 ${where}`).bind(
      collection,
      list,
      action === "publish" ? 1 : 0,
      Date.now()
    );
  }
  await DB.batch([change, bumpVersion(DB, collection)]);
}

export async function listMedia(): Promise<MediaFile[]> {
  const { MEDIA } = await bindings();
  const files: MediaFile[] = [];
  let cursor: string | undefined;
  do {
    const page = await MEDIA.list({ cursor });
    for (const file of page.objects) {
      files.push({
        path: `/media/${file.key}`,
        size: file.size,
        uploadedAt: new Date(file.uploaded).getTime(),
      });
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return files.sort((a, b) => b.uploadedAt - a.uploadedAt);
}

/** Deletes an uploaded file. Returns false, and keeps it, while an entry still uses it. */
export async function deleteMedia(key: string): Promise<boolean> {
  const { DB, MEDIA } = await bindings();
  const used = await DB.prepare("SELECT id FROM entries WHERE instr(data, ?) > 0 LIMIT 1")
    .bind(`/media/${key}`)
    .first<{ id: string }>();
  if (used) return false;
  await MEDIA.delete(key);
  return true;
}
