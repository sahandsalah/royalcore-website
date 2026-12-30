# ROYALCORE Website: Technical Architecture

Phase 5 document. Version 1, 29 December 2026. **Approved 29 December 2026.**

No website code has been written. Prices and limits were read on 29 December 2026 and are listed with their sources in section 14.

## 1. The recommendation in short

| Part | Choice |
|---|---|
| Website (frontend and backend) | **Astro 7**, written in TypeScript |
| Admin area (CMS) | **EmDash 1.8**, with small ROYALCORE additions |
| Database | **Cloudflare D1** (SQLite) |
| Pictures and files | **Cloudflare Workers KV** (changed in Phase 6, because R2 asks for a payment card) |
| Hosting | **Cloudflare Workers** |
| Login | **Passkeys**: fingerprint, face or device PIN. No password |
| Spam protection | **Cloudflare Turnstile** |
| Code and automatic checks | **GitHub** and GitHub Actions |

Expected cost: **0 US dollars a month to start**, or **5 US dollars a month** if the free plan proves too small. A web address (domain) is separate.

Two points need care:

1. **EmDash is young.** Its first version appeared in April 2026. Section 3 says why it is still recommended, and section 12 says what protects the project.
2. **The free plan works, but with little room.** Section 15 has the results of the test on the real Cloudflare account.

## 2. What the choice must satisfy

- Three languages, each published separately, with right-to-left pages (F18 to F23)
- An admin area for one person, usable from a phone (F24 to F33)
- Free services first (N11)
- Fast pages (N1), secure login and forms (N6), daily backups (N8)
- Room for customer accounts and subscriptions later, without paying for them now

## 3. Architecture decision record

**Status:** proposed. **Decision:** option A.

| Option | Good | Not good | Monthly cost |
|---|---|---|---|
| **A. Astro + EmDash on Cloudflare** | Most of the admin area exists. Each language is published separately. Admin area works on a phone and in Arabic. Company use is not excluded on the free plan | Young product. Strict free-plan limits | $0, or $5 |
| B. Next.js + Payload CMS | More mature: version 3 since November 2024. Strong admin area, status per language | Heavier. Vercel's free plan forbids commercial use, so hosting is paid. On Cloudflare's free plan the processing limit is a bigger risk | about $5 to $20 |
| C. WordPress | The most widely used and easiest to find help for | Needs paid hosting. The WPML language plugin costs €99 for the first year. Many plugins to keep updated, a common way for sites to be attacked | hosting + about €8 |
| D. Laravel + Filament | Very mature. Good for the future customer area | Needs a paid server and someone to maintain it. Language and publishing work is built by hand | from about €5.50 for a server |
| E. Astro + an admin area built from zero | Full control, few outside parts | 17 modules, the login and the security all written and maintained by us. The most work and the most risk | $0, or $5 |

**Why A.** It is the only option that is both free to start and mostly ready. Option B is the second choice, and the better one if maturity matters more to you than cost.

The costs of B to D are estimates from public prices, not offers.

### What was tried before recommending it

A throwaway copy of EmDash was run on a test computer. It is not part of this repository.

| Check | Result |
|---|---|
| Website and admin area start and work | Passed |
| Create the owner account and sign in with a passkey, phone-sized screen | Passed, with a simulated passkey |
| Admin area in Arabic, right to left | Works. A few words stay in English |
| Admin area in Sorani Kurdish | **Not available.** Use it in English or Arabic. Website content in Kurdish works |
| Kurdish draft stays hidden from visitors | Passed |
| Missing Arabic translation falls back to English and says so to the page | Passed |
| Approved addresses `/en/...`, `/ar/...`, `/ckb/...` | Passed, with a small rule of our own for `/en/` |
| Build for Cloudflare | Passed |
| Processing time for the sample homepage, not cached | About 7 ms on the test computer. The free limit is 10 ms, so this is close |
| Known security reports in the parts it uses | 14 (6 high, 8 moderate), mainly in tools that read HTML and pictures. To be reviewed and reduced in Phase 6 |

Not tested: a real Cloudflare account, saving and uploading under the free limit, real phones.

## 4. Assessment of the recommended architecture

1. **Why it suits ROYALCORE.** One application holds the website and the admin area. Languages, drafts, previews, menus, media and roles already exist.
2. **Advantages.** Free to start, fast pages, no server to look after, open source (MIT license).
3. **Disadvantages.** Young CMS with frequent updates. The inquiry list, price approval, missing-translation list and full activity record must be added. No Kurdish admin screens.
4. **Maintenance.** Monthly updates, urgent security updates when published, a yearly restore test. Each update is checked on the test website first.
5. **Hosting.** One Cloudflare account. No server.
6. **Growth.** The paid plan includes 10 million requests a month. EmDash also runs on an ordinary server with SQLite or PostgreSQL, so the website can leave Cloudflare.
7. **Costs.** Section 11.

## 5. Application structure

One application, one repository. No separate services.

