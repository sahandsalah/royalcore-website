import { describe, expect, it } from "vitest";
import { checkTestLock } from "../../src/test-lock";

const KEY = "k".repeat(32);
const env = { SITE_MODE: "test", TEST_ACCESS_KEY: KEY };
const get = (path: string, headers: Record<string, string> = {}) =>
  new Request(`https://test.example${path}`, { headers });

describe("test website lock", () => {
  it("stays closed when no key is configured", async () => {
    const response = await checkTestLock(get("/"), { SITE_MODE: "test" });
    expect(response?.status).toBe(503);
  });

  it("stays closed when the mode is unknown", async () => {
    expect((await checkTestLock(get("/"), {}))?.status).toBe(503);
  });

  it.each(["/", "/_emdash/admin/setup", "/?key=wrong"])(
    "refuses %s without the key",
    async (path) => {
      expect((await checkTestLock(get(path), env))?.status).toBe(403);
    },
  );

  it("removes the key from the address and remembers it", async () => {
    const response = await checkTestLock(get(`/en/?a=1&key=${KEY}`), env);
    expect(response?.status).toBe(303);
    expect(response?.headers.get("Location")).toBe("/en/?a=1");
    expect(response?.headers.get("Set-Cookie")).toContain("HttpOnly; Secure");
  });

  it("opens with the cookie or the header", async () => {
    const cookie = get("/", { Cookie: `a=b; rc_test=${KEY}` });
    const header = get("/", { "x-test-access-key": KEY });
    expect(await checkTestLock(cookie, env)).toBeNull();
    expect(await checkTestLock(header, env)).toBeNull();
  });

  it("keeps the live website closed until its launch", async () => {
    const live = { ...env, SITE_MODE: "live" };
    expect((await checkTestLock(get("/"), live))?.status).toBe(403);
    const open = { SITE_MODE: "live", WEBSITE_OPEN: "yes" };
    expect(await checkTestLock(get("/"), open)).toBeNull();
  });

  it("does not open the test website by mistake", async () => {
    const open = { ...env, WEBSITE_OPEN: "yes" };
    expect((await checkTestLock(get("/"), open))?.status).toBe(403);
  });
});
