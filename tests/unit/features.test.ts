import { beforeEach, describe, expect, it } from "vitest";
import {
  describeRequest,
  listActivity,
  recordActivity,
} from "../../src/features/activity";
import { cleanContact } from "../../src/features/contact";
import {
  changeInquiry,
  countInquiries,
  deleteInquiry,
  listInquiries,
} from "../../src/features/inquiries";
import { isHidden, summarize } from "../../src/features/readiness";
import { fileMatchesType } from "../../src/features/uploads";
import { localD1 } from "./local-d1";

let sqlite: ReturnType<typeof localD1>["sqlite"];
let db: D1Database;
beforeEach(() => ({ sqlite, db } = localD1()));

function inquiry(id: string, changes: Record<string, string> = {}) {
  const row = {
    id,
    kind: "demo",
    name: `Visitor ${id}`,
    phone: "+9647500000000",
    subject: "Demo",
    message: "Hello",
    locale: "ckb",
    submit_key: id,
    created_at: `2026-12-0${id}T10:00:00.000Z`,
    ...changes,
  };
  const names = Object.keys(row);
  sqlite
    .prepare(
      `INSERT INTO rc_inquiries (${names}) VALUES (${names.map(() => "?")})`,
    )
    .run(...Object.values(row));
}

describe("inquiries", () => {
  it("lists the newest first, and pages through them", async () => {
    ["1", "2", "3"].forEach((id) => inquiry(id));
    const first = await listInquiries(db, { page: 1, size: 2 });
    expect(first.items.map((item) => item.id)).toEqual(["3", "2"]);
    expect(first.more).toBe(true);
    const second = await listInquiries(db, { page: 2, size: 2 });
    expect(second.items.map((item) => item.id)).toEqual(["1"]);
    expect(second.more).toBe(false);
  });

  it("filters by state and kind, and searches safely", async () => {
    inquiry("1", { status: "closed", name: "Azad 100%" });
    inquiry("2", { kind: "quotation", message: "ERP for a shop" });
    const ids = async (filter: Parameters<typeof listInquiries>[1]) =>
      (await listInquiries(db, filter)).items.map((item) => item.id);
    expect(await ids({ status: "closed" })).toEqual(["1"]);
    expect(await ids({ kind: "quotation" })).toEqual(["2"]);
    expect(await ids({ search: "erp" })).toEqual(["2"]);
    expect(await ids({ search: "%" })).toEqual(["1"]);
    expect(await ids({ search: "' OR 1=1 --" })).toEqual([]);
  });

  it("changes the state and the note, and nothing else", async () => {
    inquiry("1");
    expect(await changeInquiry(db, "1", { status: "closed" })).toBe(true);
    expect(await changeInquiry(db, "1", { admin_note: " Called " })).toBe(true);
    const [item] = (await listInquiries(db, {})).items;
    expect(item).toMatchObject({
      status: "closed",
      admin_note: "Called",
      message: "Hello",
    });
    expect(await changeInquiry(db, "9", { status: "closed" })).toBe(false);
  });

  it("deletes one inquiry completely", async () => {
    inquiry("1");
    inquiry("2");
    expect(await deleteInquiry(db, "1")).toBe(true);
    expect(await deleteInquiry(db, "1")).toBe(false);
    expect((await listInquiries(db, {})).items).toHaveLength(1);
  });

  it("counts new ones, and closed ones older than 12 months", async () => {
    inquiry("1");
    inquiry("2", { status: "closed" });
    inquiry("3", { status: "closed", updated_at: "2025-01-01T00:00:00.000Z" });
    const now = new Date("2026-12-29T00:00:00Z");
    sqlite.exec(
      "UPDATE rc_inquiries SET updated_at = '2026-12-02T00:00:00.000Z' WHERE id = '2'",
    );
    expect(await countInquiries(db, now)).toEqual({ fresh: 1, old: 1 });
  });
});

describe("activity record", () => {
  it("keeps who, what and when, for 12 months", async () => {
    sqlite.exec(
      "INSERT INTO rc_activity (id, action, created_at) VALUES ('old', 'x', '2025-01-01T00:00:00.000Z')",
    );
    await recordActivity(db, {
      userId: "u1",
      action: "user.signed_in",
      detail: "x".repeat(900),
    });
    const { items } = await listActivity(db, {});
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ user_id: "u1", action: "user.signed_in" });
    expect(items[0]?.detail).toHaveLength(500);
  });

  it("never stops the change itself when recording fails", async () => {
    sqlite.exec("DROP TABLE rc_activity");
    await expect(
      recordActivity(db, { userId: null, action: "x" }),
    ).resolves.toBeUndefined();
  });

  it.each([
    ["POST", "/auth/passkey/verify", "user.signed_in", undefined],
    ["POST", "/auth/invite", "user.invited", undefined],
    ["PUT", "/admin/users/u2", "user.changed", "u2"],
    ["POST", "/admin/users/u2/disable", "user.disabled", "u2"],
    ["POST", "/settings", "settings.changed", "general"],
    ["POST", "/settings/email", "settings.changed", "email"],
    ["POST", "/menus/primary/items", "menu.changed", "primary"],
    ["DELETE", "/media/m1", "file.deleted", "m1"],
    ["DELETE", "/taxonomies/tag/terms/x", "category.deleted", "tag"],
    ["POST", "/schema/collections", "structure.changed", "collections"],
    ["DELETE", "/auth/passkey/p1", "passkey.removed", "p1"],
    ["POST", "/admin/plugins/x/disable", "settings.changed", "plugins"],
  ])("%s %s is %s", (method, path, action, targetId) => {
    expect(describeRequest(method, path)).toMatchObject({ action, targetId });
  });

  it.each([
    ["GET", "/settings"],
    ["POST", "/auth/passkey/options"],
    ["POST", "/content/pages"],
    ["POST", "/media"],
    ["POST", "/plugins/royalcore/inquiries/change"],
  ])("%s %s is not recorded here", (method, path) => {
    expect(describeRequest(method, path)).toBeNull();
  });
});

