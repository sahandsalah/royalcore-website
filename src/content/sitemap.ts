import type { Locale } from "../i18n/config";
import { LOCALES, localePath } from "../i18n/config";

export interface SitemapRow {
  /** Address without its language. */
  path: string;
  locales: Locale[];
  changed?: string | undefined;
}

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/** Every page in every language, each with links to its other languages. */
export function writeSitemap(origin: string, rows: SitemapRow[]): string {
  const address = (locale: Locale, path: string) =>
    escape(origin + localePath(locale, path));
  const pages = rows.flatMap(({ path, locales, changed }) => {
    const links = LOCALES.filter((code) => locales.includes(code)).map(
      (code) =>
        `<xhtml:link rel="alternate" hreflang="${code}" href="${address(code, path)}"/>`,
    );
    return locales.map(
      (locale) =>
        `<url><loc>${address(locale, path)}</loc>${changed ? `<lastmod>${changed}</lastmod>` : ""}${links.join("")}</url>`,
    );
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.join("\n")}
</urlset>
`;
}
