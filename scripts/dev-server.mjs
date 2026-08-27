import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const server = join(root, "server");

const PROCESS_LEVEL = ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"];

async function readDevVars() {
  try {
    const contents = await readFile(join(server, ".dev.vars"), "utf8");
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
const env = { ...process.env };

for (const key of PROCESS_LEVEL) {
  if (!env[key] && devVars[key]) env[key] = devVars[key];
}

if (!env.CLOUDFLARE_API_TOKEN) {
  console.warn("CLOUDFLARE_API_TOKEN is not set; the AI binding needs it to start.");
}

spawn("npm", ["run", "dev"], {
  cwd: server,
  env,
  stdio: "inherit",
  shell: true,
}).on("exit", (code) => process.exit(code ?? 0));
