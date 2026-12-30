import AxeBuilder from "@axe-core/playwright";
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
    "page_sections",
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

// ------------------------------------------------- Our own parts (Phase 7)

const ours = "/plugins/royalcore";

test("only administrators open inquiries, contact details and activity", async ({
  browser,
}) => {
  const stranger = await newVisitor(browser);
  await stranger.goto("/en/");
  const routes = [
    ["GET", "/inquiries/list"],
    ["POST", "/inquiries/change", { id: "test-1", status: "closed" }],
    ["POST", "/inquiries/delete", { id: "test-1" }],
    ["GET", "/contact"],
    ["POST", "/contact/save", { whatsapp: "", email: "", footer: {} }],
    ["GET", "/activity/list"],
  ] as const;
  for (const [method, path, body] of routes) {
    const as = async (page: Page) =>
      (await api(page, method, ours + path, body)).status;
    expect(await as(stranger), `stranger ${path}`).toBe(401);
    expect(await as(editor), `editor ${path}`).toBe(403);
  }
  expect((await api(stranger, "GET", `${ours}/readiness`)).status).toBe(401);
  expect((await api(editor, "GET", `${ours}/readiness`)).status).toBe(200);
  // Nothing was changed by the refused requests.
  const { data } = await api(owner, "GET", `${ours}/inquiries/list`);
  expect(data).toMatchObject({ fresh: 2, more: false });
  // A forged request from another website is refused too.
  const forged = await api(
    owner,
    "POST",
    `${ours}/inquiries/delete`,
    { id: "test-1" },
    {},
  );
  expect(forged.status).toBe(403);
});

test("the owner reads, finds, answers and deletes inquiries on a phone", async () => {
  await owner.setViewportSize({ width: 390, height: 844 });
  await owner.goto("/_emdash/admin/plugins/royalcore/inquiries");
  // EmDash greets each person once.
  await owner.getByRole("dialog").getByRole("button").first().click();
  await expect(owner.getByText("Example visitor two")).toBeVisible();

  await owner.getByLabel("Search").fill("visitor one");
  await owner.getByLabel("Search").press("Enter");
  await expect(owner.getByText("Example visitor two")).toHaveCount(0);

  await owner.getByRole("button", { name: /Example visitor one/ }).click();
  await expect(owner.getByText("Private words one")).toBeVisible();
  await owner.getByLabel("Private note").fill("Called back");
  await owner.getByRole("button", { name: "Save note" }).click();
  await expect(owner.getByText("Note saved.")).toBeVisible();
  await owner
    .locator(".rc-open")
    .getByRole("combobox")
    .selectOption("in_progress");
  await expect(owner.getByText("Saved.", { exact: true })).toBeVisible();
  const { data } = await api(owner, "GET", `${ours}/inquiries/list`);
  expect(data.items[1]).toMatchObject({
    status: "in_progress",
    admin_note: "Called back",
  });

  await owner.getByRole("button", { name: "Delete", exact: true }).click();
  await owner.getByRole("button", { name: "Yes, delete" }).click();
  await expect(owner.getByText("No inquiry matches.")).toBeVisible();
  const after = await api(owner, "GET", `${ours}/inquiries/list`);
  expect(after.data.items.map((item: { id: string }) => item.id)).toEqual([
    "test-2",
  ]);
});

const plan = {
  plan_key: "standard-monthly",
  type: "monthly",
  price_usd: 4950,
  price_iqd: null as number | null,
  approved: false,
};
let productId: string;

