# Architecture and team contract

This file is the single source of truth that every agent builds against. If you need to change something here, say so in your report to the lead, and add a dated line to the "Change log" at the bottom.

## Frontend and backend are separate apps (since 2026-12-21)
One pnpm workspace with three packages. The frontend never touches the database; it talks to the backend **only over HTTP**.

```
apps/api            BACKEND  — Node + TypeScript + Hono (@hono/node-server), port 4000
                    Drizzle + Postgres, auth/sessions/roles, content CRUD + draft/publish,
                    forms, media + storage adapter, CSV export, audit log, rate limits.
                    OpenAPI spec at /openapi.json and API reference UI at /docs.
                    Deployable on its own (Dockerfile). Tests: vitest via app.request().
apps/web            FRONTEND — Next.js 16 (public site + CMS screens under /admin), port 3000.
                    Server components fetch the API; client CMS screens call the API.
packages/contract   @create/contract — zod schemas + TS types for every payload,
                    request and response. Both apps import it. Owned by Backend.
```

### How the two talk
- **Browser to API:** same-origin, through a Next rewrite in `apps/web/next.config.ts` from `/api/v1/:path*` to `${API_INTERNAL_URL}/v1/:path*`. The session cookie is therefore first-party: httpOnly, `SameSite=Lax`, `Path=/`. There is no CORS and no tokens in JS.
  - The API rejects mutating requests whose `Origin` isn't in `ALLOWED_ORIGINS` (CSRF guard) and requires `Content-Type: application/json`, except multipart uploads.
- **Web server to API:** server components call `${API_INTERNAL_URL}/v1/public/...` with `fetch(..., { next: { tags: [...] } })`. Public endpoints return **published payloads only**.
- **Publishing to the public site:** after publish or unpublish, the API POSTs `{ tags: string[] }` to `${WEB_REVALIDATE_URL}` (the web route `/hooks/revalidate`), with the header `x-revalidate-secret: ${REVALIDATE_SECRET}`. The web route calls `revalidateTag` for each tag. The live site updates within seconds.
  - If the hook fails, publishing still succeeds. The API logs it and retries once.
- **Preview:**
  - The CMS opens `/preview/enable?type=programme&id=…&path=/programmes/chsset` on web.
  - Web verifies the session by calling `GET /v1/auth/me` with the incoming cookie, enables `draftMode`, and redirects.
  - In draft mode, server components call `/v1/preview/...` (draft payloads), forwarding the cookie. The API requires an editor session there.
- **Media URLs:** the API serves `/v1/media/file/:key` (local driver) or returns Supabase public URLs. Web renders whatever `url` the API gives.

### Keeping single-app benefits after the split (non-negotiable)
1. **Instant live publish.**
   - On publish, the API calls web's `/hooks/revalidate`. If that call fails, it retries with backoff: 3 attempts within about 5 s.
   - As a safety net, every public fetch also carries a `revalidate` of at most 60 s, so a missed hook can never leave the site stale for long.
   - The publish response includes `revalidated: true|false`. The CMS shows "Live on the site" or "Publishing… the site will update within a minute".
   - An e2e test covers edit → publish → public page changes in under 5 s.
2. **Server rendering, SEO and deep links.**
   - The frontend is still Next.js. Every public page is rendered on the server from API data, with `generateMetadata` (titles, descriptions, OG images from the CMS), `sitemap.ts` and `robots.ts`.
   - Every route works on refresh or a direct link. The QA crawler checks this.
   - If the API is unreachable, pages serve their last cached render rather than an error. Fetch failures fall back to the cache and log; they never throw a 500 to visitors.
