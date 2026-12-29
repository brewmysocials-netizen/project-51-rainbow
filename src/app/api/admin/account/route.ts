import { adminRoute, clientIp, json, passwordError, readJson } from "@/lib/server/api";
import { changePassword } from "@/lib/server/auth";

/** Changes your own password. */
export async function PUT(request: Request) {
  return adminRoute(
    request,
    async ({ email }) => {
      const body = (await readJson(request)) as { current?: unknown; next?: unknown } | null;
      const current = typeof body?.current === "string" ? body.current : "";
      const next = typeof body?.next === "string" ? body.next : "";
      if (!current || current.length > 256) {
        return json({ error: "Enter your current password." }, 400);
      }
      if (next.length < 14 || next.length > 256) {
        return json({ error: "Use between 14 and 256 characters for the new password." }, 400);
      }
      if (next === current) return json({ error: "Choose a password you have not used yet." }, 400);
      const result = await changePassword(email, current, next, clientIp(request));
      return passwordError(result) ?? json({ ok: true });
    },
    { allowTemporaryPassword: true }
  );
}
