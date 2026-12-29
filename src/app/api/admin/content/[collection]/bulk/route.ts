import { isCollectionId, type BulkAction } from "@/lib/content/collections";
import { adminRoute, json, readJson } from "@/lib/server/api";
import { bulkUpdate, CategoryInUseError } from "@/lib/server/store";

const ACTIONS: readonly unknown[] = ["publish", "hide", "delete", "reorder"] satisfies BulkAction[];
const MAX_IDS = 2000;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ collection: string }> }
) {
  return adminRoute(request, async () => {
    const { collection } = await params;
    if (!isCollectionId(collection)) return json({ error: "Not found." }, 404);
    const body = (await readJson(request)) as { action?: unknown; ids?: unknown } | null;
    const ids = body?.ids;
    if (
      !ACTIONS.includes(body?.action) ||
      !Array.isArray(ids) ||
      ids.length === 0 ||
      ids.length > MAX_IDS ||
      !ids.every((id) => typeof id === "string") ||
      new Set(ids).size !== ids.length
    ) {
      return json({ error: "Nothing was selected." }, 400);
    }
    try {
      await bulkUpdate(collection, body?.action as BulkAction, ids);
    } catch (error) {
      if (!(error instanceof CategoryInUseError)) throw error;
      return json({ error: error.message }, 409);
    }
    return json({ ok: true });
  });
}
