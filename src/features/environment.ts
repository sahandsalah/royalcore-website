import { env } from "cloudflare:workers";

const bindings = env as unknown as {
  DB: D1Database;
  SITE_MODE?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
};

export const database = () => bindings.DB;
/** "live" on the real website, "test" everywhere else. */
export const siteMode = () => bindings.SITE_MODE;

/** Public key of the person check. Empty until both keys are set. */
export const personCheckKey = () =>
  (bindings.TURNSTILE_SECRET_KEY && bindings.TURNSTILE_SITE_KEY) || undefined;
