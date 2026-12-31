import { isCollectionId, parseEntry } from "@/lib/content/collections";
import { adminRoute, json, readJson } from "@/lib/server/api";
import { editableCollection, SlugTakenError, updateEntry } from "@/lib/server/store";

type Context = { params: Promise<{ collection: string; id: string }> };

export async function PUT(request: Request, { params }: Context) {
  return adminRoute(request, async () => {
    const { collection, id } = await params;
    if (!isCollectionId(collection)) return json({ error: "Not found." }, 404);
    const definition = await editableCollection(collection);
    const parsed = parseEntry(definition, await readJson(request));
    if (!parsed.ok) return json({ error: "Check the marked fields.", fields: parsed.errors }, 400);
    try {
      const found = await updateEntry(definition, id, parsed.value);
      return found ? json({ id }) : json({ error: "This item no longer exists." }, 404);
    } catch (error) {
      if (!(error instanceof SlugTakenError)) throw error;
      return json(
        { error: "Check the marked fields.", fields: { slug: "This web address is already used." } },
        409
      );
    }
  });
}
