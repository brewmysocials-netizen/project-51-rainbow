import { clientIp, json, openRoute, readJson } from "@/lib/server/api";
import { login } from "@/lib/server/auth";

export async function POST(request: Request) {
  return openRoute(request, async () => {
    const body = (await readJson(request)) as { email?: unknown; password?: unknown } | null;
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    if (!email || !password || email.length > 254 || password.length > 256) {
      return json({ error: "Enter your email and password." }, 400);
    }
    const userAgent = request.headers.get("user-agent") ?? "";
    switch (await login(email, password, clientIp(request), userAgent)) {
      case "limited":
        return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
      case "invalid":
        return json({ error: "That email or password is not right." }, 401);
      case "expired":
        return json(
          { error: "This temporary password has run out. Ask a teammate to reset it again." },
          401
        );
      default:
        return json({ ok: true });
    }
  });
}
