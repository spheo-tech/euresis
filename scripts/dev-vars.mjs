import { copyFile, access } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "server", ".dev.vars");
const example = join(root, "server", ".dev.vars.example");

try {
  await access(target);
  console.log("server/.dev.vars already exists, leaving it alone");
} catch {
  await copyFile(example, target);
  console.log("created server/.dev.vars from the example");
  console.log("fill in TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, and GROQ_API_KEY");
}
