import { adminRoute, json } from "@/lib/server/api";
import { listAll } from "@/lib/server/store";

export async function GET(request: Request) {
  return adminRoute(request, async () => json({ content: await listAll() }));
}
