import { bindings } from "@/lib/server/cloudflare";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const { key } = await params;
  const missing = () =>
    new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp|gif|pdf)$/.test(key)) return missing();
  const { MEDIA } = await bindings();
  const file = await MEDIA.get(key);
  if (!file) return missing();
  return new Response(file.body, {
    headers: {
      "Content-Type": file.httpMetadata?.contentType ?? "application/octet-stream",
      "Content-Length": String(file.size),
      // Every upload gets a new random name, so a file never changes.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
