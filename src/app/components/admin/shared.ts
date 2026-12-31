import {
  categoriesOf,
  COLLECTIONS,
  slugify,
  withCategories,
  type Collection,
  type CollectionId,
  type Entry,
} from "@/lib/content/collections";

export type Content = Record<CollectionId, Entry[]>;
export type Notify = (text: string, bad?: boolean) => void;

export const asText = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : "";

export const titleOf = (id: CollectionId, entry: Entry) =>
  asText(entry.data[COLLECTIONS[id].titleField]) || "Untitled";

export const imageOf = (id: CollectionId, entry: Entry) =>
  asText(entry.data[COLLECTIONS[id].imageField]);

/** The collection with its current category choices filled in. */
export function collectionFor(id: CollectionId, content: Content): Collection {
  const source = categoriesOf(COLLECTIONS[id]);
  return source ? withCategories(COLLECTIONS[id], content[source]) : COLLECTIONS[id];
}

/** The products or posts in a category. */
export function membersOf(id: CollectionId, category: Entry, content: Content): Entry[] {
  const { parent } = COLLECTIONS[id];
  if (!parent) return [];
  return content[parent].filter(
    (entry) => slugify(asText(entry.data.category)) === category.data.slug
  );
}

/** The small line under a title: the category, date or row, or how full a category is. */
export function groupOf(id: CollectionId, entry: Entry, content: Content): string {
  const { parent } = COLLECTIONS[id];
  if (parent) return itemName(COLLECTIONS[parent], membersOf(id, entry, content).length);
  const collection = collectionFor(id, content);
  const field = collection.fields.find((f) => f.name === collection.subtitleField);
  if (!field) return "";
  const value = asText(entry.data[field.name]);
  if (field.type === "date" && value) {
    return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-IN", {
      dateStyle: "medium",
      timeZone: "UTC",
    });
  }
  const wanted = field.optionsFrom ? slugify(value) : value;
  return field.options?.find((o) => o.value === wanted)?.label ?? value;
}

export function publicPath(id: CollectionId, entry: Entry): string {
  const { path } = COLLECTIONS[id];
  const { slug, category } = entry.data;
  if (id === "product-categories") return `${path}/${asText(slug)}`;
  if (id === "blogs" && slug) return `${path}/${asText(slug)}`;
  if (id === "products" && category) return `${path}/${asText(category)}`;
  return path;
}

export function ago(time: number | undefined): string {
  if (!time) return "";
  const minutes = Math.round((Date.now() - time) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
  if (minutes < 60 * 24 * 7) {
    const days = Math.round(minutes / 60 / 24);
    return `${days} ${days === 1 ? "day" : "days"} ago`;
  }
  return new Date(time).toLocaleDateString("en-IN", { dateStyle: "medium" });
}

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const itemName = (collection: Collection, n: number) =>
  count(n, collection.singular, collection.parent ? collection.label.toLowerCase() : undefined);
