// Turns a database into SQL text and back into a locked file.
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";

const PAGE = 200;
const name = (text) => `"${text.replaceAll('"', '""')}"`;

/** Puts tables after the tables they refer to. */
function inOrder(tables, references) {
  const ordered = [];
  const visit = (table, path = []) => {
    if (ordered.includes(table) || path.includes(table)) return;
    for (const { source, target } of references) {
      if (source === table && tables.includes(target)) {
        visit(target, [...path, table]);
      }
    }
    ordered.push(table);
  };
  tables.forEach((table) => visit(table));
  return ordered;
}

/** Works on eight things at the same time. */
async function atOnce(items, work) {
  const waiting = [...items];
  const worker = async () => {
    while (waiting.length > 0) await work(waiting.shift());
  };
  await Promise.all(Array.from({ length: 8 }, worker));
}

async function rowsOf(query, table, columns) {
  const names = columns.map((column) => name(column.name));
  const keys = columns.filter((column) => column.pk > 0);
  const order = (keys.length > 0 ? keys : columns).map((column) =>
    name(column.name),
  );
  const values = names.map((column) => `quote(${column})`).join(`||','||`);
  const lines = [];
  for (;;) {
    const page = await query(
      `SELECT ${values} AS line FROM ${name(table)} ORDER BY ${order} LIMIT ${PAGE} OFFSET ${lines.length}`,
    );
    for (const { line } of page) {
      lines.push(`INSERT INTO ${name(table)} (${names}) VALUES (${line})`);
    }
    if (page.length < PAGE) return lines;
  }
}

/**
 * Writes the whole database as SQL. `query` runs one statement and returns its
 * rows. Search tables are created empty: their triggers fill them again.
 */
export async function dumpDatabase(query) {
  const parts = await query(
    `SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL
     AND name NOT LIKE '\\_cf\\_%' ESCAPE '\\' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'
     ORDER BY name`,
  );
  const isSearch = (part) => part.name.startsWith("_emdash_fts_");
  const of = (type) => parts.filter((part) => part.type === type);
  const virtual = of("table").filter((part) =>
    /^CREATE VIRTUAL/i.test(part.sql),
  );
  const tables = of("table").filter((part) => !isSearch(part));

  const references = [];
  const columns = {};
  await atOnce(tables, async (table) => {
    columns[table.name] = await query(`PRAGMA table_info(${name(table.name)})`);
    const keys = await query(`PRAGMA foreign_key_list(${name(table.name)})`);
    for (const key of keys) {
      references.push({ source: table.name, target: key.table });
    }
  });
  const ordered = inOrder(
    tables.map((table) => table.name),
    references,
  );
  const sqlOf = Object.fromEntries(tables.map((part) => [part.name, part.sql]));
  const triggers = of("trigger");

  const lines = ["PRAGMA defer_foreign_keys = true"];
  lines.push(...ordered.map((table) => sqlOf[table]));
  lines.push(...virtual.map((part) => part.sql));
  lines.push(...triggers.filter(isSearch).map((part) => part.sql));
  const data = {};
  await atOnce(ordered, async (table) => {
    data[table] = await rowsOf(query, table, columns[table]);
  });
  const rows = ordered.flatMap((table) => data[table]);
  lines.push(...rows);
  lines.push(...of("index").map((part) => part.sql));
  lines.push(...triggers.filter((part) => !isSearch(part)).map((p) => p.sql));
  return {
    sql: `${lines.join(";\n")};\n`,
    tables: ordered.length,
    rows: rows.length,
  };
}

const keyOf = (secret) => {
  if (!secret || secret.length < 32) {
    throw new Error("BACKUP_KEY must have at least 32 characters.");
  }
  return createHash("sha256").update(secret).digest();
};

export function lock(text, secret) {
  const start = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyOf(secret), start);
  const body = Buffer.concat([cipher.update(gzipSync(text)), cipher.final()]);
  return Buffer.concat([start, cipher.getAuthTag(), body]);
}

/** Fails when the key is wrong or the file was changed. */
export function unlock(file, secret) {
  const cipher = createDecipheriv(
    "aes-256-gcm",
    keyOf(secret),
    file.subarray(0, 12),
  );
  cipher.setAuthTag(file.subarray(12, 28));
  return gunzipSync(
    Buffer.concat([cipher.update(file.subarray(28)), cipher.final()]),
  ).toString();
}
