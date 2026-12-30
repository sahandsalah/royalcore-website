import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import { dumpDatabase, lock, unlock } from "../../scripts/backup-format.mjs";

const KEY = "k".repeat(40);
const queryOf = (db: DatabaseSync) => async (sql: string) =>
  db.prepare(sql).all();

function example() {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE a_child (id INTEGER PRIMARY KEY, parent TEXT REFERENCES z_parent (id));
    CREATE TABLE z_parent (id TEXT PRIMARY KEY, words TEXT, bytes BLOB, amount REAL);
    CREATE INDEX by_words ON z_parent (words);
    CREATE VIRTUAL TABLE "_emdash_fts_z" USING fts5(id UNINDEXED, words);
    CREATE TRIGGER "_emdash_fts_z_insert" AFTER INSERT ON z_parent BEGIN
      INSERT INTO "_emdash_fts_z" (rowid, id, words) VALUES (NEW.rowid, NEW.id, NEW.words);
    END;
    CREATE TRIGGER other AFTER INSERT ON z_parent BEGIN
      UPDATE z_parent SET amount = 0 WHERE id = NEW.id;
    END;
  `);
  const add = db.prepare("INSERT INTO z_parent VALUES (?, ?, ?, ?)");
  for (let i = 0; i < 450; i++) {
    add.run(`${i}`, `It's; سڵاو\nline ${i}`, new Uint8Array([0, i % 256]), i);
  }
  db.exec("UPDATE z_parent SET amount = 1.5 WHERE id = '7'");
  db.exec("INSERT INTO a_child VALUES (1, '7'), (2, NULL)");
  return db;
}

it("brings back every row, table and rule from a locked copy", async () => {
  const before = example();
  const { sql, rows } = await dumpDatabase(queryOf(before));
  expect(rows).toBe(452);
  const after = new DatabaseSync(":memory:");
  after.exec(unlock(lock(sql, KEY), KEY));
  for (const query of [
    "SELECT * FROM z_parent ORDER BY id",
    "SELECT * FROM a_child ORDER BY id",
    "SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY name",
    `SELECT id FROM "_emdash_fts_z" WHERE words MATCH '449'`,
  ]) {
    expect(after.prepare(query).all()).toEqual(before.prepare(query).all());
  }
});

it("does not open with a wrong key or after a change", () => {
  const file = lock("private", KEY);
  expect(file.toString()).not.toContain("private");
  expect(() => unlock(file, "x".repeat(40))).toThrow();
  file[file.length - 1]! ^= 1;
  expect(() => unlock(file, KEY)).toThrow();
  expect(() => lock("private", "short")).toThrow("BACKUP_KEY");
});
