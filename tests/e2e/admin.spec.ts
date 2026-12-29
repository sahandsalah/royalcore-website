import { expect, test, type Page } from "@playwright/test";
import { api, newVisitor } from "./helpers";

test.describe.configure({ mode: "serial" });

let owner: Page;
let editor: Page;
let pageId: string;

const text = (value: string) => [
  {
    _type: "block",
    _key: "a",
    style: "normal",
    markDefs: [],
    children: [{ _type: "span", _key: "b", text: value, marks: [] }],
  },
];

test("the owner creates the first account with a passkey", async ({
  browser,
}) => {
  owner = await newVisitor(browser);
  await owner.goto("/_emdash/admin");
  await owner.getByRole("textbox").first().fill("ROYALCORE");
  await owner.getByRole("button", { name: /continue/i }).click();
  await owner.locator("input[type=email]").fill("owner@example.com");
  await owner.getByRole("button", { name: /continue/i }).click();
  await owner.getByRole("button", { name: /create passkey/i }).click();
  await expect(owner.getByText("Passkey created")).toBeVisible();
  expect((await api(owner, "GET", "/auth/me")).data.role).toBe(50);
});

test("signs out and signs in again with the passkey", async () => {
  await api(owner, "POST", "/auth/logout");
  expect((await api(owner, "GET", "/auth/me")).status).toBe(401);
  await owner.goto("/_emdash/admin/login");
  await owner.getByRole("button", { name: /passkey/i }).click();
  await expect(owner).not.toHaveURL(/login/);
  expect((await api(owner, "GET", "/auth/me")).status).toBe(200);
});

test("the setup cannot be used a second time", async ({ browser }) => {
  const stranger = await newVisitor(browser);
  await stranger.goto("/_emdash/admin/setup");
  const { status } = await api(stranger, "POST", "/setup", { title: "Mine" });
  expect(status).toBeGreaterThanOrEqual(400);
});

test("strangers cannot read or change anything", async ({ browser }) => {
  const stranger = await newVisitor(browser);
  await stranger.goto("/en/");
  for (const [method, path] of [
    ["GET", "/content/pages"],
    ["POST", "/content/pages"],
    ["GET", "/admin/users"],
    ["GET", "/settings"],
    ["GET", "/media"],
    ["GET", "/schema/collections"],
  ] as const) {
    const { status } = await api(
      stranger,
      method,
      path,
      method === "POST" ? { data: { title: "x" } } : undefined,
    );
    expect(status, `${method} ${path}`).toBe(401);
  }
});

test("requests forged by another website are refused", async () => {
  const { status } = await api(
    owner,
    "POST",
    "/content/pages",
    { data: { title: "Forged" } },
    {},
  );
  expect(status).toBe(403);
});

test("all content types exist", async () => {
  const { data } = await api(owner, "GET", "/schema/collections");
  const slugs = data.items.map((item: { slug: string }) => item.slug);
  expect(slugs.sort()).toEqual([
    "articles",
    "faqs",
    "industries",
    "pages",
    "products",
    "projects",
    "services",
  ]);
});

test("a page is public only after it is published", async ({ page }) => {
  const created = await api(owner, "POST", "/content/pages", {
    slug: "test-page",
    data: { title: "Test page", content: text("English text") },
  });
  expect(created.status).toBe(201);
  pageId = created.data.item.id;

  expect((await page.goto("/en/test-page"))?.status()).toBe(404);
  await api(owner, "POST", `/content/pages/${pageId}/publish`, {});
  expect((await page.goto("/en/test-page"))?.status()).toBe(200);
  await expect(page.getByText("English text")).toBeVisible();
});

