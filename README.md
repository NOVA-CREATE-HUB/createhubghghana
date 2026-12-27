# CREATE Hub Ghana: website and content manager

The website for CREATE Hub Ghana, a not-for-profit youth organisation in Bibiani, Western North Region, plus a content manager built for its staff. CREATE stands for Career Readiness through Education, Applications, Technology and Empowerment.

- **Public site:** <https://createhub-web.onrender.com>
- **Content manager (CMS):** <https://createhub-web.onrender.com/admin>
- **API reference:** <https://createhub-api.onrender.com/docs>

The live services run on Render's free plan. After about 15 minutes without visitors they sleep, and the first request then takes about a minute while Render wakes them.

## What it does

### For visitors

- Shows the programmes (CHSSET, STEMeep, RAU-PAM, the Ghana Investment Tour, and CREATE Labs as a planned initiative), with who each is for and how to take part.
- Lists upcoming events, news, resources, partners and testimonials.
- One "Get involved" button opens a short form for each group: schools, students, volunteers, partners, and anyone else.
- Works on phones, tablets, desktops and large screens, and is built for keyboard use, screen readers (labelled forms, alt text) and visitors who prefer reduced motion.

### For staff (the CMS)

- Sign in with one of four roles: admin, editor, contributor or viewer.
- Create, edit, preview, publish and unpublish programmes, events, news, pages, resources, reports, partners and testimonials. A publish appears on the live site within seconds.
- Edit the homepage, the menus and links, the site settings, and each page's search and sharing details.
- Upload and reuse images and documents in the media library.
- Read every form submission in one inbox and export it as CSV.
- See who changed what in the activity log.

Anything that is not verified real content is marked on the site as "Sample content" or "Figure pending verification". See [docs/CONTENT.md](docs/CONTENT.md).

## How it is built

A pnpm workspace with a separate frontend and backend. The frontend reaches the backend only over HTTP.

| Folder | What it is |
|---|---|
| `apps/web` | Next.js 16 (React 19, Tailwind CSS 4). The public site, and the CMS under `/admin`. Port 3000. |
| `apps/api` | Hono on Node 24, with Drizzle and PostgreSQL. Sign-in and roles, content with draft and publish, forms, media, CSV export, activity log. Port 4000. |
| `packages/contract` | Shared zod schemas and TypeScript types used by both apps. |
| `tests` | Playwright tests: user journeys on desktop, tablet and phones, plus quality checks. |
| `docs` | The brief, architecture, API, content rules, design system and quality gates. |
| `design` | Design prototypes and references. |

When something is published, the API tells the website which pages to refresh, so the site stays fast (pages are cached) and up to date. The details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it on your computer

### What you need

- Node.js 24
- pnpm 11 (run `corepack enable` and Node supplies the right version)
- Docker, for the PostgreSQL database

### 1. Install the packages

```bash
corepack enable
pnpm install
```

### 2. Start the database

```bash
docker volume create createhub-pg-data
docker compose up -d db
```

PostgreSQL 17 now runs on port **54329**, with user `createhub`, password `createhub_local` and database `createhub`. These are local development defaults only.

### 3. Add your settings

Copy the two example files, then fill them in:

```bash
cp apps/api/.env.example apps/api/.env.local
cp apps/web/.env.example apps/web/.env.local
```

Both `.env.local` files are ignored by git. Never commit them. To make a secret, run `openssl rand -hex 32`.

**`apps/api/.env.local`**

