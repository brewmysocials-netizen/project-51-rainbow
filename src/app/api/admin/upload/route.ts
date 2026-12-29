import { adminRoute, json } from "@/lib/server/api";
import { bindings } from "@/lib/server/cloudflare";

const MB = 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * MB;
const MAX_PDF_BYTES = 20 * MB;

/** Identifies the file from its contents; the file name and type sent are not trusted. */
function detectFile(bytes: Uint8Array): { ext: string; type: string } | null {
  const ascii = (start: number, end: number) =>
    String.fromCharCode(...bytes.subarray(start, end));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", type: "image/jpeg" };
  }
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return { ext: "png", type: "image/png" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  if (ascii(0, 5) === "%PDF-") return { ext: "pdf", type: "application/pdf" };
  if (ascii(0, 4) === "GIF8") return { ext: "gif", type: "image/gif" };
  return null;
}

export async function POST(request: Request) {
  return adminRoute(request, async () => {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_PDF_BYTES) {
      return json({ error: "Files must be 20 MB or smaller." }, 413);
    }
    const buffer = await request.arrayBuffer();
    const file = detectFile(new Uint8Array(buffer));
    if (!file) return json({ error: "Use a JPG, PNG, WebP or GIF image, or a PDF." }, 415);
    const isPdf = file.ext === "pdf";
    if (buffer.byteLength > (isPdf ? MAX_PDF_BYTES : MAX_IMAGE_BYTES)) {
      return json(
        { error: isPdf ? "PDFs must be 20 MB or smaller." : "Images must be 5 MB or smaller." },
        413
      );
    }
    const { MEDIA } = await bindings();
    const key = `${crypto.randomUUID()}.${file.ext}`;
    await MEDIA.put(key, buffer, { httpMetadata: { contentType: file.type } });
    return json({ path: `/media/${key}` }, 201);
  });
}