3. **One URL, and one command to run.**
   - Visitors and judges only ever use the web URL: the site at `/`, the CMS at `/admin`, the API through the same-origin `/api/v1/*` rewrite.
   - The API is also reachable directly, on its own subdomain, for its `/docs`.
   - Locally, `pnpm dev` at the root starts api and web together, and `docker compose up` runs Postgres + api + web.
   - Production deploys both together from one repo. Each app has a health check (`/health` on the API, `/api/health` handled by web's own route, outside the rewrite).
4. **Shared types that fail the build.**
   - Both apps import `@create/contract`. The root `pnpm typecheck` checks the whole workspace, so a changed field breaks the build, not the demo.
   - The API validates every response against the contract in tests.
   - Web's API client parses responses with the contract's zod schemas: strict in dev and tests, logged-but-tolerant in production.
   - The OpenAPI spec is generated from the same schemas, so the docs can't drift from the code.

### Ownership in the split layout
| Path | Owner |
|---|---|
| `apps/api/**`, `packages/contract/**` | Backend |
| `apps/web/src/app/(site)/**`, `apps/web/src/components/site/**`, `apps/web/src/styles/**`, `apps/web/src/components/ui/**` | Design, then Public frontend |
| `apps/web/src/app/admin/**`, `apps/web/src/components/admin/**`, `apps/web/src/lib/api-client/**` (typed fetch wrapper, shared with Public) | CMS frontend |
| `apps/web/src/app/hooks/**`, `apps/web/src/app/preview/**`, `apps/web/next.config.ts`, `apps/web/src/proxy.ts` | Lead |
| `tests/**`, `playwright.config.ts`, `scripts/qa/**` (root) | QA / lead |

The sections below still describe the content model, roles, security and demo-data rules. They apply unchanged. Where they mention Next-specific backend pieces (server actions, `src/server`, `src/db`, `src/proxy.ts`), read them as the equivalent in `apps/api`: REST endpoints, `apps/api/src/...`, and API session middleware. Web's `proxy.ts` only redirects anonymous visitors on `/admin` to `/admin/login`, as a convenience. **The API is the security boundary.**

## Stack (original single-app notes; see the split above)
- **Next.js 16 App Router, React 19, TypeScript (strict), Tailwind v4.**
  - Next 16 has breaking changes. **Read `node_modules/next/dist/docs/` before you use an API.** Examples: `middleware` is now `proxy.ts`; caching uses `"use cache"` / `cacheTag` / `revalidateTag` / `updateTag`; `draftMode`, `params` and `cookies()` are async.
- **Postgres 17 via Drizzle ORM** (`postgres` driver).
  - Local: the OrbStack container `createhub-pg`, at `postgres://createhub:createhub_local@localhost:54329/createhub`.
  - Production: Supabase Postgres. Only `DATABASE_URL` changes.
  - Never use Supabase-only features in app code.
- **Storage adapter** (`src/server/storage/`): `local` writes to `./storage/` and is served through `/media/[...path]`; `supabase` uses Supabase Storage. Selected by `STORAGE_DRIVER`.
- **Validation:** zod 4. Every input is validated on the server.
- **Motion:** GSAP 3 (free) for the signature moments; the CSS View Transitions API for page changes; plain CSS transitions elsewhere. Respect `prefers-reduced-motion`.
- **Tests:** Playwright and @axe-core/playwright, in `tests/`.
- **Package manager:** pnpm.

## Directory ownership
Edit only the paths you own. If you need a change in someone else's area, ask the lead.

| Path | Owner |
|---|---|
| `src/db/**` (schema, client, migrations in `drizzle/`), `drizzle.config.ts`, `scripts/seed.ts` | Backend |
| `src/server/**` (auth, data access, server actions, storage, audit, rate limit) | Backend |
| `src/lib/contract/**` (zod schemas + TS types shared by everyone) | Backend |
| `src/app/api/**`, `src/app/media/**`, `src/proxy.ts` | Backend |
| `docs/DESIGN.md`, `src/styles/**` (tokens.css, type, motion primitives) | Design, then Public frontend |
| `src/app/(site)/**`, `src/components/site/**` | Public frontend |
| `src/app/admin/**`, `src/components/admin/**` | CMS frontend |
| `src/components/ui/**` (shared primitives: Button, Field, etc.) | Public frontend creates; CMS may extend with the lead's OK |
| `tests/**` | QA, plus each builder for its own area |
| `src/app/layout.tsx`, `src/app/globals.css`, `next.config.ts`, `package.json`, `docs/ARCHITECTURE.md` | Lead (ask) |

## Content model: draft vs published
Every editable entity has **one row with two payloads**:
- `draft` (jsonb): what editors are working on. Autosave writes here.
- `published` (jsonb, nullable): what the public site reads. Null means never published, or unpublished.
- Common columns: `id` (uuid), `slug` (unique per type), `status` (`draft` | `published` | `changed` (published, with newer draft edits) | `archived`), `is_demo` (bool), `published_at`, `updated_at`, `updated_by`, `created_at`, `created_by`.
- Each payload is validated by that type's zod schema in `src/lib/contract`.
- **Publish** copies `draft` to `published`, writes a row to `revisions`, revalidates the cache tags, and logs to `audit_log`.
- **Unpublish** sets `published` to null.
- **Preview** reads `draft`, through Next `draftMode` for an authenticated editor.

### Content types
- `page`: About, Get Involved, Contact, etc., and editor-created pages. Built from structured sections: a typed union of section kinds, no free-form page builder.
- `programme`: CHSSET, STEMeep, RAU-PAM, Ghana Investment Tour, CREATE Labs. Fields:
  - objectives, beneficiaries, eligibility, how to participate
  - status (`active` | `planned`)
  - core areas
  - impact stat refs
  - application form toggle
- `event`: date or range, location, region, programme ref, capacity, registration open/closed.
- `story`: impact or beneficiary stories, with a consent flag.
- `post`: news.
- `resource`: downloads and learning materials, with media refs.
- `report`: project and impact reports (PDFs).
- `partner`: logo, URL, tier (`sponsor` | `partner`), `approved`.
- `impact_stat`: label, value, suffix, `source`, `verified`, `verified_at`.
- `tour_stop`: the CHSSET map. School name, town, region, lat/lng, visit date, students reached, `verified`.
- `team_member`.

### Singletons
- `homepage`: hero, featured items, pathways, sections order.
- `navigation`: header menu, footer menus, header CTA.
- `site_settings`: org name, contact details, social links, branding assets, SEO defaults (title template, description, OG image).

### Other tables
- `media`: file key, mime, size, width/height, alt text, caption, credit/licence, folder/tags, `is_demo`.
- `form_submissions`:
  - `type`: `school_interest` | `student_application` | `volunteer` | `partnership` | `event_registration` | `contact`
  - `payload` (jsonb), refs (programme/event)
  - `status`: `new` | `in_review` | `accepted` | `declined` | `archived`
  - internal notes, IP hash, user agent
- `users`, `sessions`, `revisions`, `audit_log`, `rate_limits`.

## Roles (enforced on the server in every action, not only in the UI)
| Role | Can |
|---|---|
| `admin` | everything, including users, roles and site settings |
| `editor` | create, edit, publish and unpublish all content; media; view and export forms; edit homepage and navigation |
| `contributor` | create and edit drafts; upload media; **cannot publish**, edit settings or export submissions |
| `viewer` | read-only admin, including the forms inbox (no export) |

## Security baseline
- Passwords: argon2id.
- Sessions: a random 32-byte token in an httpOnly, `SameSite=Lax` cookie (`Secure` in production). The DB stores only the token's SHA-256. Sessions expire after 7 days idle and are revoked on logout.
- `/admin/**` is gated in `src/proxy.ts`, **and** every server action and route re-checks the session and role.
- Public forms:
  - zod validation
  - a honeypot field
  - an IP-hash rate limit in the DB
  - length limits
  - no HTML rendered from user input
- Uploads:
  - MIME allow-list (jpeg, png, webp, avif, svg is **not** allowed, pdf, mp4, webm)
  - size caps
  - images are re-encoded with sharp and stripped of EXIF metadata
  - random keys
- No secrets in client bundles. Only `NEXT_PUBLIC_*` reaches the browser, and we use none for secrets.
- Security headers in `next.config.ts`: CSP, frame-ancestors (self, for preview), referrer-policy, permissions-policy.

## Demo data
- Anything not verified real gets `is_demo = true` or `verified = false`.
- The public site shows a small, consistent, accessible marker: "Sample content" on demo items, and "Figure pending verification" on unverified statistics.
- The marker is styled by Design to be honest, not ugly.

## Environment
See `.env.example`. Real values live in `.env.local`, which is git-ignored. Never print secrets in logs or reports.

## Change log
- 2026-12-21: initial contract (lead).
- 2026-12-21: split into `apps/api` (Hono backend), `apps/web` (Next frontend) and `packages/contract`, at the user's request (lead).