test("a price without approval or a wrong price cannot slip through", async () => {
  const save = (page: Page, price_plans: unknown[]) =>
    api(page, "PUT", `/content/products/${productId}`, {
      data: { price_plans },
    });
  const created = await api(editor, "POST", "/content/products", {
    slug: "test-product",
    data: {
      title: "Test Product",
      summary: "An example",
      product_status: "under_development",
      price_plans: [plan],
    },
  });
  expect(created.status).toBe(201);
  productId = created.data.item.id;

  const empty = { ...plan, price_usd: null, approved: true };
  expect((await save(owner, [empty])).status).toBeGreaterThanOrEqual(400);
  expect((await save(owner, [plan, plan])).status).toBeGreaterThanOrEqual(400);

  const approved = { ...plan, approved: true };
  expect((await save(editor, [approved])).status).toBeGreaterThanOrEqual(400);
  expect((await save(owner, [approved])).status).toBe(200);
  // An editor may change the rest, but not the approved price.
  expect((await save(editor, [approved])).status).toBe(200);
  expect(
    (await save(editor, [{ ...approved, price_usd: 1 }])).status,
  ).toBeGreaterThanOrEqual(400);

  const publish = await api(
    owner,
    "POST",
    `/content/products/${productId}/publish`,
    {},
  );
  expect(publish.status).toBe(200);

  // An editor may translate and publish it with the same price, no other.
  const arabic = await api(editor, "POST", "/content/products", {
    slug: "test-product",
    locale: "ar",
    translationOf: productId,
    data: {
      title: "منتج تجريبي",
      summary: "مثال",
      product_status: "under_development",
      price_plans: [approved],
    },
  });
  expect(arabic.status).toBe(201);
  const arabicId = arabic.data.item.id;
  await api(owner, "PUT", `/content/products/${arabicId}`, {
    data: { price_plans: [{ ...approved, price_usd: 7000 }] },
  });
  const publishArabic = () =>
    api(editor, "POST", `/content/products/${arabicId}/publish`, {});
  expect((await publishArabic()).status).toBeGreaterThanOrEqual(400);
  await api(owner, "PUT", `/content/products/${arabicId}`, {
    data: { price_plans: [approved] },
  });
  expect((await publishArabic()).status).toBe(200);
});

test("the owner enters a price in dollars, not in cents", async () => {
  await owner.goto(`/_emdash/admin/content/products/${productId}`);
  const field = owner.getByRole("group", { name: "Price plans" });
  await expect(field.getByLabel("Price in US dollars")).toHaveValue("49.5");
  await field.getByLabel("Price in US dollars").fill("60.25");
  await field.getByRole("button", { name: "Add a price plan" }).click();
  await field.getByLabel("Price approved").nth(1).check();
  await expect(field.getByRole("alert")).toContainText("needs a price");
  await field.getByRole("button", { name: "Remove" }).nth(1).click();
  await owner.getByRole("button", { name: "Publish changes" }).click();
  await owner
    .getByRole("dialog")
    .getByRole("button", { name: "Publish changes" })
    .click();
  await expect
    .poll(async () => {
      const { data } = await api(owner, "GET", `${ours}/activity/list?size=5`);
      return JSON.stringify(data.items);
    })
    .toContain("standard-monthly: $60.25");
});

test("visitors see an approved price, and can ask for that plan", async ({
  page,
}) => {
  await page.goto("/en/products/test-product");
  await expect(page.getByText("$60.25")).toBeVisible();
  // A price is the same in all languages.
  await page.goto("/ar/products/test-product");
  await expect(page.getByText("$60.25")).toBeVisible();

  await page.goto("/en/products/test-product");
  await page.getByRole("link", { name: /Ask for this plan/ }).click();
  await expect(page.locator("#about")).toHaveValue("product");
  await page.locator("#name").fill("Example buyer");
  await page.locator("#contact").fill("buyer@example.com");
  await page.locator("#message").fill("Private words three");
  await page.locator("main button[type=submit]").click();
  await expect(page.getByRole("status")).toBeVisible();

  await owner.goto("/_emdash/admin/plugins/royalcore/inquiries");
  await expect(owner.getByText("Example buyer")).toBeVisible();
  await expect(
    owner.getByText("Product question: Test Product, standard-monthly"),
  ).toBeVisible();
});

