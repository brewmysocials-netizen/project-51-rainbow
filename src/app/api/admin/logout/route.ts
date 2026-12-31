import { json, openRoute } from "@/lib/server/api";
import { logout } from "@/lib/server/auth";

export async function POST(request: Request) {
  return openRoute(request, async () => {
    await logout();
    return json({ ok: true });
  });
}
