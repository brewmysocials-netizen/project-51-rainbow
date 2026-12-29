import { isCollectionId, parseEntry } from "@/lib/content/collections";
import { adminRoute, json, readJson } from "@/lib/server/api";
import { createEntry, editableCollection, SlugTakenError } from "@/lib/server/store";

type Context = { params: Promise<{ collection: string }> };

export async function POST(request: Request, { params }: Context) {
  return adminRoute(request, async () => {
    const { collection } = await params;
    if (!isCollectionId(collection)) return json({ error: "Not found." }, 404);
    const definition = await editableCollection(collection);
    const parsed = parseEntry(definition, await readJson(request));
    if (!parsed.ok) return json({ error: "Check the marked fields.", fields: parsed.errors }, 400);
    try {
      return json({ id: await createEntry(definition, parsed.value) }, 201);
    } catch (error) {
      if (!(error instanceof SlugTakenError)) throw error;
      return json(
        { error: "Check the marked fields.", fields: { slug: "This web address is already used." } },
        409
      );
    }
  });
}
