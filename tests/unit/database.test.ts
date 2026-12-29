import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";

let db: DatabaseSync;

beforeEach(() => {
  db = new DatabaseSync(":memory:");
  for (const file of readdirSync("migrations")
    .filter((name) => name.endsWith(".sql"))
    .sort()) {
    db.exec(readFileSync(`migrations/${file}`, "utf8"));
  }
});

const valid = {
  id: "1",
  kind: "demo",
  name: "Test",
  phone: "0750",
  email: null as string | null,
  subject: "Demo",
  message: "Hello",
  locale: "ckb",
  submit_key: "a",
};

function add(changes: Record<string, string | null> = {}) {
  const row = { ...valid, ...changes };
  const names = Object.keys(row);
  db.prepare(
    `INSERT INTO rc_inquiries (${names}) VALUES (${names.map(() => "?")})`,
  ).run(...Object.values(row));
}

describe("rc_inquiries", () => {
  it("saves an inquiry as new, with the time", () => {
    add();
    const row = db.prepare("SELECT status, created_at FROM rc_inquiries").get();
    expect(row?.status).toBe("new");
    expect(row?.created_at).toMatch(/^\d{4}-\d\d-\d\dT.*Z$/);
  });

  it.each([
    ["no phone and no email", { phone: null }],
    ["an unknown kind", { kind: "other" }],
    ["an unknown status", { status: "done" }],
    ["an unknown language", { locale: "fr" }],
    ["an empty name", { name: "  " }],
    ["a message that is too long", { message: "x".repeat(5001) }],
  ])("refuses %s", (_, changes) => {
    expect(() => add(changes)).toThrow(/CHECK/);
  });

  it("refuses the same form twice", () => {
    add();
    expect(() => add({ id: "2" })).toThrow(/UNIQUE/);
  });
});
