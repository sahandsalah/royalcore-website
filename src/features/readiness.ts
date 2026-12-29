import { LOCALES, type Locale } from "../i18n/config";

/** Every content type, in the order of the website. */
export const COLLECTIONS = {
  pages: "Pages",
  services: "Services",
  products: "Products",
  projects: "Projects",
  industries: "Industries",
  articles: "Articles",
  faqs: "Questions",
  page_sections: "Page sections",
} as const;
export type Collection = keyof typeof COLLECTIONS;

/** "changed" means published, with newer changes that visitors cannot see. */
export type LanguageState = "published" | "changed" | "draft" | "missing";

export interface ContentItem {
  collection: string;
  title: string;
  placeholder: boolean;
  languages: Record<Locale, { id: string | null; state: LanguageState }>;
}

export interface ContentRow {
  collection: string;
  id: string;
  title: string | null;
  locale: string;
  status: string;
  translation_group: string | null;
  live_placeholder: number | null;
  /** Empty when the draft has no value of its own. */
  draft_placeholder: number | null;
  draft: number;
}

/** The live website never shows examples. The test website does. */
export function isHidden(
  data: { is_placeholder?: unknown },
  siteMode: string | undefined,
): boolean {
  return siteMode === "live" && Boolean(data.is_placeholder);
}

export async function readContent(db: D1Database): Promise<ContentRow[]> {
  // One question per type: D1 does not accept seven joined with UNION.
  const answers = await db.batch<ContentRow>(
    Object.keys(COLLECTIONS).map((name) =>
      db.prepare(`SELECT '${name}' AS collection, c.id,
          coalesce(json_extract(r.data, '$.title'), c.title) AS title,
          c.locale, c.status, c.translation_group,
          c.is_placeholder AS live_placeholder,
          json_extract(r.data, '$.is_placeholder') AS draft_placeholder,
          c.draft_revision_id IS NOT NULL
            AND c.draft_revision_id IS NOT c.live_revision_id AS draft
        FROM ec_${name} c LEFT JOIN revisions r ON r.id = c.draft_revision_id
        WHERE c.deleted_at IS NULL
        ORDER BY c.created_at`),
    ),
  );
  return answers.flatMap((answer) => answer.results);
}

/** Joins the language versions of each item. */
export function summarize(rows: ContentRow[]): ContentItem[] {
  const items = new Map<string, ContentItem>();
  for (const row of rows) {
    const key = `${row.collection}/${row.translation_group ?? row.id}`;
    const item: ContentItem = items.get(key) ?? {
      collection: row.collection,
      title: "",
      placeholder: false,
      languages: {
        en: { id: null, state: "missing" },
        ar: { id: null, state: "missing" },
        ckb: { id: null, state: "missing" },
      },
    };
    items.set(key, item);
    if (!(LOCALES as readonly string[]).includes(row.locale)) continue;
    const locale = row.locale as Locale;
    if (locale === "en" || !item.title) item.title = row.title ?? "";
    item.placeholder ||= Boolean(row.live_placeholder || row.draft_placeholder);
    const state =
      row.status !== "published"
        ? "draft"
        : row.draft
          ? "changed"
          : "published";
    item.languages[locale] = { id: row.id, state };
  }
  return [...items.values()];
}
