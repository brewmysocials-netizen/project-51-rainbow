import "server-only";
import { getAdmin, type Admin, type PasswordResult } from "./auth";

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Blocks cross-site requests, in addition to the SameSite=Strict cookie. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  try {
    return origin !== null && new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export const clientIp = (request: Request) => request.headers.get("cf-connecting-ip") ?? "unknown";

/** The answer to a wrong password from someone logged in. Not 401: their session is fine. */
export function passwordError(result: PasswordResult): Response | null {
  if (result === "limited") {
    return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
  }
  if (result === "invalid") return json({ error: "Your current password is not right." }, 400);
  return null;
}

/** For login and logout: applies the origin check and error handling only. */
export async function openRoute(
  request: Request,
  handler: () => Promise<Response>
): Promise<Response> {
  try {
    if (request.method !== "GET" && !isSameOrigin(request)) {
      return json({ error: "Request blocked." }, 403);
    }
    return await handler();
  } catch (error) {
    console.error("Admin request failed", error);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}

/** For everything else: also needs a login, and a password the admin chose themselves. */
export function adminRoute(
  request: Request,
  handler: (admin: Admin) => Promise<Response>,
  { allowTemporaryPassword = false } = {}
): Promise<Response> {
  return openRoute(request, async () => {
    const admin = await getAdmin();
    if (!admin) return json({ error: "Please log in again." }, 401);
    if (admin.mustChangePassword && !allowTemporaryPassword) {
      return json({ error: "Choose your own password first." }, 403);
    }
    return handler(admin);
  });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
