import { decodeSlug, getEmDashEntry, getTranslations } from "emdash";
import { siteMode } from "../features/environment";
import { isHidden } from "../features/readiness";
import { isLocale, type Locale } from "../i18n/config";

/**
 * Finds a page in one language. "untranslated" means the page exists in
 * English only, so visitors are offered the English page and never see mixed
 * languages.
 */
export async function loadPage(locale: Locale, rawSlug: string | undefined) {
  const slug = decodeSlug(rawSlug);
  if (!slug) return { state: "missing" } as const;

  const { entry, error, fallbackLocale } = await getEmDashEntry("pages", slug, {
    locale,
  });
  if (error) throw error;
  if (!entry || isHidden(entry.data, siteMode())) {
    return { state: "missing" } as const;
  }
  if (fallbackLocale && fallbackLocale !== locale) {
    return { state: "untranslated", slug } as const;
  }

  const { translations } = await getTranslations("pages", entry.data.id);
  const available = translations
    .filter((item) => item.status === "published")
    .map((item) => item.locale)
    .filter(isLocale);
  return { state: "found", slug, entry, available } as const;
}
