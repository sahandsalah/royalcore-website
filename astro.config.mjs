import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import { fileURLToPath } from "node:url";
import { d1 } from "@emdash-cms/cloudflare";
import { defineConfig } from "astro/config";
import emdash from "emdash/astro";

// The browser tests use their own empty database.
const testState = process.env.RC_STATE_DIR;

export default defineConfig({
  output: "server",
  adapter: cloudflare(testState ? { persistState: { path: testState } } : {}),
  // English stays without a prefix inside Astro, because a prefix breaks the
  // admin area. src/middleware.ts gives visitors the /en/ addresses.
  // No "fallback" here: Astro would show the English page on Arabic and
  // Kurdish addresses.
  i18n: {
    defaultLocale: "en",
    locales: ["en", "ar", "ckb"],
  },
  integrations: [
    react(), // Only the admin area uses React.
    emdash({
      database: d1({ binding: "DB", session: "auto", coalesce: true }),
      storage: {
        entrypoint: fileURLToPath(
          new URL("./src/storage/kv.ts", import.meta.url),
        ),
        config: {},
      },
      maxUploadSize: 25 * 1024 * 1024, // The most Workers KV accepts.
    }),
  ],
  // Scripts stay in files, so the security policy can refuse inline scripts.
  vite: { build: { assetsInlineLimit: 0 } },
  devToolbar: { enabled: false },
});
