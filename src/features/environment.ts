import { env } from "cloudflare:workers";

const bindings = env as unknown as { DB: D1Database; SITE_MODE?: string };

export const database = () => bindings.DB;
/** "live" on the real website, "test" everywhere else. */
export const siteMode = () => bindings.SITE_MODE;
