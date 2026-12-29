export const LOCALES = ["en", "ar", "ckb"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Remembers the language the visitor chose. */
export const LOCALE_COOKIE = "rc_lang";

export const LOCALE_INFO: Record<Locale, { name: string; dir: "ltr" | "rtl" }> =
  {
    en: { name: "English", dir: "ltr" },
    ar: { name: "العربية", dir: "rtl" },
    ckb: { name: "کوردی", dir: "rtl" },
  };

export function isLocale(value: unknown): value is Locale {
  return (LOCALES as readonly unknown[]).includes(value);
}

/** Splits "/ar/products/x" into its language and "/products/x". */
export function splitPath(pathname: string): {
  locale: Locale | null;
  path: string;
} {
  const first = pathname.split("/")[1];
  if (!isLocale(first)) return { locale: null, path: pathname };
  return { locale: first, path: pathname.slice(first.length + 1) || "/" };
}

/** Public address of a page in one language. The path has no language in it. */
export function localePath(locale: Locale, path = "/"): string {
  return `/${locale}${path.startsWith("/") ? path : `/${path}`}`;
}
