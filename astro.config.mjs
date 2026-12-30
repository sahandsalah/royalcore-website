import cloudflare from "@astrojs/cloudflare";
import react from "@astrojs/react";
import { fileURLToPath } from "node:url";
import { d1 } from "@emdash-cms/cloudflare";
import { defineConfig } from "astro/config";
import emdash from "emdash/astro";

const file = (path) => fileURLToPath(new URL(path, import.meta.url));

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
        entrypoint: file("./src/storage/kv.ts"),
        config: {},
      },
      maxUploadSize: 25 * 1024 * 1024, // The most Workers KV accepts.
      mcp: false, // No outside programs in the admin area.
      // Our own screens: inquiries, contact details, what is not ready,
      // activity and price plans.
      plugins: [
        {
          id: "royalcore",
          version: "1.0.0",
          format: "native",
          entrypoint: file("./src/features/admin/plugin.ts"),
          adminEntry: file("./src/features/admin/screens.tsx"),
          options: {},
        },
      ],
      admin: {
        siteName: "ROYALCORE",
        logo: "/royalcore-wordmark-color.svg",
        favicon: "/royalcore-mark-color.svg",
        locales: ["en", "ar"],
        hiddenNavItems: [
          "calendar",
          "comments",
          "import",
          "redirects",
          "sections",
          "widgets",
        ],
      },
    }),
  ],
  // Scripts stay in files, so the security policy can refuse inline scripts.
  vite: {
    build: { assetsInlineLimit: 0 },
    // Copies of pages from an older build name style files that are gone.
    define: { __BUILD__: JSON.stringify(Date.now().toString(36)) },
  },
  devToolbar: { enabled: false },
});
