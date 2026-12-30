declare const __BUILD__: string;

/**
 * Keeps ready copies of public pages in Workers KV. Preparing a page takes
 * more computing time than the free plan promises, sending a copy almost none.
 * Every change in the admin area starts a new version, so visitors see it
 * at once. The version is in the database, because Workers KV can take a
 * minute to show a change everywhere.
 */
const DAY = 24 * 60 * 60;
const API = "/_emdash/api/";

/** Admin requests that change nothing visitors can see. */
const NOT_VISIBLE = [
  /^auth\//,
  /^admin\/users/,
  /^content\/[^/]+\/[^/]+\/(lock|preview-url|threads)/,
  /^plugins\/royalcore\/(?!contact\/save)/,
];

/** True when a stored copy may answer this request. */
export function mayUseCopy(request: Request): boolean {
  const { pathname, search } = new URL(request.url);
  return (
    request.method === "GET" &&
    search === "" &&
    /^\/(en|ar|ckb)(\/|$)/.test(pathname) &&
    // Each contact form carries its own number, which stops double messages.
    !/^\/[a-z]+\/contact(\/|$)/.test(pathname) &&
    // Signed-in people see drafts and the editing toolbar.
    !/astro-session=|emdash/.test(request.headers.get("Cookie") ?? "")
  );
}

/** True when a finished admin request may change a public page. */
export function changesPages(method: string, pathname: string): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(method)) return false;
  if (!pathname.startsWith(API)) return false;
  const path = pathname.slice(API.length);
  return !NOT_VISIBLE.some((pattern) => pattern.test(path));
}

export async function startNewVersion(db: D1Database): Promise<void> {
  await db
    .prepare("UPDATE rc_page_version SET value = ?")
    .bind(crypto.randomUUID())
    .run();
}

export async function copyKey(db: D1Database, request: Request) {
  const { host, pathname } = new URL(request.url);
  const row = await db
    .prepare("SELECT value FROM rc_page_version")
    .first<{ value: string }>();
  if (!row) throw new Error("rc_page_version is empty");
  return `${__BUILD__}:${row.value}:${host}${pathname}`;
}

export async function readCopy(kv: KVNamespace, key: string) {
  const text = await kv.get(key);
  if (text === null) return null;
  const end = text.indexOf("\n");
  return new Response(text.slice(end + 1), {
    headers: [...JSON.parse(text.slice(0, end)), ["X-Page-Copy", "yes"]],
  });
}

/** Keeps a finished page. Errors and personal answers are not kept. */
export async function saveCopy(
  kv: KVNamespace,
  key: string,
  response: Response,
): Promise<void> {
  const { headers, status } = response;
  if (status !== 200 || headers.has("Set-Cookie")) return;
  if (!headers.get("Content-Type")?.startsWith("text/html")) return;
  const kept = [...headers].filter(
    ([name]) => !["server-timing", "content-length"].includes(name),
  );
  const text = `${JSON.stringify(kept)}\n${await response.text()}`;
  await kv.put(key, text, { expirationTtl: DAY });
}
