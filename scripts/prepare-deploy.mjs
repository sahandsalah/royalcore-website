// Before a new version goes online: saves the database, then runs new
// migrations. Usage: node scripts/prepare-deploy.mjs royalcore-website
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";

const site = process.argv[2];
const { CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID } = process.env;
if (!site || !CLOUDFLARE_API_TOKEN || !CLOUDFLARE_ACCOUNT_ID) {
  console.error("Missing: the website, or the secrets of Cloudflare.");
  process.exit(1);
}
const ROOT = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}`;

async function ask(path, body) {
  const response = await fetch(ROOT + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${CLOUDFLARE_API_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: body && JSON.stringify(body),
  });
  const { success, result, errors } = await response.json();
  if (!success) throw new Error(`${path}: ${JSON.stringify(errors)}`);
  return result;
}
function run(command, ...args) {
  const { status } = spawnSync(command, args, { stdio: "inherit" });
  if (status !== 0) process.exit(status ?? 1);
}

const workers = await ask("/workers/scripts");
if (workers.some(({ id }) => id === site)) {
  run("node", "scripts/backup.mjs", "save", site);
}
const databases = await ask(`/d1/database?name=${site}`);
const database =
  databases.find(({ name }) => name === site) ??
  (await ask("/d1/database", { name: site }));
const query = async (sql) =>
  (await ask(`/d1/database/${database.uuid}/query`, { sql })).at(-1).results;

// The same record of finished migrations that Cloudflare's own tool keeps.
await query(
  `CREATE TABLE IF NOT EXISTS d1_migrations (
     id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE,
     applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)`,
);
const done = (await query("SELECT name FROM d1_migrations")).map(
  ({ name }) => name,
);
const files = readdirSync("migrations").filter((name) => name.endsWith(".sql"));
for (const name of files.sort()) {
  if (done.includes(name)) continue;
  const sql = readFileSync(`migrations/${name}`, "utf8");
  await query(`${sql}\nINSERT INTO d1_migrations (name) VALUES ('${name}');`);
  console.log(`Database: ${name}`);
}
console.log(`Database of ${site}: ready, ${files.length} migrations`);
