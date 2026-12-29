# Development guide

## Standards

- TypeScript in strict mode. Prettier decides the formatting.
- Prefer the platform and EmDash's own functions before adding a package. Package versions are exact.
- Colors, sizes and fonts come from `src/styles/tokens.css`. Do not write them directly in a component.
- Use logical CSS (`margin-inline`, `inset-inline-start`), so right-to-left pages need no separate styles.
- Browser scripts go in files, not in the page. The security policy blocks inline scripts.
- Never invent clients, numbers, prices or reviews. Mark sample content with `is_placeholder`.
- Every change to behavior comes with a test. Commit messages say what changed and why.

## Languages

- Visitors see `/en/…`, `/ar/…` and `/ckb/…`. `src/i18n/routing.ts` decides every redirect.
- Inside Astro, English has no prefix. A prefix breaks the admin area. Keep it this way.
- Do not add an Astro `fallback`. It shows English text on Arabic and Kurdish addresses.
- Fixed words (menus, buttons) are in `src/i18n/ui.ts`, always in all three languages.
- A page that is not published in a language offers a link to the English page.

## Content types and database

- `seed/seed.json` defines the content types. EmDash reads it only once, when the database is empty. After that, change a type in the admin area and copy the change to this file.
- `seed/content.json` holds the starter texts and `seed/pictures/` their pictures. `pnpm content:local` loads both files into the database of this computer and skips what already exists.
- `page_sections` holds parts that several pages share: why ROYALCORE, how we work, mission, vision, values.
- `migrations/` holds ROYALCORE's own tables (`rc_…`). Never edit a file that has already run. Add the next number.
- EmDash updates its own tables by itself.
- `migrations/local.wrangler.json` only connects the migration tool to the database on this computer.

## Public pages

- Pages are in `src/pages/[...locale]/`. `pageLocale` gives the language. `src/content/load.ts` reads content and hides examples on the live website.
- `loadItem` answers "found", "missing" (show `/404`) or "untranslated" (show `/untranslated`, with a link to English).
- Projects, Insights, About and Privacy leave the menus until they have something to show (`src/features/menu.ts`).
- The contact form works without scripts. `src/features/contact-form.ts` checks the fields, `contact-request.ts` stops spam and saves.
- `CONTACT_LIMIT` allows 5 messages a minute for each address. Turnstile is on only when `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are both set. The security policy then allows its address.
- `src/pages/500.astro` must never read the database.

## Browser tests

`pnpm test:e2e` runs two groups at the same time: `empty` (admin area, starts without content) and `website` (starter content). Run one with `pnpm test:e2e website`, and a part of it with `pnpm test:e2e website sitemap`.

## Admin area

- EmDash provides the admin area. `src/features/admin/` adds our screens (`screens.tsx`), the price field (`PriceField.tsx`) and the server side (`plugin.ts`) as an EmDash plugin.
- Every route in `plugin.ts` names its permission. `settings:manage` means administrators, `content:edit_any` means editors too. A new route needs a test for the administrator, the editor and a stranger.
- EmDash tells plugins about content changes only. Sign-in, users, menus, settings and deleted files are recorded in `src/features/admin/requests.ts`, called by the middleware.
- Never write the words of an inquiry in the activity record or in a log.
- When `SITE_MODE` is `live`, placeholders cannot be published and are not shown. New page types must use `isHidden` from `src/features/readiness.ts`.
- `src/storage/kv.ts` refuses files whose content does not match their type.

## Test website and live website

| | Test | Live |
|---|---|---|
| Build | `pnpm build:test` | `pnpm build` |
| Name on Cloudflare | `royalcore-website-test` | `royalcore-website` |
| Who can open it | Only someone with the key | Everyone |
| Search engines | Blocked | Allowed |

Each has its own database and pictures. Other projects in the same Cloudflare account are not touched.

The test lock (`src/test-lock.ts`) stays closed when no key is set. This also protects the setup page, where the first visitor becomes the administrator.

**The live website must not be deployed before its administrator exists.** The setup page of an empty live website is open to everyone. The safe order is part of Phase 10.

## Deploying

Nothing deploys automatically. Deployment needs the owner's permission each time.

1. All checks pass.
2. Set the secrets on Cloudflare: `TEST_ACCESS_KEY` (test only) and `EMDASH_ENCRYPTION_KEY`.
3. Build, then `pnpm exec cf deploy --prebuilt --mode test`.
4. Apply the migrations: `pnpm exec cf d1 migrations apply <database ID>`.

Step 3 does not work from the Claude cloud session: its proxy replaces the short-lived key that Cloudflare gives for uploading design files. The test of 29 December 2026 therefore kept those files in a temporary KV store (`royalcore-website-test-static-temporary`). Choose a permanent method, for example GitHub Actions, before launch.

## Pictures

`src/storage/kv.ts` keeps uploaded files in Workers KV: 25 MiB per file, 1 GB and 1,000 changes a day on the free plan. To move to R2, use `r2({ binding: "MEDIA" })` in `astro.config.mjs`, change the binding in `cloudflare.config.ts` and copy the files.

## Package security

`pnpm audit` must report nothing. The `overrides` in `package.json` replace old versions of `css-select`, `css-what`, `domutils` and `parse5` that other packages still ask for. Remove an override when its parent package updates.
