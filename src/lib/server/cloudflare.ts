import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/** The parts of the D1 and R2 APIs this app uses. */
export interface D1Statement {
  bind(...values: (string | number | null)[]): D1Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}
export interface D1 {
  prepare(sql: string): D1Statement;
  batch(statements: D1Statement[]): Promise<{ meta: { changes: number } }[]>;
}
export interface R2 {
  put(
    key: string,
    value: ArrayBuffer,
    options: { httpMetadata: { contentType: string } }
  ): Promise<unknown>;
  get(key: string): Promise<{
    body: ReadableStream<Uint8Array>;
    size: number;
    httpMetadata?: { contentType?: string };
  } | null>;
  delete(key: string): Promise<void>;
  list(options: { cursor?: string }): Promise<{
    objects: { key: string; size: number; uploaded: Date }[];
    truncated: boolean;
    cursor?: string;
  }>;
}

/** Roughly where the visitor is, for example "Surat, IN". Empty when unknown. */
export async function visitorPlace(): Promise<string> {
  const { cf } = await getCloudflareContext({ async: true });
  const { city, country } = (cf ?? {}) as { city?: string; country?: string };
  return [city, country].filter(Boolean).join(", ").slice(0, 100);
}

export async function bindings(): Promise<{ DB: D1; MEDIA: R2 }> {
  const { env } = await getCloudflareContext({ async: true });
  const { DB, MEDIA } = env as unknown as { DB?: D1; MEDIA?: R2 };
  if (!DB || !MEDIA) throw new Error("The DB or MEDIA binding is missing.");
  return { DB, MEDIA };
}
