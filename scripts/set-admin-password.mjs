// Creates an admin login or changes its password. Logs that admin out everywhere.
//   npm run admin:password -- you@example.com            (live site)
//   npm run admin:password:local -- you@example.com      (this computer)
import { spawnSync } from "node:child_process";
import { pbkdf2Sync, randomBytes } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const target = args.includes("--local") ? "--local" : "--remote";
const email = (args.find((a) => !a.startsWith("--")) ?? "").trim().toLowerCase();
if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) {
  console.error("Usage: npm run admin:password -- you@example.com (live site) or npm run admin:password:local -- you@example.com (this computer)");
  process.exit(1);
}

function askHidden(prompt) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    let value = "";
    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.resume();
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === "\u0003") process.exit(130);
        if (char === "\r" || char === "\n") {
          stdin.off("data", onData);
          stdin.setRawMode(false);
          stdin.pause();
          stdout.write("\n");
          return resolve(value);
        }
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1);
        else value += char;
      }
    };
    stdin.on("data", onData);
  });
}

let password;
if (process.stdin.isTTY) {
  password = await askHidden("New password (at least 14 characters, nothing is shown as you type): ");
  if (password !== (await askHidden("Type it again: "))) {
    console.error("The passwords do not match. Nothing was changed.");
    process.exit(1);
  }
} else {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  password = Buffer.concat(chunks).toString("utf8").replace(/\r?\n$/, "");
}
if (password.length < 14 || password.length > 256) {
  console.error("Use between 14 and 256 characters. Nothing was changed.");
  process.exit(1);
}

const ITERATIONS = 100_000; // The most Cloudflare Workers allows.
const salt = randomBytes(16);
const hash = pbkdf2Sync(password, salt, ITERATIONS, 32, "sha256").toString("hex");
const stored = `pbkdf2-sha256$${ITERATIONS}$${salt.toString("hex")}$${hash}`;

const dir = mkdtempSync(join(tmpdir(), "admin-"));
const file = join(dir, "user.sql");
let status = 1;
try {
  writeFileSync(
    file,
    `INSERT INTO admin_users (email, password_hash, created_at, updated_at) VALUES ('${email}', '${stored}', ${Date.now()}, ${Date.now()})
     ON CONFLICT (email) DO UPDATE SET password_hash = excluded.password_hash, updated_at = excluded.updated_at, temp_expires_at = NULL;
     DELETE FROM admin_sessions WHERE email = '${email}';`
  );
  ({ status } = spawnSync(
    process.execPath,
    ["node_modules/wrangler/bin/wrangler.js", "d1", "execute", "DB", target, "--yes", "--file", file],
    { stdio: ["ignore", "ignore", "inherit"] }
  ));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
if (status !== 0) {
  console.error("The password was not saved.");
  process.exit(1);
}
console.log(`Password saved for ${email} (${target === "--local" ? "this computer" : "live site"}).`);
