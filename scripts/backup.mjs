// Saves a locked copy of the database and copies of the pictures, or opens a
// copy again. docs: DEPLOYMENT_GUIDE.md, section 5.
//   node scripts/backup.mjs save    royalcore-website
//   node scripts/backup.mjs list    royalcore-website
//   node scripts/backup.mjs restore royalcore-website <copy> <file.sql>
import { writeFileSync } from "node:fs";
import { dumpDatabase, lock, unlock } from "./backup-format.mjs";

const { CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, BACKUP_KEY } = process.env;
const ROOT = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}`;
const MONTH = 30 * 24 * 60 * 60;
const [task, site, copy, target] = process.argv.slice(2);
if (!task || !site) throw new Error("Usage: backup.mjs save|list|restore site");

async function call(method, path, body, headers = {}) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(ROOT + path, {
      method,
      headers: { Authorization: `Bearer ${CLOUDFLARE_API_TOKEN}`, ...headers },
      body,
    });
    if (response.ok) return response;
    // 404: Cloudflare needs a moment to know a new store everywhere.
    const { status } = response;
    if (attempt < 4 && ([404, 429].includes(status) || status >= 500)) {
      await new Promise((resolve) => setTimeout(resolve, attempt * 3000));
      continue;
    }
    // Only the reason: never the content.
    const reason = await response.json().catch(() => null);
    throw new Error(
      `${method} ${path.split("?")[0]}: ${status} ${JSON.stringify(reason?.errors ?? "")}`,
    );
  }
}
const json = async (method, path, data) =>
  call(method, path, data && JSON.stringify(data), {
    "Content-Type": "application/json",
  }).then((response) => response.json());

async function store() {
  const title = `${site}-backup`;
  const { result } = await json("GET", "/storage/kv/namespaces?per_page=100");
  const found = result.find((item) => item.title === title);
  if (found) return found.id;
  const made = await json("POST", "/storage/kv/namespaces", { title });
  return made.result.id;
}
const at = (id, key) =>
  `/storage/kv/namespaces/${id}/values/${encodeURIComponent(key)}`;

async function keys(id, prefix = "") {
  const all = [];
  let cursor = "";
  do {
    const page = await json(
      "GET",
      `/storage/kv/namespaces/${id}/keys?limit=1000&prefix=${encodeURIComponent(prefix)}&cursor=${cursor}`,
    );
    all.push(...page.result);
    cursor = page.result_info?.cursor ?? "";
  } while (cursor);
  return all;
}
async function put(id, key, bytes, metadata, seconds) {
  const form = new FormData();
  form.append("value", new Blob([bytes]));
  form.append("metadata", JSON.stringify(metadata ?? {}));
  const query = seconds ? `?expiration_ttl=${seconds}` : "";
  await call("PUT", at(id, key) + query, form);
}
const read = async (id, key) =>
  Buffer.from(await (await call("GET", at(id, key))).arrayBuffer());

async function save() {
  const { result } = await json("GET", `/workers/scripts/${site}/settings`);
  const binding = (name) => {
    const found = result.bindings.find((item) => item.name === name);
    if (!found) throw new Error(`${site} has no ${name}.`);
    return found.database_id ?? found.id ?? found.namespace_id;
  };
  const database = binding("DB");
  const query = async (sql) =>
    (await json("POST", `/d1/database/${database}/query`, { sql })).result[0]
      .results;

  const { sql, tables, rows } = await dumpDatabase(query);
  if (rows === 0) throw new Error("The database is empty.");
  const id = await store();
  const key = `database/${new Date().toISOString().slice(0, 19)}`;
  const file = lock(sql, BACKUP_KEY);
  await put(id, key, file, { tables, rows }, MONTH);
  if (unlock(file, BACKUP_KEY) !== sql) throw new Error("The copy is damaged.");
  console.log(`${key}: ${tables} tables, ${rows} rows, ${file.length} bytes`);

  // Pictures: copy new ones, and let copies of deleted ones end in 30 days.
  const media = binding("MEDIA");
  const [pictures, copies] = await Promise.all([
    keys(media),
    keys(id, "picture/"),
  ]);
  const kept = new Map(copies.map((item) => [item.name.slice(8), item]));
  let added = 0;
  for (const { name, metadata } of pictures) {
    const old = kept.get(name);
    if (old && !old.expiration) continue;
    await put(id, `picture/${name}`, await read(media, name), metadata);
    added++;
  }
  const present = new Set(pictures.map((item) => item.name));
  let ending = 0;
  for (const [name, { expiration, metadata }] of kept) {
    if (present.has(name) || expiration) continue;
    const bytes = await read(id, `picture/${name}`);
    await put(id, `picture/${name}`, bytes, metadata, MONTH);
    ending++;
  }
  console.log(
    `pictures: ${pictures.length}, new ${added}, deleted on the website ${ending}`,
  );
}

if (task === "save") await save();
else if (task === "list") {
  for (const item of await keys(await store(), "database/")) {
    console.log(item.name, item.metadata.rows, "rows");
  }
} else if (task === "restore" && copy && target) {
  writeFileSync(target, unlock(await read(await store(), copy), BACKUP_KEY), {
    mode: 0o600,
  });
  console.log(
    `${target} is ready. It holds private data: delete it after use.`,
  );
} else throw new Error("Usage: backup.mjs restore site copy file.sql");
