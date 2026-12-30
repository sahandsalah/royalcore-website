# ROYALCORE Website: Deployment Guide

Written in Phase 10, 30 December 2026. The live website does not exist yet.

## 1. Overview

| | Test website | Live website |
|---|---|---|
| Address | `royalcore-website-test.sahand-f1d.workers.dev` | `royalcore.ltd` |
| Name on Cloudflare | `royalcore-website-test` | `royalcore-website` |
| Who can open it | Only someone with the key | Only someone with the key, until `WEBSITE_OPEN` is `yes` |
| Search engines | Blocked | Allowed after the launch |

Each website has its own database, pictures and page copies. The other projects on the same Cloudflare account (`royalcore`, `royalcore-ltd`, `warehouseapp`) must not be changed.

## 2. Preparation, once

| Step | Who | Status |
|---|---|---|
| Own the domain `royalcore.ltd` | Owner | Open |
| Add the domain to Cloudflare (free plan) and change its name servers at the seller | Owner, with instructions | Open |
| Create a Cloudflare key for GitHub: Workers Scripts, Workers KV and D1 (all "Edit") | Owner | Open |
| Save `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and `BACKUP_KEY` as GitHub secrets | Owner | Open |
| Put the project on the branch `main`. GitHub shows the buttons and runs the nightly backup only from there | Needs the owner's permission | Open |

`BACKUP_KEY` is any random text of at least 32 characters. **Keep a copy in a password manager.** Without it, nobody can open the backups.

## 3. Put a new version online

1. Open the project on GitHub, then **Actions**, **Put online**, **Run workflow**.
2. Choose `test` or `live`. For `live`, choose the branch `main` and write `live` in the second field.

GitHub then checks the code, saves the database, updates its tables and puts the new version online. It never starts by itself. The full browser tests run after every push (**Checks**) and must be green first.

Changes in the admin area need none of this. They are visible at once.

**Go back to the version before:** Cloudflare, Workers, the website, **Deployments**, **Rollback**. This does not change the content.

## 4. First launch, in this order

The order matters: the first visitor of an empty website becomes its administrator. The website therefore stays locked until step 7.

1. Put `live` online. It answers "This website is not set up".
2. Set the secrets of the live website on Cloudflare: `TEST_ACCESS_KEY`, `EMDASH_ENCRYPTION_KEY` and `EMDASH_SITE_URL` (`https://royalcore.ltd`).
3. Connect `royalcore.ltd` and `www.royalcore.ltd`. Cloudflare creates the SSL certificate. Switch on "Always use HTTPS".
4. Copy the approved content and pictures from the test website, without its accounts and messages.
5. The owner opens the website with the key and creates the administrator, with two passkeys on two devices.
6. Set up Turnstile and the email alert. Do the checks of section 6.
7. **Only after the owner's written permission:** set the secret `WEBSITE_OPEN` to `yes`.

To close the website again, delete `WEBSITE_OPEN`.

## 5. Backup and recovery

| What | How often | Kept for |
|---|---|---|
| Whole database, locked with `BACKUP_KEY` | Every night at 01:23 UTC, and before every new version | 30 days |
| Pictures | Every night, only new ones | As long as the picture is used, then 30 days |
| Cloudflare's own copy of the database (Time Travel) | Always | 7 days on the free plan |

The copies are in the Workers KV store `<name>-backup`, which the website itself cannot open. GitHub sends an email when a nightly backup fails. Set the GitHub variable `BACKUP_SITE` to `royalcore-website` after the launch.

**A mistake in the last 7 days:** use Time Travel. It is the quickest way.

**Older, or the database is gone:**

```sh
node scripts/backup.mjs list royalcore-website
node scripts/backup.mjs restore royalcore-website <copy> copy.sql
pnpm exec wrangler d1 create <new database>
pnpm exec wrangler d1 execute <new database> --remote --file copy.sql
```

Then connect the new database to the website, check it, and delete `copy.sql`: it holds customer messages. The commands need the three secrets of section 2.

**Tested on 30 December 2026** with the test website: a copy with 86 tables and 647 rows was brought back into a new database in under 10 seconds. Every row was identical, and the search worked. The temporary database was deleted. Repeat this test once a year.

**Limit:** the copies are in the same Cloudflare account. If the account is lost, they are lost too. Save one copy outside Cloudflare from time to time.

## 6. Production checklist

**Technical**

- [x] Automatic tests pass
- [x] The live website stays locked until the launch
- [x] Pages answer from ready copies, within the limit of the free plan
- [x] Database backup made and brought back
- [x] Deployment and backup workflows written
- [ ] Both workflows run on GitHub
- [ ] Domain and SSL connected, HTTP goes to HTTPS
- [ ] Secrets set on the live website
- [ ] Administrator with two passkeys
- [ ] Turnstile switched on and tested
- [ ] Email alert for new messages tested
- [ ] A contact message sent and read on the live website
- [ ] All pages checked on `royalcore.ltd`, in three languages
- [ ] Search engines allowed, sitemap sent to Google Search Console

**Content, from the owner**

- [ ] Privacy text approved
- [ ] Sentences about ready products changed or confirmed
- [ ] Arabic and Kurdish read by a native reader
- [ ] Website tried on a real iPhone and Android phone
- [ ] Business email address

**Launch**

- [ ] Written permission of the owner