| Variable | Needed | What to put |
|---|---|---|
| `DATABASE_URL` | Yes | `postgres://createhub:createhub_local@localhost:54329/createhub` |
| `SESSION_SECRET` | Yes | A random string of at least 32 characters. |
| `SEED_ADMIN_EMAIL` | For the seed | The email for the first admin account. |
| `SEED_ADMIN_PASSWORD` | For the seed | The password for that account. Choose a strong one. |
| `REVALIDATE_SECRET` | Yes | A random string. It must be the same in both files. |
| `WEB_REVALIDATE_URL` | Yes | `http://localhost:3000/hooks/revalidate` |
| `ALLOWED_ORIGINS` | No | Defaults to `http://localhost:3000`. |
| `STORAGE_DRIVER` | No | `local` (the default) saves uploads to `apps/api/storage`. Use `supabase` in production. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` | Only with `supabase` | Your Supabase project's storage details. |
| `FORM_RATE_LIMIT` | No | Form sends allowed per visitor per 10 minutes (default 10). Raise it locally before running the end-to-end tests. |

**`apps/web/.env.local`**

| Variable | Needed | What to put |
|---|---|---|
| `API_INTERNAL_URL` | No | Where the website finds the API. Defaults to `http://localhost:4000`. |
| `SITE_URL` | No | The site's own address, used in links and sharing. Defaults to `http://localhost:3000`. |
| `REVALIDATE_SECRET` | Yes | The same value as in the API file. |
| `SUPABASE_URL` | Only with `supabase` | Lets the website show images stored in Supabase. |

### 4. Create the tables and add the starter content

```bash
pnpm db:migrate
pnpm db:seed
```

The seed is safe to run again; it skips anything that already exists. It creates:

- the admin account from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`;
- demo editor, contributor and viewer accounts, whose passwords it writes to `apps/api/storage/seed-credentials.txt` (never to the screen);
- the programmes, partners, photos, homepage, menus and settings, with sample events, news and testimonials clearly marked as samples.

### 5. Start both apps

```bash
pnpm dev
```

| Open | For |
|---|---|
| <http://localhost:3000> | The public site |
| <http://localhost:3000/admin> | The CMS. Sign in with your seed admin account. |
| <http://localhost:4000/docs> | The API reference |

### Or run everything in Docker

Do steps 2 and 3, then run:

```bash
docker compose up --build
```

This builds and starts the database, the API and the website together. Then run step 4 against the database once.

## Roles

The API checks permissions on every request; hiding a button in the CMS is never the only protection.

| Role | Can |
|---|---|
| Viewer | Read content, media and form submissions. |
| Contributor | Everything a viewer can, plus edit drafts and upload media. |
| Editor | Everything a contributor can, plus publish, edit the homepage and menus, export submissions and read the activity log. |
| Admin | Everything, including managing users and site settings. |

## Checks

| Command | What it runs |
|---|---|
| `pnpm typecheck` | TypeScript in every package |
| `pnpm lint` | ESLint in every package |
| `pnpm test` | API tests (Vitest) |
| `pnpm qa:e2e` | User-journey tests on desktop, tablet and two phones. Needs `pnpm dev` running and a seeded database. |
| `pnpm qa:site` | Page quality checks (accessibility, links, layout) |
| `pnpm verify` | The type check, lint and API tests, both production builds, then security scans (Semgrep, `pnpm audit`, Trivy) and a check that no secret files are staged. It does not run the browser tests. See [docs/QUALITY-GATES.md](docs/QUALITY-GATES.md). |

The admin tests sign in with `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from `apps/api/.env.local`, and take the other roles' passwords from `apps/api/storage/seed-credentials.txt`.

## Deploying to Render

[render.yaml](render.yaml) is a Render Blueprint for the API (Docker) and the website (Node). In Render, choose **New → Blueprint** and pick this repository and branch.

1. In the Render dashboard, enter the two secrets the blueprint leaves blank: `DATABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Render generates the session secret, the revalidation secret and the first admin password (`SEED_ADMIN_PASSWORD`) for you.
2. The blueprint stores uploads in Supabase (`STORAGE_DRIVER=supabase`). Keep it that way: Render's free plan wipes the server's disk on every restart, so uploads stored locally would disappear.
3. The API runs database migrations each time it starts. Run the seed once against the production database.
4. **After seeding or bulk-editing the database, redeploy the website.** Pages are cached, and only a publish from the CMS refreshes them automatically.

Every push to the deployed branch redeploys both services.

## Documentation

- [docs/BRIEF.md](docs/BRIEF.md): what we were asked to build and how it was judged
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): the stack, content model, roles and security
- [docs/API.md](docs/API.md): the API endpoints
- [docs/CONTENT.md](docs/CONTENT.md): the real content we have, and the rules for demo content
- [docs/DESIGN.md](docs/DESIGN.md): the visual system: colours, type and components
- [docs/QUALITY-GATES.md](docs/QUALITY-GATES.md): the checks every change must pass
