# ROYALCORE Website: Database Design

Phase 5 document. Version 1, 29 December 2026. **Approved 29 December 2026.** Nothing has been created yet.

Database: Cloudflare D1 (SQLite). See `TECHNICAL_ARCHITECTURE.md`.

## 1. Two groups of tables

| Group | Managed by | Contains |
|---|---|---|
| Content and system tables | EmDash | Content, versions, menus, media, users, roles, sessions, settings |
| ROYALCORE tables, starting with `rc_` | Our migrations | Inquiries and the activity record |

EmDash's own tables are never changed by hand.

## 2. Rules for all content

- Each language version is one row, with its own `slug`, `locale` (`en`, `ar`, `ckb`) and `status`.
- `translation_group` joins the three versions of the same item.
- **Translated** fields differ per language. **Shared** fields are kept the same in all three.
- Every type also has a shared `is_placeholder` (yes or no). The live website refuses to show placeholder items.
- Search title, description and picture are stored per language.
- The database gives each item a permanent ID and records when it was created, changed and published.

## 3. Content types

| Type | Translated fields | Shared fields |
|---|---|---|
| `pages` (one for each fixed page) | title, introduction, content blocks | none |
| `services` | title, summary, description, benefits, what can be built, work steps | icon, picture, order, featured |
| `products` | name, summary, description, features, benefits, who it is for, supported devices, gallery | product status, demo link, order, featured, linked services and industries |
| `projects` | title, summary, description, case study (challenge, solution, result, steps), technologies | project status, client name, client permission, gallery, year, linked services and industries |
| `industries` | title, description, example needs | icon, order |
| `articles` | title, summary, body | cover picture, author, categories and tags, linked services and products |
| `faqs` | question, answer | topic (address name of a service or product), order, show on homepage |
| `page_sections` (parts used by several pages) | title, text, list | none |

- **Product status:** ready to use, or under development.
- **Project status:** completed, or under development.
- A client name is shown only when client permission is switched on.
- Categories and tags are translated once and used by all articles.
- Menus and the footer have one version per language.

## 4. Product price plans

Plans are rows inside the product and are shared by all languages. Names such as "Monthly" come from the website's fixed words.

| Field | Rule |
|---|---|
| `plan_key` | Permanent name, for example `standard-monthly` |
| `type` | monthly, annual, one payment, or contact us |
| `price_usd` | Whole number of cents, or empty |
| `price_iqd` | Whole number of dinars, or empty |
| `approved` | Off at first. The price is hidden until it is on |
| `order` | Position on the page |

- A plan that is not "contact us" needs at least one price before it can be approved.
- Only an administrator can approve a price or change an approved one.
- If a product has no approved price, the page says "Contact us for a price".
- Dollar and dinar prices are entered separately. Nothing is converted automatically.

## 5. ROYALCORE tables

### `rc_inquiries`

| Column | Type | Rule |
|---|---|---|
| `id` | text | Primary key, not guessable |
| `kind` | text | general, demo, quotation, product, notify |
| `status` | text | new, in progress, closed. Starts as new |
| `name` | text | Required, up to 120 characters |
| `phone` | text | Phone or email is required |
| `email` | text | Phone or email is required |
| `company` | text | Optional |
| `subject` | text | Required, up to 200 characters |
| `message` | text | Required, up to 5,000 characters |
| `product_group` | text | Product the visitor asked about, or empty |
| `locale` | text | en, ar, ckb |
| `admin_note` | text | Private note |
| `email_sent_at` | text | Empty if the alert email was not sent |
| `submit_key` | text | Unique. Stops the same form from being saved twice |
| `created_at`, `updated_at` | text | UTC time |

Indexes: `status` with `created_at`, `product_group`, and unique `submit_key`. The database itself checks the allowed values and that a phone or email exists. Visitors' internet addresses are not stored here.

### `rc_activity`

| Column | Type | Rule |
|---|---|---|
| `id` | text | Primary key |
| `user_id` | text | Who did it, or empty for the system |
| `action` | text | For example `content.published`, `price.changed`, `user.invited` |
| `target_type`, `target_id` | text | What was changed |
| `detail` | text | Short facts only. No secrets and no inquiry text |
| `created_at` | text | UTC time |

Indexes: `created_at`, and `target_type` with `target_id`. Records cannot be edited in the admin area.

**How long data is kept (proposal):** activity for 12 months. Inquiries until the administrator deletes them, with a reminder for closed ones older than 12 months. Deleted inquiries leave the backups after 30 days.

### `rc_page_version`

One row with a random value. It changes after every admin change that visitors may see, so old copies of pages are no longer used.

## 6. Later: customer area

Planning only. These tables are not created now, and will be in a separate database.

| Table | Purpose | Linked to |
|---|---|---|
| `customers` | Company or person | none |
| `customer_users` | People who sign in | customers |
| `subscriptions` | Product, plan, start, renewal, status | customers, product ID, `plan_key` |
| `subscription_events` | Upgrades, renewals, cancellations | subscriptions |
| `invoices`, `invoice_lines` | Bills, with the price fixed at that moment | customers, subscriptions |
| `payments` | Payment history, provider reference only | invoices |
| `product_access` | Who may use which product | customers, subscriptions |
| `tickets`, `ticket_messages` | Support | customers, customer_users |

## 7. Changing the database

1. Every change to an `rc_` table is a numbered file in `migrations/`.
2. A backup point is recorded first.
3. The change runs on the test database, then on the live one after approval.
4. Columns are added first and removed only in a later release, so the previous version still works.
5. Content types are created from a saved setup file. Later changes are written down and tested in the same way.

Backups are described in `TECHNICAL_ARCHITECTURE.md`, section 10.