```
Visitor or owner
      |
Cloudflare Workers: website pages, contact form, admin area
      |                      |
D1: texts, prices,       KV: pictures,
inquiries, users         database backups
```

Planned folders (created in Phase 6):

```
src/pages/        website pages
src/components/   buttons, cards, menu, footer
src/layouts/      page frames, left to right and right to left
src/styles/       colors, fonts and sizes from DESIGN_SYSTEM.md
src/i18n/         fixed words in three languages
src/features/     inquiries, price approval, placeholders, activity
migrations/       changes to ROYALCORE's own tables
tests/            automatic checks
```

Pages are prepared on the server and kept as ready copies in Workers KV (`src/page-copies.ts`). Every change in the admin area starts new copies. Fonts are stored with the website, not loaded from Google.

## 6. Admin area (CMS)

| Module in the brief | How it is provided |
|---|---|
| Dashboard | EmDash, plus new inquiries, placeholders and missing translations |
| Homepage, services, products, projects, case studies, industries, articles, FAQs | EmDash content types, set up for ROYALCORE |
| Product price plans | Rows inside a product, shown only after "price approved" is switched on |
| Media library | EmDash, with automatic smaller sizes |
| Navigation and footer, website settings, languages, SEO | EmDash |
| Users and permissions | EmDash |
| Contact inquiries | Added by us: new, in progress, closed, search, delete |
| Activity record | Added by us: login, publishing, prices, settings, users, deletions |

Screens the owner does not need are hidden where EmDash allows it.

## 7. Languages

- Addresses: `/en/`, `/ar/`, `/ckb/`, with the same English word at the end in all three.
- Each language version has its own draft, checked and published state.
- Values that are not words, such as prices and status, are shared by all three.
- When a translation is missing, visitors see a short notice and a link to the English page. Languages are not mixed.
- The visitor's language is remembered on their device and changes only when they change it.
- Search engines get a title, description and language links for each version.
- Nothing is translated and published automatically.

## 8. Login and permissions

- **Passkeys replace the password** and the "forgotten password" page in F24. There is no password to forget or steal.
- **If the phone is lost:** a second passkey on another device, or a sign-in link by email. Both are set up before launch.
- **When the web address changes,** a new passkey must be added. This is planned as part of launch.
- **Administrator:** everything. **Editor:** content only. Other EmDash roles are not used.
- Every permission is checked on the server, not only hidden on the screen.
- Future customers will be kept fully separate from administrators.

## 9. Security plan

| Risk | Protection | Checked in |
|---|---|---|
| Someone enters the admin area | Passkeys, secure session cookies, limited attempts, public sign-up off | Phase 6 |
| Someone does more than allowed | Permission checks on the server, with tests for each role | Phases 6, 7 |
| Harmful input | Server-side checks, safe database queries, escaped output, content security policy | Phases 6 to 9 |
| Forged requests (CSRF) | Same-site cookies and origin checks | Phase 6 |
| Harmful uploads | Only known picture types and PDF, size limit, no SVG uploads | Phase 7 |
| Spam | A hidden trap field and a limit per visitor work. Turnstile is prepared and is switched on with the domain | Phases 8 and 10 |
| Leaked keys | Stored in Cloudflare and GitHub secrets, never in the code. Only an example file without values is in the repository | Phase 6 |
| Errors that reveal details | Visitors see a simple message. Details go to the private log | Phase 8 |
| Weak outside parts | Exact versions, automatic alerts, regular updates | Phase 6 onward |
| Personal data | Collect little, delete on request, no inquiry text in logs | Phases 7, 8 |

**Logging and monitoring:** Cloudflare logs for errors, and a regular automatic check that the website answers. **Before launch:** a separate security test in Phase 9. No claim of full security is made without it.

## 10. Hosting, deployment and backups

| Hosting | Fits | Reason |
|---|---|---|
| **Cloudflare** | Yes | Free start, database and files included, secure connection (SSL) included, account already exists |
| Vercel | Not free | The free plan is for personal, non-commercial use only |
| Supabase (database) | Partly | Free projects pause after a week without use, and free backups are not included |
| Rented server, for example Hetzner | Later, if needed | Paid, and someone must maintain it |

**How a change goes online**

1. The change is made on a separate branch in GitHub.
2. Automatic checks run: code, tests, languages, accessibility and build.
3. It goes to a **test website** with its own database.
4. After your approval it goes to the **live website**.
5. If something is wrong, the previous version is put back.

Editing text or prices in the admin area needs none of these steps.

**Backups**

- D1 can return to any minute of the last 7 days on the free plan, or 30 days on the paid plan.
- A daily copy of the database is encrypted and kept for 30 days in a private Workers KV store. GitHub runs the copy, but nothing is stored there, because it contains inquiries.
- New pictures are copied every night.
- One full restore is tested before launch (N8), then once a year.

**Email alerts.** An inquiry is always saved first, so a failed email loses nothing. Cloudflare can email the owner's confirmed address for free once a domain is connected. Before that, inquiries are read in the admin area.

