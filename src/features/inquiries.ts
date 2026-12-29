export const INQUIRY_STATUSES = ["new", "in_progress", "closed"] as const;
export const INQUIRY_KINDS = [
  "general",
  "demo",
  "quotation",
  "product",
  "notify",
] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];
export type InquiryKind = (typeof INQUIRY_KINDS)[number];

export interface Inquiry {
  id: string;
  kind: InquiryKind;
  status: InquiryStatus;
  name: string;
  phone: string | null;
  email: string | null;
  company: string | null;
  subject: string;
  message: string;
  product_group: string | null;
  locale: string;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface InquiryFilter {
  status?: InquiryStatus | undefined;
  kind?: InquiryKind | undefined;
  search?: string | undefined;
  page?: number;
  size?: number;
}

const SEARCHED = ["name", "phone", "email", "company", "subject", "message"];

export async function listInquiries(
  db: D1Database,
  { status, kind, search, page = 1, size = 20 }: InquiryFilter,
): Promise<{ items: Inquiry[]; more: boolean }> {
  const where: string[] = [];
  const values: (string | number)[] = [];
  if (status) {
    where.push("status = ?");
    values.push(status);
  }
  if (kind) {
    where.push("kind = ?");
    values.push(kind);
  }
  const words = search?.trim();
  if (words) {
    const pattern = `%${words.replace(/[\\%_]/g, "\\$&")}%`;
    where.push(
      `(${SEARCHED.map((name) => `${name} LIKE ? ESCAPE '\\'`).join(" OR ")})`,
    );
    values.push(...SEARCHED.map(() => pattern));
  }
  const { results } = await db
    .prepare(
      `SELECT id, kind, status, name, phone, email, company, subject, message,
         product_group, locale, admin_note, created_at, updated_at
       FROM rc_inquiries ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
       ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    )
    .bind(...values, size + 1, (page - 1) * size)
    .all<Inquiry>();
  return { items: results.slice(0, size), more: results.length > size };
}

/** Changes the state or the private note. The visitor's words never change. */
export async function changeInquiry(
  db: D1Database,
  id: string,
  change: {
    status?: InquiryStatus | undefined;
    admin_note?: string | undefined;
  },
): Promise<boolean> {
  const note = change.admin_note?.trim();
  const { meta } = await db
    .prepare(
      `UPDATE rc_inquiries SET status = coalesce(?, status),
         admin_note = CASE WHEN ? THEN ? ELSE admin_note END,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ?`,
    )
    .bind(change.status ?? null, note === undefined ? 0 : 1, note || null, id)
    .run();
  return meta.changes > 0;
}

export async function deleteInquiry(
  db: D1Database,
  id: string,
): Promise<boolean> {
  const { meta } = await db
    .prepare("DELETE FROM rc_inquiries WHERE id = ?")
    .bind(id)
    .run();
  return meta.changes > 0;
}

/** New inquiries, and closed ones that were not touched for 12 months. */
export async function countInquiries(
  db: D1Database,
  now = new Date(),
): Promise<{ fresh: number; old: number }> {
  const yearAgo = new Date(now);
  yearAgo.setUTCFullYear(yearAgo.getUTCFullYear() - 1);
  const row = await db
    .prepare(
      `SELECT count(*) FILTER (WHERE status = 'new') AS fresh,
         count(*) FILTER (WHERE status = 'closed' AND updated_at < ?) AS old
       FROM rc_inquiries`,
    )
    .bind(yearAgo.toISOString())
    .first<{ fresh: number; old: number }>();
  return { fresh: row?.fresh ?? 0, old: row?.old ?? 0 };
}

/** Saves an inquiry. Answers false when the same form was saved before. */
export async function createInquiry(
  db: D1Database,
  inquiry: {
    about: InquiryKind;
    name: string;
    phone: string | null;
    email: string | null;
    company: string | null;
    subject: string;
    message: string;
    product: string | null;
    locale: string;
    key: string;
  },
): Promise<boolean> {
  const { meta } = await db
    .prepare(
      `INSERT INTO rc_inquiries (id, kind, name, phone, email, company,
         subject, message, product_group, locale, submit_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (submit_key) DO NOTHING`,
    )
    .bind(
      crypto.randomUUID(),
      inquiry.about,
      inquiry.name,
      inquiry.phone,
      inquiry.email,
      inquiry.company,
      inquiry.subject,
      inquiry.message,
      inquiry.product,
      inquiry.locale,
      inquiry.key,
    )
    .run();
  return meta.changes > 0;
}
