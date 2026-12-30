import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const LANGUAGES = ["en", "ar", "ckb"] as const;
const PAGES = [
  "",
  "services",
  "services/erp-and-business-management",
  "products",
  "products/test-product",
  "industries",
  "about",
  "contact",
  "privacy",
];
/** Examples that exist in English only. */
const ENGLISH = [
  "projects",
  "projects/example-project",
  "insights",
  "insights/ready-made-or-custom",
];

/** Collects errors, also those of blocked scripts and missing files. */
function watch(page: Page): string[] {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400) problems.push(response.url());
  });
  return problems;
}

const pageList = [
  ...LANGUAGES.flatMap((code) => PAGES.map((path) => `/${code}/${path}`)),
  ...ENGLISH.map((path) => `/en/${path}`),
];
for (const address of pageList) {
  test(`${address}: opens, fits every width, is accessible`, async ({
    page,
  }) => {
    const problems = watch(page);
    const code = address.split("/")[1]!;
    await page.setViewportSize({ width: 1440, height: 900 });
    expect((await page.goto(address))?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", code);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("meta[name=description]")).toHaveAttribute(
      "content",
      /.{20,}/,
    );
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
      "href",
      new RegExp(`${address}$`),
    );
    for (const width of [360, 390, 768, 1024, 1100, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      expect(overflow, `sideways scrolling at ${width}`).toBeLessThanOrEqual(0);
      if (width !== 360 && width !== 1440) continue;
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        violations.map((item) => [item.id, item.nodes[0]?.html]),
        `at ${width}`,
      ).toEqual([]);
    }
    expect(problems).toEqual([]);
  });
}

test("every link on every page leads somewhere", async ({ page, request }) => {
  const links = new Set<string>();
  for (const address of pageList) {
    await page.goto(address);
    const found = await page
      .locator("main a[href^='/'], header a[href^='/'], footer a[href^='/']")
      .evaluateAll((all) =>
        all
          // The other languages of an example are not translated on purpose.
          .filter((link) => !link.hasAttribute("data-locale"))
          .map((link) => link.getAttribute("href")!),
      );
    for (const link of found) links.add(link);
  }
  expect(links.size).toBeGreaterThan(60);
  const broken: string[] = [];
  await Promise.all(
    [...links].map(async (link) => {
      const response = await request.get(link);
      if (!response.ok()) broken.push(link);
    }),
  );
  expect(broken).toEqual([]);
});

test("Arabic and Kurdish pages contain no English sentences", async ({
  page,
}) => {
  for (const code of ["ar", "ckb"]) {
    for (const path of PAGES) {
      await page.goto(`/${code}/${path}`);
      const text = await page.locator("main").innerText();
      expect(
        text.match(/[A-Za-z]+(?: [A-Za-z]+){2,}/g) ?? [],
        `${code}/${path}`,
      ).toEqual([]);
    }
  }
});

test("a page that exists in English only offers the English page", async ({
  page,
}) => {
  const response = await page.goto("/ckb/projects/example-project");
  expect(response?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("lang", "ckb");
  await expect(page.locator("main a")).toHaveAttribute(
    "href",
    "/en/projects/example-project",
  );
  // Without a translated project, the list and its menu item stay hidden.
  expect((await page.goto("/ckb/projects"))?.status()).toBe(404);
  await expect(page.locator("main a")).toHaveAttribute("href", "/en/projects");
  await expect(
    page.locator("a[href='/ckb/projects']:not([data-locale])"),
  ).toHaveCount(0);
  await page.goto("/en/");
  await expect(page.locator("header nav a[href='/en/projects']")).toHaveCount(
    1,
  );
});

test("no price is shown before it is approved, and nothing is sold", async ({
  page,
}) => {
  await page.goto("/en/products/test-product");
  const html = await page.content();
  expect(html).not.toMatch(/\$\s?\d|\d\s?IQD|\bbuy\b/i);
  await expect(page.getByText("Under development")).toBeVisible();
});

test("the phone menu opens, keeps the focus and closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ar/");
  const open = page.getByRole("button", { name: "القائمة" });
  await open.click();
  const menu = page.getByRole("dialog");
  await expect(menu).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((item) => item.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(open).toBeFocused();
  await open.click();
  await menu.getByRole("link", { name: "الخدمات" }).click();
  await expect(page).toHaveURL(/\/ar\/services$/);
});

test("the header changes its colors below the dark scene", async ({ page }) => {
  await page.goto("/en/");
  const header = page.locator(".header");
  await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.mouse.wheel(0, 1500);
  await expect(header).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(header).toBeInViewport();
});