test("a draft can be previewed with a private link", async ({ browser }) => {
  await api(owner, "PUT", `/content/pages/${pageId}`, {
    data: { title: "Changed title", content: text("Changed text") },
  });
  const { status, data } = await api(
    owner,
    "POST",
    `/content/pages/${pageId}/preview-url`,
    {},
  );
  expect(status).toBe(200);
  const visitor = await newVisitor(browser);
  await visitor.goto("/en/test-page");
  await expect(visitor.locator("h1")).toHaveText("Test page");
  const link = new URL(data.url, "http://localhost");
  await visitor.goto(link.pathname + link.search);
  await expect(visitor.locator("h1")).toHaveText("Changed title");

  // The same for a type with its own page design.
  await api(owner, "PUT", `/content/products/${productId}`, {
    data: { title: "Changed product" },
  });
  const product = await api(
    owner,
    "POST",
    `/content/products/${productId}/preview-url`,
    {},
  );
  await visitor.goto("/en/products/test-product");
  await expect(visitor.locator("h1")).toHaveText("Test Product");
  const productLink = new URL(product.data.url, "http://localhost");
  await visitor.goto(productLink.pathname + productLink.search);
  await expect(visitor.locator("h1")).toHaveText("Changed product");
});

test("the list shows placeholders and missing languages", async () => {
  await api(owner, "POST", "/content/services", {
    slug: "test-service",
    data: { title: "Test service", summary: "Example", is_placeholder: true },
  });
  const { data } = await api(editor, "GET", `${ours}/readiness`);
  const find = (title: string) =>
    data.items.find((item: { title: string }) => item.title === title);
  expect(find("Test service")).toMatchObject({
    collection: "services",
    placeholder: true,
    languages: { en: { state: "draft" }, ar: { state: "missing" } },
  });
  expect(find("Changed title")).toMatchObject({
    placeholder: false,
    languages: {
      en: { state: "changed" },
      ar: { state: "missing" },
      ckb: { state: "published" },
    },
  });

  await owner.goto("/_emdash/admin/plugins/royalcore/ready");
  await owner.getByLabel("Show").selectOption("placeholders");
  await expect(owner.getByText("Test service")).toBeVisible();
  await expect(owner.getByText("Changed title")).toHaveCount(0);
});

test("contact details and menus appear on the website", async ({ page }) => {
  await owner.goto("/_emdash/admin/plugins/royalcore/contact");
  const number = owner.getByLabel(/WhatsApp number/);
  await number.fill("0750 000 0000");
  await owner.getByRole("button", { name: "Save" }).click();
  await expect(owner.getByText(/with its country code/)).toBeVisible();
  await number.fill("+964 750 000 0000");
  await owner.getByLabel("Business email").fill("info@example.com");
  await owner.getByLabel("Footer sentence in Arabic").fill("جملة تجريبية");
  await owner.getByRole("button", { name: "Save" }).click();
  await expect(
    owner.getByText("Saved. The website shows it now."),
  ).toBeVisible();

  const item = await api(owner, "POST", "/menus/primary/items?locale=ar", {
    type: "custom",
    label: "صفحة تجريبية",
    customUrl: "/ar/test-page",
  });
  expect(item.status).toBeLessThan(300);

  await page.goto("/ar/");
  const footer = page.locator("footer");
  await expect(footer.getByText("جملة تجريبية")).toBeVisible();
  // The message names the page, so the owner knows what it is about.
  for (const part of ["footer .links", "a.round", ".hero"]) {
    const link = page.locator(part).locator("xpath=descendant-or-self::a");
    await expect(
      link.and(page.locator("[href^='https://wa.me/9647500000000?text=']")),
    ).toHaveCount(1);
  }
  await expect(
    footer.getByRole("link", { name: "info@example.com" }),
  ).toHaveAttribute("href", "mailto:info@example.com");
  await expect(
    page.locator("header").getByRole("link", { name: "صفحة تجريبية" }),
  ).toHaveAttribute("href", "/ar/test-page");
  await page.goto("/en/");
  await expect(page.locator("header")).not.toContainText("صفحة تجريبية");
  await expect(page.locator("footer")).toContainText(
    "Strong core. Fast forward.",
  );
});

