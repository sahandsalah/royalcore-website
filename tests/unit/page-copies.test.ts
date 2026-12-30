import { describe, expect, it } from "vitest";
import {
  changesPages,
  copyKey,
  mayUseCopy,
  readCopy,
  saveCopy,
  startNewVersion,
} from "../../src/page-copies";
import { localD1 } from "./local-d1";

function memory() {
  const map = new Map<string, string>();
  const kv = {
    get: async (key: string) => map.get(key) ?? null,
    put: async (key: string, value: string) => void map.set(key, value),
  } as unknown as KVNamespace;
  return { map, kv };
}
const get = (path: string, headers: Record<string, string> = {}) =>
  new Request(`https://test.example${path}`, { headers });
const page = (init: ResponseInit = {}) =>
  new Response("<p>Page</p>", {
    headers: { "Content-Type": "text/html", "Content-Security-Policy": "x" },
    ...init,
  });

describe("copies of pages", () => {
  it("answers visitors, but not the contact form or signed-in people", () => {
    expect(mayUseCopy(get("/en/"))).toBe(true);
    expect(mayUseCopy(get("/ckb/about", { Cookie: "rc_test=a" }))).toBe(true);
    expect(mayUseCopy(get("/en/contact"))).toBe(false);
    expect(mayUseCopy(get("/en/insights?tag=a"))).toBe(false);
    expect(mayUseCopy(get("/_emdash/admin"))).toBe(false);
    expect(mayUseCopy(get("/en/", { Cookie: "astro-session=1" }))).toBe(false);
  });

  it("returns the page with its headers until something changes", async () => {
    const { kv } = memory();
    const { db } = localD1();
    const key = await copyKey(db, get("/en/"));
    await saveCopy(kv, key, page());
    const copy = await readCopy(kv, await copyKey(db, get("/en/")));
    expect(await copy?.text()).toBe("<p>Page</p>");
    expect(copy?.headers.get("Content-Security-Policy")).toBe("x");
    await startNewVersion(db);
    expect(await readCopy(kv, await copyKey(db, get("/en/")))).toBeNull();
  });

  it("does not keep errors or answers for one person", async () => {
    const { map, kv } = memory();
    await saveCopy(kv, "a", page({ status: 404 }));
    await saveCopy(
      kv,
      "a",
      page({ headers: { "Content-Type": "text/html", "Set-Cookie": "a=b" } }),
    );
    expect(map.size).toBe(0);
  });

  it.each([
    ["POST", "content/pages/1/publish", true],
    ["DELETE", "content/pages/1", true],
    ["PUT", "menus/main", true],
    ["POST", "settings", true],
    ["POST", "plugins/royalcore/contact/save", true],
    ["GET", "content/pages", false],
    ["PUT", "content/pages/1", true],
    ["POST", "content/pages/1/lock", false],
    ["POST", "plugins/royalcore/inquiries/list", false],
    ["POST", "auth/passkey/verify", false],
  ])("%s %s starts a new version: %s", (method, path, expected) => {
    expect(changesPages(method, `/_emdash/api/${path}`)).toBe(expected);
  });
});
