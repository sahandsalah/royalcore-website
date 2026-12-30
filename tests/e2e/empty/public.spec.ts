import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const languages = [
  { code: "en", dir: "ltr", font: "Sora Variable" },
  { code: "ar", dir: "rtl", font: "Vazirmatn Variable" },
  { code: "ckb", dir: "rtl", font: "Vazirmatn Variable" },
];
const widths = [360, 390, 820, 1100, 1440, 1920];

for (const { code, dir, font } of languages) {
  test(`${code}: direction, fonts, links and layout`, async ({ page }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });

    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${code}/`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      expect(overflow, `sideways scrolling at ${width}px`).toBeLessThanOrEqual(
        0,
      );
    }

    await expect(page.locator("html")).toHaveAttribute("lang", code);
    await expect(page.locator("html")).toHaveAttribute("dir", dir);
    await expect(page.locator("h1")).toHaveCSS(
      "font-family",
      new RegExp(`^"${font}`),
    );
    for (const other of languages) {
      await expect(
        page.locator(`link[rel=alternate][hreflang=${other.code}]`),
      ).toHaveAttribute("href", new RegExp(`/${other.code}/$`));
    }
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
      "href",
      new RegExp(`/${code}/$`),
    );
    expect(problems).toEqual([]);
  });

  test(`${code}: accessibility rules`, async ({ page }) => {
    for (const path of ["", "nothing-here"]) {
      await page.goto(`/${code}/${path}`);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(violations.map((item) => item.id)).toEqual([]);
    }
  });

  test(`${code}: page not found`, async ({ page }) => {
    for (const path of ["nothing-here", "nothing/here/at-all"]) {
      const response = await page.goto(`/${code}/${path}`);
      expect(response?.status()).toBe(404);
      await expect(page.locator("html")).toHaveAttribute("lang", code);
    }
  });
}

test("design system page follows the accessibility rules", async ({ page }) => {
  await page.goto("/en/design-system");
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((item) => item.id)).toEqual([]);
});

test("the chosen language is remembered", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/en\/$/);
  await page.locator("header summary").click();
  await page.locator("header [data-locale=ckb]").click();
  await expect(page).toHaveURL(/\/ckb\/$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/ckb\/$/);
});

test("changing the language keeps the page", async ({ page }) => {
  await page.goto("/en/some-page");
  await page.locator("footer [data-locale=ar]").click();
  await expect(page).toHaveURL(/\/ar\/some-page$/);
});

test("security headers are sent", async ({ request }) => {
  const headers = (await request.get("/en/")).headers();
  expect(headers["content-security-policy"]).toContain("script-src 'self';");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-robots-tag"]).toContain("noindex");
});

test("the lock closes every address outside this computer", async ({
  request,
}) => {
  for (const path of ["/en/", "/_emdash/admin/setup", "/_emdash/api/setup"]) {
    const response = await request.get(path, {
      headers: { Host: "test.example.com" },
      maxRedirects: 0,
    });
    // No key exists here, so the test website must stay closed.
    expect(response.status(), path).toBe(503);
    expect(await response.text()).toBe("This website is not set up.");
  }
});
