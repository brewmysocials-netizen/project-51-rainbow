import { adminRoute, clientIp, json, passwordError, readJson } from "@/lib/server/api";
import {
  addMember,
  confirmPassword,
  listTeam,
  removeMember,
  resetMember,
  type Admin,
} from "@/lib/server/auth";

interface Input {
  email: string;
  name: string;
}

export async function GET(request: Request) {
  return adminRoute(request, async ({ sessionId }) => json({ team: await listTeam(sessionId) }));
}

/**
 * Every change to the team needs the admin's own password again, so an unattended
 * computer cannot be used to take over the dashboard.
 */
function teamChange(request: Request, change: (input: Input, admin: Admin) => Promise<Response>) {
  return adminRoute(request, async (admin) => {
    const body = (await readJson(request)) as Record<string, unknown> | null;
    const text = (name: string) => {
      const value = body?.[name];
      return typeof value === "string" ? value : "";
    };
    const email = text("email").trim().toLowerCase();
    const name = text("name").trim();
    const password = text("password");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) {
      return json({ error: "Enter a valid email address." }, 400);
    }
    if (!password || password.length > 256) {
      return json({ error: "Enter your current password." }, 400);
    }
    const failed = passwordError(await confirmPassword(admin.email, password, clientIp(request)));
    return failed ?? change({ email, name }, admin);
  });
}

/** Adds someone and returns their temporary password, which is not shown again. */
export async function POST(request: Request) {
  return teamChange(request, async ({ email, name }) => {
    if (!name || name.length > 80) return json({ error: "Enter their name." }, 400);
    const temporaryPassword = await addMember(email, name);
    return temporaryPassword
      ? json({ temporaryPassword }, 201)
      : json({ error: "This email is already on the team." }, 409);
  });
}

/** Resets someone's password. */
export async function PUT(request: Request) {
  return teamChange(request, async ({ email }, admin) => {
    if (email === admin.email) {
      return json({ error: "Change your own password on the Account page." }, 400);
    }
    const temporaryPassword = await resetMember(email);
    return temporaryPassword
      ? json({ temporaryPassword })
      : json({ error: "This person is no longer on the team." }, 404);
  });
}

export async function DELETE(request: Request) {
  return teamChange(request, async ({ email }, admin) => {
    // This also means the last admin can never be removed.
    if (email === admin.email) return json({ error: "You cannot remove yourself." }, 400);
    await removeMember(email);
    return json({ ok: true });
  });
}