## 11. Costs

| Item | Start | If the website grows |
|---|---|---|
| Cloudflare Workers | $0: 100,000 requests a day, 10 ms processing each | $5 a month: 10 million requests included |
| Database D1 | $0: 500 MB per database | Included in the $5 plan, then by use |
| Pictures KV | $0: 1 GB, 25 MB per file | Included in the $5 plan, then by use. R2 is the choice for many pictures |
| Picture resizing | $0: 5,000 versions a month | $0.50 per 1,000 more |
| Turnstile, email to the owner | $0 | $0 |
| Astro, EmDash | $0 | $0 |
| Domain | Not needed for testing | Yearly price, shown before purchase |

**R2 asked for a payment card** on 29 December 2026. The owner chose Workers KV instead, which needs no card.

## 12. Main risks

| Risk | Plan |
|---|---|
| The free plan is too small | Measured in Phase 6, measured again in Phases 8 and 9. Then choose: reduce the work per page, or pay $5 a month |
| Pictures outgrow KV | Move them to R2. One setting changes and the files are copied once |
| EmDash changes or stops | Fixed versions, updates tested first, content exportable, and it runs outside Cloudflare |
| EmDash cannot do something important | Phase 6 stops and option B is presented again before the admin area is built |

## 13. Later: customer accounts and subscriptions

Not built now, and nothing is paid for it now.

- It becomes a separate application, for example at `app.` before the domain, sharing the design and the product list.
- Customers get their own login and their own database. PostgreSQL is the likely choice, because invoices and payments need strict records.
- The website sends visitors there. If it fails, the website keeps working.
- Products already have a permanent ID and price plans, so subscriptions can refer to them.
- A payment provider that works in Iraq must be chosen then. Card details are never stored by ROYALCORE.

The planned records are in `DATABASE.md`, section 6.

## 14. Sources

Read on 29 December 2026.

- Cloudflare: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [R2 pricing](https://developers.cloudflare.com/r2/pricing/), [R2 start](https://developers.cloudflare.com/r2/get-started/), [Images pricing](https://developers.cloudflare.com/images/pricing/), [Turnstile plans](https://developers.cloudflare.com/turnstile/plans/), [Email pricing](https://developers.cloudflare.com/email-service/platform/pricing/)
- EmDash: [project](https://github.com/emdash-cms/emdash), [version 1.0](https://blog.cloudflare.com/emdash-cms-plugin-registry/)
- Payload: [localization](https://payloadcms.com/docs/configuration/localization)
- Vercel: [fair use](https://vercel.com/docs/limits/fair-use-guidelines), [pricing](https://vercel.com/pricing)
- WPML: [purchase](https://wpml.org/purchase/)
- Hetzner: [price change](https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/), [2026 review with prices](https://www.bitdoze.com/hetzner-cloud-cost-optimized-plans/)
- Supabase free plan: [comparison written by its competitor Neon](https://neon.com/guides/neon-vs-supabase-free-plan)
- R2 payment card: [third-party guide](https://tech-insider.org/how-to-set-up-cloudflare-r2-2026/)

## 15. Free plan test, 29 December 2026

The foundation ran as a locked test website on the owner's Cloudflare account. The free limit is 10 ms of processing per visit.

| Measured | Result |
|---|---|
| 415 page visits in 45 seconds | All answered. None was stopped by a limit |
| Simple page, steady visits | 2 to 3 ms (median) |
| Page with content from the admin area, steady visits | 8 to 9 ms (median). About 1 in 6 took more than 10 ms and still worked |
| Saving in the admin area (Phase 7) | 20 to 70 ms. Every request worked |
| Publishing in the admin area (Phase 7) | 65 to 150 ms. Every request worked |
| Finished pages (Phase 8), about 200 visits | 11 to 42 ms (median of each page), homepage and product page 31 to 33 ms. None was stopped |
| Finished pages (Phase 9), 517 requests, 20 visitors at the same time | 12 to 44 ms (median of each page), homepage 20 to 25 ms. None was stopped |
| Ready copies of pages (Phase 10), 200 visits, 20 at the same time | 1 ms (median), at most 5 ms. The first visit after a change: up to 135 ms |
| Contact form (Phase 8) | 7 to 15 ms. The limit stops the 7th message in a row |
| First visit after a quiet time | Up to 163 ms of processing, and 1 to 5 seconds of waiting |
| Admin actions | Often 10 to 40 ms, publishing up to 169 ms. All worked |
| Sign-in, roles, languages, publishing, pictures | The same browser tests passed on Cloudflare |

**Conclusion:** the free plan is enough to build and test. It is not certain that it is enough for the finished website: Cloudflare may stop visits that are often over 10 ms, and the real pages will do more work. Since Phase 10, visitors get ready copies of pages, which stay far below the limit. The first visit after a change, the contact page and the admin area are still over it. The $5 plan removes this limit.
