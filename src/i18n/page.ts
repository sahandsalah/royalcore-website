import { DEFAULT_LOCALE, isLocale, splitPath, type Locale } from "./config";

/**
 * Language of a page below src/pages/[...locale]. English pages arrive without
 * a language, because src/middleware.ts takes it off. Null means the address
 * is wrong.
 */
export function pageLocale(param: string | undefined): Locale | null {
  if (param === undefined) return DEFAULT_LOCALE;
  return isLocale(param) && param !== DEFAULT_LOCALE ? param : null;
}

/** Where visitors go when loadItem finds nothing they can read. */
export const fallbackPage = (state: "missing" | "untranslated") =>
  state === "missing" ? "/404" : "/untranslated";

export function formatDate(date: Date, locale: Locale): string {
  const region = { en: "en-GB", ar: "ar-IQ-u-nu-latn", ckb: "ckb-u-nu-latn" };
  return date.toLocaleDateString(region[locale], {
    dateStyle: "long",
    timeZone: "Asia/Baghdad",
  });
}

/**
 * Address the visitor asked for, without its language. Give it
 * Astro.originPathname, which stays the same when a page passes them on.
 */
export function visitedPath(originPathname: string): string {
  return splitPath(originPathname).path.replace(/(?<=.)\/+$/, "");
}
