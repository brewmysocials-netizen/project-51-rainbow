import { adminRoute, json } from "@/lib/server/api";
import { listMedia } from "@/lib/server/store";

export async function GET(request: Request) {
  return adminRoute(request, async () => json({ files: await listMedia() }));
}