describe("contact details", () => {
  const empty = { whatsapp: "", email: "", footer: {} };

  it("cleans the WhatsApp number", () => {
    for (const written of [
      "+964 750 000 0000",
      "00964-750-000-0000",
      "+٩٦٤ ٧٥٠ ٠٠٠ ٠٠٠٠",
    ]) {
      expect(cleanContact({ ...empty, whatsapp: written })).toMatchObject({
        value: { whatsapp: "+9647500000000" },
      });
    }
  });

  it("explains what is wrong", () => {
    expect(cleanContact({ ...empty, whatsapp: "0750 000 0000" }).error).toMatch(
      /country code/,
    );
    expect(cleanContact({ ...empty, email: "info@" }).error).toMatch(/email/);
    expect(
      cleanContact({ ...empty, footer: { en: "x".repeat(201) } }).error,
    ).toMatch(/200/);
  });

  it("accepts empty fields", () => {
    expect(cleanContact(empty).error).toBeUndefined();
  });
});

describe("what is not ready", () => {
  const row = {
    collection: "services",
    id: "1",
    title: "ERP",
    locale: "en",
    status: "published",
    translation_group: "g",
    live_placeholder: 0,
    draft_placeholder: null,
    draft: 0,
  };

  it("joins the languages of one item", () => {
    const [item] = summarize([
      row,
      { ...row, id: "2", locale: "ar", status: "draft", title: "نظام" },
    ]);
    expect(item).toMatchObject({
      title: "ERP",
      placeholder: false,
      languages: {
        en: { id: "1", state: "published" },
        ar: { id: "2", state: "draft" },
        ckb: { id: null, state: "missing" },
      },
    });
  });

  it("uses the newest version to decide what is a placeholder", () => {
    const [marked] = summarize([{ ...row, draft_placeholder: 1, draft: 1 }]);
    expect(marked).toMatchObject({
      placeholder: true,
      languages: { en: { state: "changed" } },
    });
    const [cleared] = summarize([
      { ...row, live_placeholder: 1, draft_placeholder: 0, draft: 1 },
    ]);
    expect(cleared?.placeholder).toBe(true);
  });

  it("hides placeholders on the live website only", () => {
    expect(isHidden({ is_placeholder: true }, "live")).toBe(true);
    expect(isHidden({ is_placeholder: 1 }, "live")).toBe(true);
    expect(isHidden({ is_placeholder: false }, "live")).toBe(false);
    expect(isHidden({ is_placeholder: true }, "test")).toBe(false);
  });
});

describe("uploads", () => {
  const bytes = (...parts: (string | number)[]) =>
    new Uint8Array(
      parts.flatMap((part) =>
        typeof part === "string" ? [...Buffer.from(part, "latin1")] : [part],
      ),
    );

  it.each([
    ["image/jpeg", bytes(0xff, 0xd8, 0xff, 0xe0)],
    ["image/png", bytes(0x89, "PNG\r\n", 0x1a, "\n")],
    ["image/gif", bytes("GIF89a")],
    ["image/webp", bytes("RIFF", 0, 0, 0, 0, "WEBP")],
    ["image/avif", bytes(0, 0, 0, 32, "ftypavif")],
    ["application/pdf", bytes("%PDF-1.7")],
  ])("accepts a real %s", (type, content) => {
    expect(fileMatchesType(type, content)).toBe(true);
  });

  it.each([
    ["a web page named as a picture", "image/png", bytes("<script>")],
    ["a drawing with code", "image/svg+xml", bytes("<svg>")],
    ["a video", "video/mp4", bytes(0, 0, 0, 32, "ftypisom")],
    ["an empty file", "image/jpeg", bytes()],
    ["a picture named as another", "image/png", bytes(0xff, 0xd8, 0xff)],
  ])("refuses %s", (_, type, content) => {
    expect(fileMatchesType(type, content)).toBe(false);
  });
});

describe("the content types for a new database", () => {
  it("use our price field and have a menu in every language", async () => {
    const { default: seed } = await import("../../seed/seed.json");
    const products = seed.collections.find(({ slug }) => slug === "products");
    const plans = products?.fields.find(({ slug }) => slug === "price_plans");
    expect(plans).toMatchObject({ widget: "royalcore:prices" });
    expect(seed.menus.map(({ name, locale }) => `${name} ${locale}`)).toEqual([
      "primary en",
      "primary ar",
      "primary ckb",
      "footer en",
      "footer ar",
      "footer ckb",
    ]);
  });
});
