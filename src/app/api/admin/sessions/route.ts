import { adminRoute, json, readJson } from "@/lib/server/api";
import { endSessions } from "@/lib/server/auth";

/** Logs out one device ({ id }) or every device of a member ({ email }), except the one asking. */
export async function DELETE(request: Request) {
  return adminRoute(request, async ({ sessionId }) => {
    const body = (await readJson(request)) as { id?: unknown; email?: unknown } | null;
    if (typeof body?.id === "string" && body.id && body.id !== sessionId) {
      return json({ count: await endSessions({ id: body.id }) });
    }
    if (typeof body?.email === "string" && body.email) {
      return json({ count: await endSessions({ email: body.email }) });
    }
    return json({ error: "Nothing was selected." }, 400);
  });
}