test("search text of a page is changed in the admin area", async ({ page }) => {
  const { status } = await api(owner, "PUT", `/content/pages/${pageId}`, {
    seo: { title: "Search title", description: "Search description" },
  });
  expect(status).toBe(200);
  await api(owner, "POST", `/content/pages/${pageId}/publish`, {});
  await page.goto("/en/test-page");
  await expect(page.locator("meta[name=description]")).toHaveAttribute(
    "content",
    "Search description",
  );
  await expect(page).toHaveTitle(/Search title/);
});

test("visitors on a phone receive a smaller copy of a large picture", async ({
  page,
}) => {
  const item = await owner.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 2400;
    canvas.height = 1500;
    const paint = canvas.getContext("2d")!;
    for (let x = 0; x < 2400; x += 20) {
      for (let y = 0; y < 1500; y += 20) {
        paint.fillStyle = `hsl(${(x * y) % 360} 60% 50%)`;
        paint.fillRect(x, y, 20, 20);
      }
    }
    const blob = await new Promise<Blob>((done) =>
      canvas.toBlob((result) => done(result!), "image/jpeg", 0.95),
    );
    const form = new FormData();
    form.append("file", new File([blob], "large.jpg", { type: "image/jpeg" }));
    form.append("width", "2400");
    form.append("height", "1500");
    const response = await fetch("/_emdash/api/media", {
      method: "POST",
      headers: { "X-EmDash-Request": "1" },
      body: form,
    });
    return ((await response.json()) as any).data.item;
  });
  await api(owner, "PUT", `/content/pages/${pageId}`, {
    data: {
      content: [
        {
          _type: "image",
          _key: "picture",
          asset: { _ref: item.id, url: item.url },
          alt: "Colored squares",
          width: 2400,
          height: 1500,
        },
      ],
    },
  });
  await api(owner, "POST", `/content/pages/${pageId}/publish`, {});

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en/test-page");
  const picture = page.getByRole("img", { name: "Colored squares" });
  await expect
    .poll(() => picture.evaluate((img: HTMLImageElement) => img.complete))
    .toBe(true);
  const address = await picture.evaluate(
    (img: HTMLImageElement) => img.currentSrc,
  );
  const small = await page.request.get(address);
  expect(small.status()).toBe(200);
  expect((await small.body()).length).toBeLessThan(item.size / 3);
});

test("a file that only pretends to be a picture is refused", async () => {
  const result = await owner.evaluate(async () => {
    const form = new FormData();
    const words = "<script>alert(1)</script>";
    form.append("file", new File([words], "a.png", { type: "image/png" }));
    const response = await fetch("/_emdash/api/media", {
      method: "POST",
      headers: { "X-EmDash-Request": "1" },
      body: form,
    });
    return { status: response.status, body: await response.json() };
  });
  expect(result.status).toBe(400);
  expect((result.body as any).error.message).toContain("JPG, PNG");
});

test("important changes are recorded, without private words", async () => {
  await api(owner, "POST", "/settings", { tagline: "Strong core." });
  await api(owner, "POST", `/content/pages/${pageId}/unpublish`, {});
  await api(owner, "DELETE", `/content/pages/${pageId}`);
  const { data } = await api(owner, "GET", `${ours}/activity/list`);
  const actions = data.items.map((item: { action: string }) => item.action);
  for (const action of [
    "user.signed_in",
    "user.invited",
    "user.joined",
    "content.published",
    "content.taken_down",
    "content.deleted",
    "price.changed",
    "settings.changed",
    "menu.changed",
    "file.deleted",
    "inquiry.deleted",
  ]) {
    expect(actions).toContain(action);
  }
  for (const item of data.items) expect(item.user, item.action).toBeTruthy();
  expect(data.items[0]).toMatchObject({
    action: "content.deleted",
    detail: "Changed title, en",
  });
  const all = JSON.stringify(data);
  expect(all).toContain("standard-monthly: $49.50");
  expect(all).not.toMatch(/Private words|Example visitor|Called back/);
});

