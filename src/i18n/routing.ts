import { DEFAULT_LOCALE, isLocale, localePath, splitPath } from "./config";

export type RouteDecision =
  | { type: "next" }
  | { type: "rewrite"; path: string }
  | { type: "redirect"; path: string; status: 301 | 302 };

/** Decides how a requested address reaches a page. */
export function decideRoute(
  pathname: string,
  chosenLocale?: string,
): RouteDecision {
  // Admin area, built files, and files such as /robots.txt have no language.
  if (pathname.startsWith("/_") || /\.[a-z0-9]+$/i.test(pathname)) {
    return { type: "next" };
  }

  const { locale, path } = splitPath(pathname);
  if (locale === null) {
    if (pathname === "/") {
      const target = isLocale(chosenLocale) ? chosenLocale : DEFAULT_LOCALE;
      return { type: "redirect", path: localePath(target), status: 302 };
    }
    // Removing extra slashes stops "//other.site" from leaving this website.
    const clean = `/${pathname.replace(/^[/\\]+/, "")}`;
    return {
      type: "redirect",
      path: localePath(DEFAULT_LOCALE, clean),
      status: 301,
    };
  }

  return locale === DEFAULT_LOCALE
    ? { type: "rewrite", path }
    : { type: "next" };
}
