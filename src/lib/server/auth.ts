import "server-only";
import { cookies } from "next/headers";
import type { TeamMember } from "@/lib/content/team";
import { bindings, visitorPlace, type D1 } from "./cloudflare";

// The __Host- prefix makes browsers require Secure, Path=/ and no Domain.
const COOKIE = "__Host-admin_session";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IP = 10;
const MAX_PER_EMAIL = 50;
const SEEN_EVERY_MS = 5 * 60 * 1000;
const TEMP_PASSWORD_MS = 7 * 24 * 60 * 60 * 1000;
// Enough of the token hash to name a session without revealing the whole hash.
const SESSION_ID_LENGTH = 24;

const toHex = (bytes: ArrayBuffer | Uint8Array) =>
  Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (hex: string) =>
  Uint8Array.from(hex.match(/../g) ?? [], (pair) => parseInt(pair, 16));

const sha256 = async (value: string) =>
  toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));

// Same format as scripts/set-admin-password.mjs. Workers allow at most 100,000 iterations.
const DUMMY_HASH = `pbkdf2-sha256$100000$${"00".repeat(16)}$${"00".repeat(32)}`;

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iterations, salt, expectedHex] = stored.split("$");
  if (scheme !== "pbkdf2-sha256") return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const actual = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt: fromHex(salt), iterations: Number(iterations) },
      key,
      256
    )
  );
  const expected = fromHex(expectedHex);
  let diff = actual.length ^ expected.length;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}

export type PasswordResult = "ok" | "invalid" | "limited";

/** Counts a password attempt and reports whether there have been too many. */
async function isLimited(DB: D1, email: string, ip: string): Promise<boolean> {
  const now = Date.now();
  // Record the attempt before checking it, so parallel guesses all count.
  await DB.batch([
    DB.prepare("DELETE FROM login_attempts WHERE created_at < ?").bind(now - WINDOW_MS),
    DB.prepare("INSERT INTO login_attempts (ip, email, created_at) VALUES (?, ?, ?)").bind(
      ip,
      email,
      now
    ),
  ]);
  const count = await DB.prepare(
    `SELECT COALESCE(SUM(ip = ?1), 0) AS byIp, COALESCE(SUM(email = ?2), 0) AS byEmail
     FROM login_attempts`
  )
    .bind(ip, email)
    .first<{ byIp: number; byEmail: number }>();
  return !count || count.byIp > MAX_PER_IP || count.byEmail > MAX_PER_EMAIL;
}

const clearAttempts = (DB: D1, email: string, ip: string) =>
  DB.prepare("DELETE FROM login_attempts WHERE ip = ? AND email = ?").bind(ip, email);

export async function login(
  email: string,
  password: string,
  ip: string,
  userAgent: string
): Promise<PasswordResult | "expired"> {
  const { DB } = await bindings();
  const now = Date.now();
  if (await isLimited(DB, email, ip)) return "limited";

  const user = await DB.prepare(
    "SELECT password_hash, temp_expires_at FROM admin_users WHERE email = ?"
  )
    .bind(email)
    .first<{ password_hash: string; temp_expires_at: number | null }>();
  // Always do the hashing work, so timing does not reveal which emails exist.
  const matches = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !matches) return "invalid";
  if (user.temp_expires_at !== null && user.temp_expires_at < now) return "expired";

  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  await DB.batch([
    DB.prepare("DELETE FROM admin_sessions WHERE expires_at < ?").bind(now),
    DB.prepare(
      `INSERT INTO admin_sessions
       (token_hash, email, expires_at, created_at, last_seen_at, user_agent, place)
       VALUES (?1, ?2, ?3, ?4, ?4, ?5, ?6)`
    ).bind(
      await sha256(token),
      email,
      now + SESSION_MS,
      now,
      userAgent.slice(0, 300),
      await visitorPlace()
    ),
    clearAttempts(DB, email, ip),
  ]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
  return "ok";
}

export interface Admin {
  email: string;
  name: string;
  /** Still using a temporary password. Nothing else is allowed until it is replaced. */
  mustChangePassword: boolean;
  sessionId: string;
}

/** The logged-in admin, or null. */
export async function getAdmin(): Promise<Admin | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const { DB } = await bindings();
  const now = Date.now();
  const hash = await sha256(token);
  const row = await DB.prepare(
    `SELECT u.email, u.name, u.temp_expires_at, s.last_seen_at
     FROM admin_sessions s JOIN admin_users u ON u.email = s.email
     WHERE s.token_hash = ? AND s.expires_at > ?`
  )
    .bind(hash, now)
    .first<{ email: string; name: string; temp_expires_at: number | null; last_seen_at: number }>();
  if (!row) return null;
  if (now - row.last_seen_at > SEEN_EVERY_MS) {
    await DB.prepare("UPDATE admin_sessions SET last_seen_at = ? WHERE token_hash = ?")
      .bind(now, hash)
      .run();
  }
  return {
    email: row.email,
    name: row.name,
    mustChangePassword: row.temp_expires_at !== null,
    sessionId: hash.slice(0, SESSION_ID_LENGTH),
  };
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    const { DB } = await bindings();
    await DB.prepare("DELETE FROM admin_sessions WHERE token_hash = ?")
      .bind(await sha256(token))
      .run();
  }
  jar.set(COOKIE, "", { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 0 });
}

async function hashPassword(password: string): Promise<string> {
  const iterations = 100_000;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const hash = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    key,
    256
  );
  return `pbkdf2-sha256$${iterations}$${toHex(salt)}$${toHex(hash)}`;
}

