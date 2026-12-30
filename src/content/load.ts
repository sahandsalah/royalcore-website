import {
  decodeSlug,
  getEmDashCollection,
  getEmDashEntry,
  getMenu,
  getPluginSetting,
  getTranslations,
  type EmDashCollections,
} from "emdash";
import {
  CONTACT_SETTING,
  PLUGIN_ID,
  type ContactDetails,
} from "../features/contact";
import { database, siteMode } from "../features/environment";
import { chooseMenu, type HiddenPage, type MenuLink } from "../features/menu";
import { isHidden } from "../features/readiness";
import { isLocale, localePath, type Locale } from "../i18n/config";
import { WORDS, type Words } from "../i18n/ui";

type Type = keyof EmDashCollections;

/** Published items in one language, without examples on the live website. */
export async function loadList<T extends Type>(
  type: T,
  locale: Locale,
  options: {
    where?: Record<string, string | string[]>;
    orderBy?: Record<string, "asc" | "desc">;
  } = {},
) {
  const { entries, error } = await getEmDashCollection(type, {
    ...options,
    locale,
  });
  if (error) throw error;
  return entries.filter(({ data }) => !isHidden(data, siteMode()));
}

/** Languages in which at least one item of this type can be seen. */
export async function localesWith(type: "products" | "projects" | "articles") {
  const { results } = await database()
    .prepare(
      `SELECT DISTINCT locale FROM ec_${type}
       WHERE status = 'published' AND deleted_at IS NULL
         AND (?1 OR NOT coalesce(is_placeholder, 0))`,
    )
    .bind(siteMode() === "live" ? 0 : 1)
    .all<{ locale: string }>();
  return results.map(({ locale }) => locale).filter(isLocale);
}

export const byOrder = { orderBy: { order: "asc" as const } };

/**
 * Finds one item in one language. "untranslated" means it exists in English
 * only, so visitors are offered the English page and never see mixed
 * languages.
 */
export async function loadItem<T extends Type>(
  type: T,
  locale: Locale,
  rawSlug: string | undefined,
) {
  const slug = decodeSlug(rawSlug);
  if (!slug) return { state: "missing" } as const;

  const { entry, error, fallbackLocale, isPreview } = await getEmDashEntry(
    type,
    slug,
    { locale },
  );
  if (error) throw error;
  if (!entry || (!isPreview && isHidden(entry.data, siteMode()))) {
    return { state: "missing" } as const;
  }
  if (fallbackLocale && fallbackLocale !== locale) {
    return { state: "untranslated" } as const;
  }

  const { translations } = await getTranslations(type, entry.data.id);
  const available = translations
    .filter((item) => item.status === "published")
    .map((item) => item.locale)
    .filter(isLocale);
  return { state: "found", slug, entry, available, isPreview } as const;
}

/**
 * Texts of a page that always exists, such as /services. Without a
 * translation the page keeps its name and shows no English sentence.
 */
export async function loadPageText(locale: Locale, slug: string) {
  const result = await loadItem("pages", locale, slug);
  return result.state === "found" ? result : null;
}

/** Parts that several pages share, such as "How we work". */
export async function loadSections<Slug extends string>(
  locale: Locale,
  slugs: readonly Slug[],
) {
  const entries = await loadList("page_sections", locale, {
    where: { slug: [...slugs] },
  });
  type Section = (typeof entries)[number]["data"];
  const found: Partial<Record<Slug, Section>> = {};
  for (const { data } of entries) found[data.slug as Slug] = data;
  return found;
}

/** Items joined to this one, in either direction, in the visitor's language. */
export async function loadRelated<T extends Type>(
  type: T,
  locale: Locale,
  item: { id: string },
) {
  const { results } = await database()
    .prepare(
      `SELECT r.parent_group AS a, r.child_group AS b
       FROM _emdash_content_references r
       WHERE ?1 IN (r.parent_group, r.child_group)`,
    )
    .bind(groupOf(item))
    .all<{ a: string; b: string }>();
  if (results.length === 0) return [];
  const groups = new Set(results.flatMap(({ a, b }) => [a, b]));
  const items = await loadList(type, locale, byOrder);
  return items.filter(
    ({ data }) => data.id !== item.id && groups.has(groupOf(data)),
  );
}

/** Joins the three language versions of an item. */
export const groupOf = (data: { id: string }) =>
  (data as { translationGroup?: string }).translationGroup ?? data.id;

export interface SiteFrame {
  menu: MenuLink[];
  more: MenuLink[];
  contact: ContactDetails | undefined;
}

const frames = new WeakMap<object, Promise<SiteFrame>>();

/** Menus and contact details. Read once for each page. */
export function loadFrame(locals: object, locale: Locale): Promise<SiteFrame> {
  let frame = frames.get(locals);
  if (!frame) {
    // The page is already on its way when the menu is read, so an error here
    // would cut it off. The usual menu is shown instead.
    frame = readFrame(locale).catch((error: unknown) => {
      console.error("Could not read the menus", error);
      return {
        menu: usualLinks(locale, "services", "about"),
        more: usualLinks(locale, "industries"),
        contact: undefined,
      };
    });
    frames.set(locals, frame);
  }
  return frame;
}

const usualLinks = (locale: Locale, ...pages: (keyof Words)[]) =>
  pages.map((page) => ({
    label: WORDS[locale][page],
    url: localePath(locale, page),
  }));

async function readFrame(locale: Locale): Promise<SiteFrame> {
  const visible = (table: string, only = "") => `EXISTS (SELECT 1 FROM ${table}
    WHERE locale = ?1 AND status = 'published' AND deleted_at IS NULL
      AND (?2 OR NOT coalesce(is_placeholder, 0)) ${only})`;
  const [primary, footer, contact, has] = await Promise.all([
    getMenu("primary", { locale }),
    getMenu("footer", { locale }),
    getPluginSetting<ContactDetails>(PLUGIN_ID, CONTACT_SETTING),
    database()
      .prepare(
        `SELECT ${visible("ec_products")} AS products,
           ${visible("ec_projects")} AS projects,
           ${visible("ec_articles")} AS insights,
           ${visible("ec_pages", "AND slug = 'privacy'")} AS privacy,
           ${visible("ec_pages", "AND slug = 'about'")} AS about`,
      )
      .bind(locale, siteMode() === "live" ? 0 : 1)
      .first<Record<HiddenPage, number>>(),
  ]);
  const shown = {
    products: Boolean(has?.products),
    projects: Boolean(has?.projects),
    insights: Boolean(has?.insights),
    privacy: Boolean(has?.privacy),
    about: Boolean(has?.about),
  };
  // A menu without a translation would show English words.
  const links = (menu: typeof primary) =>
    menu?.locale === locale
      ? menu.items.map(({ label, url }) => ({ label, url }))
      : [];
  return {
    menu: chooseMenu(
      links(primary),
      usualLinks(
        locale,
        "services",
        "products",
        "projects",
        "insights",
        "about",
      ),
      shown,
    ),
    more: chooseMenu(
      links(footer),
      usualLinks(locale, "industries", "privacy"),
      shown,
    ),
    contact,
  };
}
