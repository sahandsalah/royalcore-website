import type { APIRoute } from "astro";
import { writeSitemap, type SitemapRow } from "../content/sitemap";
import { database, siteMode } from "../features/environment";
import { isLocale, LOCALES, type Locale } from "../i18n/config";

/** Where the items of each type live. Fixed pages have their own address. */
const FOLDERS = {
  pages: "",
  services: "services/",
  products: "products/",
  projects: "projects/",
  articles: "insights/",
} as const;

/** These pages always exist, even before their texts do. */
const FIXED = ["", "services", "industries", "contact"];

interface Row {
  slug: string;
  locale: string;
  changed: string;
}

// Replaces the list from EmDash, which writes English addresses without /en/.
export const GET: APIRoute = async ({ url }) => {
  const db = database();
  const types = Object.keys(FOLDERS) as (keyof typeof FOLDERS)[];
  const answers = await db.batch<Row>(
    types.map((type) =>
      db
        .prepare(
          `SELECT slug, locale, substr(updated_at, 1, 10) AS changed
           FROM ec_${type}
           WHERE status = 'published' AND deleted_at IS NULL
             AND (?1 OR NOT coalesce(is_placeholder, 0))
           ORDER BY slug`,
        )
        .bind(siteMode() === "live" ? 0 : 1),
    ),
  );

  const rows = new Map<string, SitemapRow>();
  for (const path of FIXED) rows.set(path, { path, locales: [...LOCALES] });
  types.forEach((type, index) => {
    const found = answers[index]!.results;
    for (const { slug, locale, changed } of found) {
      if (!isLocale(locale)) continue;
      const path =
        slug === "home" && type === "pages" ? "" : FOLDERS[type] + slug;
      const row = rows.get(path) ?? { path, locales: [] };
      rows.set(path, row);
      if (!row.locales.includes(locale)) row.locales.push(locale);
      if (!row.changed || changed > row.changed) row.changed = changed;
    }
    // These list pages exist only in languages that have an item.
    const list = {
      products: "products",
      projects: "projects",
      articles: "insights",
    }[type as string];
    if (list) {
      const locales = [...new Set(found.map((item) => item.locale))];
      if (locales.length === 0) rows.delete(list);
      else rows.set(list, { path: list, locales: locales as Locale[] });
    }
  });

  return new Response(writeSitemap(url.origin, [...rows.values()]), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
