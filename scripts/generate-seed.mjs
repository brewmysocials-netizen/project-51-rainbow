// Writes migrations/0002_seed.sql from the built-in content. This was run once for launch;
// D1 records applied migrations, so do not change the file after it has been applied.
import { build } from "esbuild";
import { existsSync, writeFileSync } from "node:fs";

const OUT = "migrations/0002_seed.sql";
if (existsSync(OUT)) {
  console.error(`${OUT} already exists. Add a new migration instead.`);
  process.exit(1);
}
const { outputFiles } = await build({
  entryPoints: ["src/lib/content/seed.ts"],
  bundle: true,
  write: false,
  format: "esm",
  alias: { "@": "./src" },
});
const { SEED_ENTRIES } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`
);
const quote = (value) => `'${String(value).replaceAll("'", "''")}'`;
const now = Date.now();
const lines = Object.entries(SEED_ENTRIES).flatMap(([collection, entries]) =>
  entries.map(
    ({ id, position, data }) =>
      `INSERT INTO entries (id, collection, slug, position, published, data, created_at, updated_at) VALUES (${quote(id)}, ${quote(collection)}, ${data.slug ? quote(data.slug) : "NULL"}, ${position}, 1, ${quote(JSON.stringify(data))}, ${now}, ${now});`
  )
);
writeFileSync(OUT, `-- Content the site launched with.\n${lines.join("\n")}\n`);
console.log(`Wrote ${lines.length} entries to ${OUT}`);
