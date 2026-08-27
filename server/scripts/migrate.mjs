import { createClient } from "@libsql/client";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(here, "..", "migrations");

async function readDevVars() {
  try {
    const contents = await readFile(join(here, "..", ".dev.vars"), "utf8");
    return Object.fromEntries(
      contents
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("#"))
        .map((line) => {
          const separator = line.indexOf("=");
          const key = line.slice(0, separator).trim();
          const value = line.slice(separator + 1).trim();
          return [key, value.replace(/^["']|["']$/g, "")];
        }),
    );
  } catch {
    return {};
  }
}

const devVars = await readDevVars();

const url = process.env.TURSO_DATABASE_URL ?? devVars.TURSO_DATABASE_URL ?? "file:local.db";
const authToken = process.env.TURSO_AUTH_TOKEN ?? devVars.TURSO_AUTH_TOKEN;

const db = createClient(authToken ? { url, authToken } : { url });

await db.execute(`CREATE TABLE IF NOT EXISTS _migrations (
  name TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
)`);

const applied = new Set(
  (await db.execute("SELECT name FROM _migrations")).rows.map((row) => String(row.name)),
);

const files = (await readdir(migrationsDir)).filter((file) => file.endsWith(".sql")).sort();

let count = 0;

for (const file of files) {
  if (applied.has(file)) continue;

  const sql = await readFile(join(migrationsDir, file), "utf8");
  const statements = sql
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);

  for (const statement of statements) {
    await db.execute(statement);
  }

  await db.execute({
    sql: "INSERT INTO _migrations (name, applied_at) VALUES (?, ?)",
    args: [file, new Date().toISOString()],
  });

  console.log(`applied ${file}`);
  count += 1;
}

console.log(count === 0 ? "already up to date" : `applied ${count} migration(s)`);
