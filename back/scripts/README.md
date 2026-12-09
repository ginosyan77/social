# Backend scripts

The database is PostgreSQL (Neon), accessed through Prisma. Connection strings live in the
project-wide `.env` in the repository root (`DATABASE_URL`, `DIRECT_URL`).

Run these from the repository root:

| Command | What it does |
| --- | --- |
| `pnpm db:deploy` | Applies all migrations from `back/prisma/migrations` to the database. |
| `pnpm db:migrate` | Creates a new migration after you change `back/prisma/schema.prisma` (development). |
| `pnpm db:generate` | Regenerates the Prisma client (`back/generated/prisma`). Also runs after `pnpm install`. |
| `pnpm db:seed` | Fills the database with demo data (`back/prisma/seed.js`). Safe to run again. |
| `pnpm db:studio` | Opens Prisma Studio to browse and edit data. |
| `pnpm db:seed:rich` | Adds a lot more demo data (run after `pnpm db:seed`): a full account for the project owner and extra posts, stories and reactions for everybody. Safe to run again. |

## Demo data

`pnpm db:seed` creates 14 demo accounts with posts, likes, comments, reposts, follows, follow
requests, stories, messages and notifications, and connects every existing account to them, so
no page of the site is empty. Running it again replaces the demo accounts; real accounts are
never deleted.

- Main demo account: `alex` / `demo1234`
- Other demo accounts (for example `mariam.sargsyan`): password `password123`

Demo stories are created with a 30-day lifetime. Run the seed again to refresh them.

## Tests

The tests live in `tests/` in the repository root and run with Jest against the running site
(start it first with `pnpm dev`):

| Command | What it does |
| --- | --- |
| `pnpm test` | Everything below. |
| `pnpm test:api` | `tests/api`: every API endpoint (auth, posts, likes, comments, reposts, follows, private accounts and requests, notifications, search, discover, hashtags, trending, activity, messages, stories with durations and views, uploads, settings, report, block). |
| `pnpm test:e2e` | `tests/e2e`: the site in headless Chrome. A new person signs up through the form and uses every page and feature. Needs Chrome (set `CHROME_PATH` if it is not in the usual place). |

Both suites create temporary accounts and delete them, with their uploads, when they finish.

## Other scripts

- `import-sqlite-to-postgres.js`: one-time copy of the old `social.db` SQLite file into
  PostgreSQL (`pnpm --filter social run db:import-sqlite`). Refuses to run when the target
  already has data.
- `read-pdf.js`, `export-seo-queries-xlsx.mjs`, `generate-seo-queries.mjs`,
  `seo-queries-core.mjs`: coursework document helpers, unrelated to the application.