test("each language is published separately, and never mixed", async ({
  page,
}) => {
  const created = await api(owner, "POST", "/content/pages", {
    slug: "test-page",
    locale: "ckb",
    translationOf: pageId,
    data: { title: "پەڕەی تاقیکردنەوە", content: text("دەقی کوردی") },
  });
  expect(created.status).toBe(201);

  for (const code of ["ar", "ckb"]) {
    expect((await page.goto(`/${code}/test-page`))?.status()).toBe(404);
    await expect(page.getByText("English text")).toHaveCount(0);
    await expect(page.locator("main").getByRole("link")).toHaveAttribute(
      "href",
      "/en/test-page",
    );
  }

  await api(
    owner,
    "POST",
    `/content/pages/${created.data.item.id}/publish`,
    {},
  );
  expect((await page.goto("/ckb/test-page"))?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveText("پەڕەی تاقیکردنەوە");
  // Search engines are not sent to the missing Arabic page.
  await expect(page.locator("link[hreflang=ckb]")).toHaveAttribute(
    "href",
    /\/ckb\/test-page$/,
  );
  await expect(page.locator("link[hreflang=en]")).toHaveAttribute(
    "href",
    /\/en\/test-page$/,
  );
  await expect(page.locator("link[hreflang=ar]")).toHaveCount(0);
});

test("an editor edits content but not users or settings", async ({
  browser,
}) => {
  const invite = await api(owner, "POST", "/auth/invite", {
    email: "editor@example.com",
    role: 40,
  });
  expect(invite.status).toBe(200);
  editor = await newVisitor(browser);
  // The invitation names the web address without its local port.
  const link = new URL(invite.data.inviteUrl);
  await editor.goto(link.pathname + link.search);
  await editor
    .getByRole("button", { name: /passkey|create|accept/i })
    .first()
    .click();
  await expect
    .poll(async () => (await api(editor, "GET", "/auth/me")).data?.role)
    .toBe(40);

  expect((await api(editor, "GET", "/content/pages")).status).toBe(200);
  for (const [method, path, body] of [
    ["GET", "/admin/users", undefined],
    ["POST", "/settings", { title: "Changed" }],
    ["POST", "/auth/invite", { email: "x@example.com", role: 50 }],
    ["POST", "/schema/collections", { slug: "x", label: "X" }],
  ] as const) {
    const { status } = await api(editor, method, path, body);
    expect(status, `${method} ${path}`).toBe(403);
  }
});

test("pictures are stored, shown and deleted, other files are refused", async () => {
  const upload = (name: string, type: string, base64: string) =>
    owner.evaluate(
      async ({ name, type, base64 }) => {
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const form = new FormData();
        form.append("file", new File([bytes], name, { type }));
        const response = await fetch("/_emdash/api/media", {
          method: "POST",
          headers: { "X-EmDash-Request": "1" },
          body: form,
        });
        const json: any = await response.json();
        return { status: response.status, item: json.data?.item };
      },
      { name, type, base64 },
    );
  const png =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  const { status, item } = await upload("dot.png", "image/png", png);
  expect(status).toBe(201);

  const address = `/_emdash/api/media/file/${item.storageKey}`;
  const shown = await owner.request.get(address);
  expect(shown.status()).toBe(200);
  expect(shown.headers()["content-type"]).toBe("image/png");
  expect((await shown.body()).toString("base64")).toBe(png);

  expect((await api(owner, "DELETE", `/media/${item.id}`)).status).toBe(200);
  expect((await owner.request.get(address)).status()).toBe(404);

  const harmful = Buffer.from("<script>alert(1)</script>").toString("base64");
  expect((await upload("a.svg", "image/svg+xml", harmful)).status).toBe(400);
  expect((await upload("a.html", "text/html", harmful)).status).toBe(400);
});

test("strangers cannot create an account", async ({ browser }) => {
  const stranger = await newVisitor(browser);
  await stranger.goto("/en/");
  await api(stranger, "POST", "/auth/signup/request", {
    email: "stranger@example.com",
  });
  const { data } = await api(owner, "GET", "/admin/users");
  const emails = data.items.map((user: { email: string }) => user.email);
  expect(emails.sort()).toEqual(["editor@example.com", "owner@example.com"]);
});
