import { adminRoute, json } from "@/lib/server/api";
import { deleteMedia } from "@/lib/server/store";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  return adminRoute(request, async () => {
    const { key } = await params;
    if (!/^[0-9a-f-]{36}\.(jpg|png|webp|gif|pdf)$/.test(key)) {
      return json({ error: "Not found." }, 404);
    }
    return (await deleteMedia(key))
      ? json({ ok: true })
      : json({ error: "This file is still used on the website, so it was kept." }, 409);
  });
}