test("a picture can be enlarged and closed", async ({ page }) => {
  await page.goto("/en/products/test-product");
  await page.getByRole("link", { name: "Screen 2" }).click();
  const dialog = page.locator("dialog.enlarged");
  await expect(dialog.getByRole("img", { name: "Screen 2" })).toBeVisible();
  await expect
    .poll(() =>
      dialog
        .locator("img")
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(300);
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();
});

test("articles can be chosen by subject", async ({ page }) => {
  await page.goto("/en/insights");
  await expect(page.locator("main article")).toHaveCount(2);
  await page.locator(".filters").getByText("Products").click();
  await expect(page).toHaveURL(/tag=products/);
  await expect(page.locator("main article")).toHaveCount(1);
  await expect(page.locator(".filters a[aria-current]")).toHaveText("Products");
});

test("the sitemap lists real pages with their language", async ({
  request,
}) => {
  const map = await (await request.get("/sitemap.xml")).text();
  const addresses = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => new URL(match[1]!).pathname,
  );
  expect(addresses).toContain("/en/");
  expect(addresses).toContain("/ckb/products/test-product");
  expect(addresses).toContain("/en/insights/ready-made-or-custom");
  expect(addresses).not.toContain("/ar/projects");
  expect(new Set(addresses).size).toBe(addresses.length);
  for (const address of addresses) {
    const response = await request.get(address, { maxRedirects: 0 });
    expect(response.status(), address).toBe(200);
  }
});

test("the approved words of the company are on the pages", async ({ page }) => {
  await page.goto("/en/");
  await expect(page.getByText("We start with your problem")).toBeVisible();
  await expect(page.locator(".steps li")).toHaveCount(8);
  await expect(page.locator(".steps li").nth(2)).toContainText(
    "You receive: A proposal to approve",
  );
  await page.goto("/en/about");
  await expect(page.getByText(/simplify their daily work/)).toBeVisible();
  await expect(page.locator(".rows h3")).toHaveText([
    "Dependable",
    "Clear",
    "Honest",
    "Useful",
    "Responsible",
  ]);
  // Only the vision still waits for its words.
  await expect(page.locator("main .example")).toHaveCount(1);
});

test("a list names only the languages it exists in", async ({ page }) => {
  for (const path of ["projects", "insights"]) {
    await page.goto(`/en/${path}`);
    await expect(page.locator("link[hreflang=en]")).toHaveCount(1);
    await expect(page.locator("link[hreflang=ar]")).toHaveCount(0);
  }
  await page.goto("/en/products");
  await expect(page.locator("link[hreflang=ar]")).toHaveCount(1);
});

test("a shared link shows a picture", async ({ page, request }) => {
  for (const address of ["/en/", "/ar/products/test-product"]) {
    await page.goto(address);
    const picture = await page
      .locator("meta[property='og:image']")
      .getAttribute("content");
    expect(picture, address).toMatch(/^http/);
    const response = await request.get(new URL(picture!).pathname);
    expect(response.headers()["content-type"]).toBe("image/jpeg");
  }
});

test("headings follow each other without a gap", async ({ page }) => {
  for (const address of pageList) {
    await page.goto(address);
    const levels = await page
      .locator("h1, h2, h3, h4")
      .evaluateAll((all) =>
        all
          .filter((item) => !item.closest("dialog"))
          .map((item) => Number(item.tagName[1])),
      );
    levels.forEach((level, index) =>
      expect(level, address).toBeLessThanOrEqual((levels[index - 1] ?? 0) + 1),
    );
  }
});

test("strangers cannot find examples behind the pages", async ({
  page,
  request,
}) => {
  await page.goto("/en/");
  for (const address of [
    "/_emdash/api/search?q=example",
    "/_emdash/api/search/suggest?q=example",
    "/sitemap-pages.xml",
    "/_emdash/oauth/authorize",
    "/.well-known/oauth-authorization-server",
  ]) {
    const response = await request.get(address);
    expect(response.status(), address).toBe(404);
  }
  const register = await request.post("/_emdash/api/oauth/register", {
    data: { redirect_uris: ["https://example.com/"], client_name: "x" },
  });
  expect(register.status()).toBe(404);
});

test("the first words of the homepage stay beside the laptop", async ({
  page,
}) => {
  for (const code of LANGUAGES) {
    for (const width of [1100, 1300, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${code}/`);
      const share = await page.locator("h1").evaluate((title) => {
        const range = document.createRange();
        range.selectNodeContents(title);
        const box = range.getBoundingClientRect();
        const end = document.dir === "rtl" ? innerWidth - box.left : box.right;
        return end / innerWidth;
      });
      expect(share, `${code} at ${width}`).toBeLessThan(0.45);
    }
  }
});

test("visitors get a ready copy, which carries the security headers", async ({
  request,
}) => {
  await request.get("/en/industries");
  await expect
    .poll(
      async () =>
        (await request.get("/en/industries")).headers()["x-page-copy"],
    )
    .toBe("yes");
  const copy = await request.get("/en/industries");
  expect(copy.status()).toBe(200);
  expect(copy.headers()["content-security-policy"]).toContain("script-src");
  expect(await copy.text()).toContain("</html>");
  const contact = await request.get("/en/contact");
  expect(contact.headers()["x-page-copy"]).toBeUndefined();
});
