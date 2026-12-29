export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; fields: Record<string, string> };

export async function api<T = unknown>(
  url: string,
  method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
  body?: unknown
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method,
      ...(body instanceof Blob
        ? { body }
        : body !== undefined && {
            body: JSON.stringify(body),
            headers: { "Content-Type": "application/json" },
          }),
    });
    const data = await response.json();
    if (response.ok) return { ok: true, data };
    return {
      ok: false,
      status: response.status,
      error: data.error ?? "Something went wrong. Please try again.",
      fields: data.fields ?? {},
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: "Could not reach the server. Check your connection and try again.",
      fields: {},
    };
  }
}

const MAX_SIDE = 1600;

/** Shrinks large photos and converts them to WebP. GIFs are left alone to keep animation. */
export async function prepareImage(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.85)
  );
  if (!blob) throw new Error("Could not convert the image.");
  return blob;
}

/** Uploads an image (shrunk first) or a PDF, and returns its address on the website. */
export async function uploadFile(file: File): Promise<ApiResult<{ path: string }>> {
  let body: Blob = file;
  if (file.type !== "application/pdf") {
    try {
      body = await prepareImage(file);
    } catch {
      return {
        ok: false,
        status: 0,
        error: "This file could not be read as an image. Use a JPG, PNG, WebP or GIF.",
        fields: {},
      };
    }
  }
  return api("/api/admin/upload", "POST", body);
}
