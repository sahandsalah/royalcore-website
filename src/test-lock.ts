export interface LockEnv {
  SITE_MODE?: string;
  /** Secret. Opens a locked website for one person. */
  TEST_ACCESS_KEY?: string;
  /** "yes" opens the live website to everyone. Set only at the launch. */
  WEBSITE_OPEN?: string;
}

/** The live website stays locked until its administrator exists. */
export const isOpen = (env: LockEnv) =>
  env.SITE_MODE === "live" && env.WEBSITE_OPEN === "yes";

const COOKIE = "rc_test";
const HEADER = "x-test-access-key";
const LOCAL = new Set(["localhost", "127.0.0.1"]);

async function sha256(text: string): Promise<Uint8Array> {
  const bytes = new TextEncoder().encode(text);
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

/** Compares hashes in constant time, so timing reveals nothing about the key. */
async function same(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let difference = 0;
  x.forEach((byte, i) => (difference |= byte ^ y[i]!));
  return difference === 0;
}

function readCookie(request: Request): string {
  const match = (request.headers.get("Cookie") ?? "").match(
    new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]*)`),
  );
  return match?.[1] ?? "";
}

/**
 * Keeps the test website private, and the live website until its launch. Returns a response when the visitor must be
 * stopped, or null when the request may continue. Without a configured key the
 * test website stays closed.
 */
export async function checkTestLock(
  request: Request,
  env: LockEnv,
): Promise<Response | null> {
  if (isOpen(env)) return null;

  const url = new URL(request.url);
  if (LOCAL.has(url.hostname)) return null;

  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
  const key = env.TEST_ACCESS_KEY;
  if (!key) {
    return new Response("This website is not set up.", {
      status: 503,
      headers,
    });
  }

  const given = url.searchParams.get("key");
  if (given && (await same(given, key))) {
    url.searchParams.delete("key");
    return new Response(null, {
      status: 303,
      headers: {
        ...headers,
        Location: url.pathname + url.search,
        "Referrer-Policy": "no-referrer",
        "Set-Cookie": `${COOKIE}=${key}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }

  const presented = request.headers.get(HEADER) ?? readCookie(request);
  if (presented && (await same(presented, key))) return null;
  return new Response("This is a private website.", {
    status: 403,
    headers,
  });
}