test("our screens fit a phone and follow the accessibility rules", async () => {
  await owner.setViewportSize({ width: 360, height: 800 });
  for (const [path, heading] of [
    ["/plugins/royalcore/inquiries", "Inquiries"],
    ["/plugins/royalcore/ready", "To finish"],
    ["/plugins/royalcore/contact", "Contact details"],
    ["/plugins/royalcore/activity", "Activity"],
    ["", "To finish before launch"],
  ] as const) {
    await owner.goto(`/_emdash/admin${path}`);
    await expect(
      owner.getByRole("heading", { name: heading, exact: true }),
    ).toBeVisible();
    await expect(owner.getByText("Loading…")).toHaveCount(0);
    const overflow = await owner.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page: owner })
      .include(".rc")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      violations.map((item) => `${path} ${item.id}: ${item.nodes[0]?.html}`),
    ).toEqual([]);
  }
});

test("every content type can be created, changed, published and deleted", async () => {
  const required: Record<string, Record<string, unknown>> = {
    pages: {},
    services: { summary: "Short" },
    industries: {},
    products: { summary: "Short", product_status: "under_development" },
    projects: { summary: "Short", project_status: "completed" },
    articles: { summary: "Short" },
    faqs: { answer: text("Answer") },
    page_sections: {},
  };
  for (const [type, data] of Object.entries(required)) {
    const made = await api(editor, "POST", `/content/${type}`, {
      slug: "circle",
      data: { title: "Circle", ...data },
    });
    expect(made.status, `create ${type}`).toBe(201);
    const item = `/content/${type}/${made.data.item.id}`;
    const steps = [
      ["PUT", item, { data: { title: "Changed" } }],
      ["POST", `${item}/publish`, {}],
      ["POST", `${item}/unpublish`, {}],
      ["DELETE", item, undefined],
      ["POST", `${item}/restore`, {}],
    ] as const;
    for (const [method, path, body] of steps) {
      const { status } = await api(editor, method, path, body);
      expect(status, `${method} ${path}`).toBe(200);
    }
    const kept = await api(editor, "GET", item);
    expect(kept.data.item.data.title, type).toBe("Changed");
    expect(kept.data.item.status, type).not.toBe("published");
    await api(owner, "DELETE", item);
    const gone = await api(owner, "DELETE", `${item}/permanent`);
    expect(gone.status, `permanent ${type}`).toBe(200);
    expect((await api(owner, "GET", item)).status).toBe(404);
  }
});

test("search in the admin area works, and is closed to strangers", async ({
  request,
}) => {
  const path = "/_emdash/api/search?q=title";
  expect((await owner.request.get(path)).status()).toBe(200);
  expect((await request.get(path)).status()).toBe(404);
});

test("a published change replaces the ready copy at once", async ({
  request,
}) => {
  const made = await api(owner, "POST", "/content/pages", {
    slug: "about",
    data: { title: "First title" },
  });
  const item = `/content/pages/${made.data.item.id}`;
  await api(owner, "POST", `${item}/publish`, {});
  const visit = () => request.get("/en/about");
  await expect
    .poll(async () => (await visit()).headers()["x-page-copy"])
    .toBe("yes");
  expect(await (await visit()).text()).toContain("First title");
  await api(owner, "PUT", item, { data: { title: "Second title" } });
  await api(owner, "POST", `${item}/publish`, {});
  expect(await (await visit()).text()).toContain("Second title");
  await api(owner, "DELETE", item);
});
