const API = process.env.API_URL ?? "http://localhost:8787";
const EMAIL = process.env.SEED_EMAIL;
const PASSWORD = process.env.SEED_PASSWORD;
const KIND = process.env.SEED_KIND ?? "greenhouse";
const TOKEN = process.env.SEED_TOKEN ?? "gitlab";
const LABEL = process.env.SEED_LABEL ?? TOKEN;

if (!EMAIL || !PASSWORD) {
  console.error("SEED_EMAIL and SEED_PASSWORD are required.");
  console.error("");
  console.error("  SEED_EMAIL=you@example.com SEED_PASSWORD=... npm run seed");
  console.error("");
  console.error("Use an account you registered in the web app. Optional:");
  console.error("  SEED_KIND=greenhouse|lever  SEED_TOKEN=gitlab  SEED_LABEL='GitLab'");
  process.exit(1);
}

const login = await fetch(`${API}/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
});

if (!login.ok) {
  console.error(`login failed (${login.status}): ${await login.text()}`);
  process.exit(1);
}

const cookie = login.headers.getSetCookie?.().join("; ") ?? login.headers.get("set-cookie");

if (!cookie) {
  console.error("login succeeded but returned no session cookie");
  process.exit(1);
}

const response = await fetch(`${API}/sources`, {
  method: "POST",
  headers: { "Content-Type": "application/json", cookie },
  body: JSON.stringify({ kind: KIND, boardToken: TOKEN, label: LABEL }),
});

const body = await response.text();

if (!response.ok) {
  console.error(`adding the source failed (${response.status}): ${body}`);
  process.exit(1);
}

console.log(`added ${KIND} source "${LABEL}" (${TOKEN})`);
console.log(body);
console.log("a collect task is queued; jobs appear once the worker drains it");
