# ROYALCORE website

The corporate website of ROYALCORE in English, Arabic and Sorani Kurdish, with an admin area for its content.

- Progress, decisions and the project brief: [PROJECT_STATUS.md](PROJECT_STATUS.md)
- Test results: [TESTING_REPORT.md](TESTING_REPORT.md)
- Putting it online, backups and launch: [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
- Changes: [CHANGELOG.md](CHANGELOG.md)
- How it is built: [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) and [DATABASE.md](DATABASE.md)
- Rules for developers: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)

## Start on a computer

Needs Node.js 22.13 or newer, and pnpm 10.

```sh
pnpm install
pnpm dev                # http://localhost:4321
pnpm content:local      # tables, starter texts and pictures, after the first start
```

The admin area is at `/_emdash/admin`. The first visit creates the administrator, with a passkey.

## Check the work

```sh
pnpm check                              # formatting, types, unit tests
pnpm test:e2e:build && pnpm test:e2e    # browser tests on a real build
```

GitHub runs the same checks after every push.

## Folders

| Folder | Contents |
|---|---|
| `src/pages`, `src/components`, `src/layouts` | Pages and their parts |
| `src/styles` | Colors, sizes and fonts from `DESIGN_SYSTEM.md` |
| `src/i18n` | Languages, addresses and fixed words |
| `src/content` | Reading content from the admin area |
| `src/features` | Inquiries, prices, activity and our own admin screens |
| `seed` | Content types, starter texts and their pictures |
| `migrations` | ROYALCORE's own database tables |
| `tests` | Unit tests and browser tests |
| `brand`, `design` | Official logos and approved designs |

Secrets are never stored here. `.env.example` lists their names.
