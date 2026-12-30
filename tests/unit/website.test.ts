import { expect, test } from "vitest";
import { splitIntro } from "../../src/content/blocks";
import { writeSitemap } from "../../src/content/sitemap";
import { chooseMenu } from "../../src/features/menu";
import { formatPrice, publicPlans } from "../../src/features/prices";
import { pageLocale, visitedPath } from "../../src/i18n/page";
import { readContentFile } from "./content-file";

test("visitors never receive a price that is not approved", () => {
  const plans = publicPlans([
    { plan_key: "a", type: "monthly", price_usd: 4950, approved: false },
    { plan_key: "b", type: "annual", price_iqd: 60000, approved: true },
    { plan_key: "c", type: "contact", price_usd: 1, approved: true },
  ]);
  expect(plans).toEqual([
    { plan_key: "a", type: "monthly", prices: [] },
    { plan_key: "b", type: "annual", prices: [["IQD", 60000]] },
    { plan_key: "c", type: "contact", prices: [] },
  ]);
  expect(publicPlans(null)).toEqual([]);
});

test("prices are written with their currency", () => {
  expect(formatPrice("USD", 4950, "en")).toBe("$49.50");
  expect(formatPrice("USD", 5000, "en")).toBe("$50");
  expect(formatPrice("IQD", 60000, "en")).toBe("60,000 IQD");
  expect(formatPrice("IQD", 60000, "ar")).toBe("60,000 د.ع");
  expect(formatPrice("IQD", 60000, "ckb")).toBe("60,000 د.ع");
});

test("projects and articles enter the menu only when one is published", () => {
  const menu = ["services", "projects", "insights", "privacy"].map((slug) => ({
    url: `/en/${slug}`,
    label: slug,
  }));
  const labels = (projects: boolean, insights: boolean) =>
    chooseMenu(menu, [], {
      projects,
      insights,
      privacy: insights,
      about: true,
      products: true,
    }).map((item) => item.label);
  expect(labels(false, false)).toEqual(["services"]);
  expect(labels(true, true)).toEqual([
    "services",
    "projects",
    "insights",
    "privacy",
  ]);
  // An empty menu falls back to the usual pages.
  const has = {
    projects: false,
    insights: true,
    privacy: false,
    about: true,
    products: true,
  };
  expect(chooseMenu([], menu, has)).toEqual([menu[0], menu[2]]);
});

test("the starter content has every text in three languages", () => {
  const { content } = readContentFile();
  for (const [type, items] of Object.entries(content)) {
    if (type === "projects" || type === "articles") continue; // Examples.
    const slugs = new Set(items.map((item) => item.slug));
    for (const slug of slugs) {
      const languages = items
        .filter((item) => item.slug === slug)
        .map((item) => item.locale);
      expect(languages, `${type}/${slug}`).toEqual(["en", "ar", "ckb"]);
    }
  }
});

test("texts that the owner has not approved are marked as examples", () => {
  const { content } = readContentFile();
  const isExample = (type: string, slug: string) =>
    content[type]!.filter((item) => item.slug === slug).every(
      (item) => item.data.is_placeholder === true,
    );
  for (const [type, slug] of [
    ["page_sections", "vision"],
    ["pages", "privacy"],
    ["products", "test-product"],
    ["projects", "example-project"],
  ] as const) {
    expect(isExample(type, slug), slug).toBe(true);
  }
});

test("the sitemap has the language in every address", () => {
  const map = writeSitemap("https://example.com", [
    { path: "", locales: ["en", "ar", "ckb"] },
    { path: "insights/a", locales: ["en"], changed: "2026-12-29" },
  ]);
  expect(map.match(/<url>/g)).toHaveLength(4);
  expect(map).toContain("<loc>https://example.com/en/</loc>");
  expect(map).toContain('hreflang="ckb" href="https://example.com/ckb/"');
  expect(map).toContain(
    "<loc>https://example.com/en/insights/a</loc><lastmod>2026-12-29</lastmod>",
  );
  expect(map).not.toContain("/ar/insights/a");
});

test("addresses with a wrong language have no page", () => {
  expect(pageLocale(undefined)).toBe("en");
  expect(pageLocale("ckb")).toBe("ckb");
  // The middleware takes "en" off, so "/en/en/services" must not work.
  for (const wrong of ["en", "fr", "ar/ckb"]) {
    expect(pageLocale(wrong), wrong).toBeNull();
  }
});

test("only a first paragraph becomes the large sentence", () => {
  const block = (style: string, listItem?: string) =>
    ({ _type: "block", _key: style, style, listItem }) as never;
  const [text, title] = [block("normal"), block("h2")];
  expect(splitIntro([text, title])).toEqual({ intro: [text], rest: [title] });
  expect(splitIntro([title, text])).toEqual({
    intro: null,
    rest: [title, text],
  });
  expect(splitIntro([block("normal", "bullet")]).intro).toBeNull();
  expect(splitIntro(null)).toEqual({ intro: null, rest: [] });
});

test("the visited address has no language and no slash at the end", () => {
  expect(visitedPath("/ckb/")).toBe("/");
  expect(visitedPath("/en/services/")).toBe("/services");
  expect(visitedPath("/ar/insights/a")).toBe("/insights/a");
});

test("the menu has no link to an About page that is not ready", () => {
  const has = {
    projects: true,
    insights: true,
    privacy: true,
    about: false,
    products: true,
  };
  const menu = [
    { label: "About us", url: "/en/about" },
    { label: "Services", url: "/en/services" },
  ];
  expect(chooseMenu(menu, [], has)).toEqual([menu[1]]);
});

test("products leave the menu until the first one is published", () => {
  const ready = { projects: true, insights: true, privacy: true, about: true };
  const menu = [
    { label: "Services", url: "/ar/services" },
    { label: "Products", url: "/ar/products" },
  ];
  expect(chooseMenu(menu, [], { ...ready, products: false })).toEqual([
    menu[0],
  ]);
  expect(chooseMenu(menu, [], { ...ready, products: true })).toEqual(menu);
});

test("each work step says what the customer receives", () => {
  const steps = readContentFile().content["page_sections"]!.filter(
    ({ slug }) => slug === "how-we-work",
  );
  expect(steps).toHaveLength(3);
  for (const { data } of steps) {
    const items = data["items"] as Record<string, string>[];
    expect(items).toHaveLength(8);
    for (const item of items) expect(item["receive"]).toBeTruthy();
  }
});