const currentTokenHash = async () => sha256((await cookies()).get(COOKIE)?.value ?? "");

/** Checks the password again before a sensitive change, with the same limits as logging in. */
export async function confirmPassword(
  email: string,
  password: string,
  ip: string
): Promise<PasswordResult> {
  const { DB } = await bindings();
  if (await isLimited(DB, email, ip)) return "limited";
  const user = await DB.prepare("SELECT password_hash FROM admin_users WHERE email = ?")
    .bind(email)
    .first<{ password_hash: string }>();
  if (!user || !(await verifyPassword(password, user.password_hash))) return "invalid";
  await clearAttempts(DB, email, ip).run();
  return "ok";
}

/** Changes the password and logs out every other device. */
export async function changePassword(
  email: string,
  current: string,
  next: string,
  ip: string
): Promise<PasswordResult> {
  const checked = await confirmPassword(email, current, ip);
  if (checked !== "ok") return checked;
  const { DB } = await bindings();
  await DB.batch([
    DB.prepare(
      `UPDATE admin_users SET password_hash = ?, updated_at = ?, temp_expires_at = NULL
       WHERE email = ?`
    ).bind(await hashPassword(next), Date.now(), email),
    DB.prepare("DELETE FROM admin_sessions WHERE email = ? AND token_hash <> ?").bind(
      email,
      await currentTokenHash()
    ),
  ]);
  return "ok";
}

/** Twenty random characters in groups of five, without ones that look alike. */
function temporaryPassword(): string {
  const letters = "abcdefghjkmnpqrstuvwxyz23456789"; // 31 characters
  let password = "";
  while (password.length < 20) {
    for (const byte of crypto.getRandomValues(new Uint8Array(32))) {
      // 248 is a multiple of 31, so every character is equally likely.
      if (byte < 248 && password.length < 20) password += letters[byte % 31];
    }
  }
  return password.match(/.{5}/g)!.join("-");
}

export async function listTeam(currentSessionId: string): Promise<TeamMember[]> {
  const { DB } = await bindings();
  const [users, sessions] = await Promise.all([
    DB.prepare(
      "SELECT email, name, created_at, temp_expires_at FROM admin_users ORDER BY created_at, email"
    ).all<{ email: string; name: string; created_at: number; temp_expires_at: number | null }>(),
    DB.prepare(
      `SELECT substr(token_hash, 1, ${SESSION_ID_LENGTH}) AS id, email, created_at, last_seen_at,
              user_agent, place
       FROM admin_sessions WHERE expires_at > ? ORDER BY last_seen_at DESC`
    )
      .bind(Date.now())
      .all<{
        id: string;
        email: string;
        created_at: number;
        last_seen_at: number;
        user_agent: string;
        place: string;
      }>(),
  ]);
  return users.results.map((user) => ({
    email: user.email,
    name: user.name,
    createdAt: user.created_at,
    temporaryUntil: user.temp_expires_at,
    sessions: sessions.results
      .filter((session) => session.email === user.email)
      .map((session) => ({
        id: session.id,
        current: session.id === currentSessionId,
        createdAt: session.created_at,
        lastSeenAt: session.last_seen_at,
        userAgent: session.user_agent,
        place: session.place,
      })),
  }));
}

/** Returns the temporary password, or null when the email is already on the team. */
export async function addMember(email: string, name: string): Promise<string | null> {
  const { DB } = await bindings();
  const password = temporaryPassword();
  const now = Date.now();
  const { meta } = await DB.prepare(
    `INSERT INTO admin_users (email, name, password_hash, created_at, updated_at, temp_expires_at)
     VALUES (?1, ?2, ?3, ?4, ?4, ?5) ON CONFLICT (email) DO NOTHING`
  )
    .bind(email, name, await hashPassword(password), now, now + TEMP_PASSWORD_MS)
    .run();
  return meta.changes ? password : null;
}

/** Gives a member a new temporary password and logs them out everywhere. Null if not found. */
export async function resetMember(email: string): Promise<string | null> {
  const { DB } = await bindings();
  const password = temporaryPassword();
  const now = Date.now();
  const [updated] = await DB.batch([
    DB.prepare(
      "UPDATE admin_users SET password_hash = ?, updated_at = ?, temp_expires_at = ? WHERE email = ?"
    ).bind(await hashPassword(password), now, now + TEMP_PASSWORD_MS, email),
    DB.prepare("DELETE FROM admin_sessions WHERE email = ?").bind(email),
  ]);
  return updated.meta.changes ? password : null;
}

export async function removeMember(email: string): Promise<void> {
  const { DB } = await bindings();
  await DB.batch([
    DB.prepare("DELETE FROM admin_users WHERE email = ?").bind(email),
    DB.prepare("DELETE FROM admin_sessions WHERE email = ?").bind(email),
  ]);
}

/**
 * Logs out one device, or all of a member's devices except the one asking.
 * Returns how many were logged out.
 */
export async function endSessions(target: { id: string } | { email: string }): Promise<number> {
  const { DB } = await bindings();
  const statement =
    "id" in target
      ? DB.prepare(
          `DELETE FROM admin_sessions WHERE substr(token_hash, 1, ${SESSION_ID_LENGTH}) = ?`
        ).bind(target.id)
      : DB.prepare("DELETE FROM admin_sessions WHERE email = ? AND token_hash <> ?").bind(
          target.email,
          await currentTokenHash()
        );
  return (await statement.run()).meta.changes;
}
