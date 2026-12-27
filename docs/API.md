# CREATE Hub Ghana API

This is the backend for the website and the CMS. It's written for the web agents: what to call, what you send, what comes back, who can call it, and how publishing reaches the public site.

- Code: `apps/api` (Hono on Node, port 4000).
- Shared schemas and types: `packages/contract`, imported as `@create/contract`.
- Live reference (generated from the same zod schemas): http://localhost:4000/docs. Raw spec: `/openapi.json`.

## Run it

```bash
pnpm --filter api db:migrate      # apply migrations (schema `app`)
pnpm --filter api db:seed         # idempotent; safe to re-run
pnpm --filter api dev             # http://localhost:4000 (tsx watch)
pnpm --filter api test            # vitest against the createhub_test database
pnpm --filter api test --coverage # lcov at apps/api/coverage/lcov.info
pnpm --filter api build && pnpm --filter api start
docker build -f apps/api/Dockerfile -t createhub-api .   # from the repo root
```

The tests create `createhub_test` on the same Postgres if it's missing, migrate it, and truncate it per file. They never touch the dev database.

### Seeded logins
- Admin: `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `apps/api/.env.local`.
- Demo `editor@example.org`, `contributor@example.org` and `viewer@example.org`: their random passwords are in `apps/api/storage/seed-credentials.txt` (git-ignored, written only when an account is created).

## Conventions

| Topic | Rule |
|---|---|
| Base path | Browsers call `/api/v1/...` on web; web rewrites to `${API_INTERNAL_URL}/v1/...`. Server components call `${API_INTERNAL_URL}/v1/...` directly. |
| Session | The `chg_session` cookie: httpOnly, `SameSite=Lax`, `Path=/`, `Secure` in production. It is set by `POST /v1/auth/login`. It expires after 7 days idle, and the expiry slides at most once an hour. The DB stores only the token's SHA-256. |
| CSRF | `POST`, `PUT`, `PATCH` and `DELETE` need an `Origin` listed in `ALLOWED_ORIGINS`, otherwise 403. A body must be `application/json`, except the two media upload routes, which take `multipart/form-data`; anything else gets 415. Server-side callers must set `Origin` themselves. |
| Errors | Always `{ error: { code, message, fields?, details? } }`. `fields` maps dot paths (e.g. `sections.2.primary.href`) to one human message. |
| Status codes | `BAD_REQUEST` 400, `VALIDATION` 400, `UNAUTHENTICATED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `CONFLICT` 409, `IN_USE` 409, `PAYLOAD_TOO_LARGE` 413, `UNSUPPORTED_MEDIA_TYPE` 415, `RATE_LIMITED` 429 (with `Retry-After`), `INTERNAL` 500 (generic message, logged). Bad input is never a 500. |
| Dates | ISO 8601 strings. Content `updatedAt` has millisecond precision; echo it back exactly. |
| Pagination | `?page=1&pageSize=25` (max 100). Response: `{ items, total, page, pageSize }`. |
| Caching | Every JSON response is `Cache-Control: no-store`. Web does its own caching with tags. Media files are `public, max-age=31536000, immutable`. |

## Roles

The roles are enforced in the API, per request. `GET /v1/auth/me` returns `capabilities` so the UI can hide things, but hiding isn't security.

| Capability | admin | editor | contributor | viewer |
|---|:-:|:-:|:-:|:-:|
| `content.read` (CMS lists, drafts, preview, dashboard) | ✓ | ✓ | ✓ | ✓ |
| `content.edit` (create, autosave, duplicate, restore revision) | ✓ | ✓ | ✓ | |
| `content.publish` (publish, unpublish, archive, reorder; slug or demo changes on live items) | ✓ | ✓ | | |
| `content.delete` | ✓ | | | |
| `media.read` / `media.upload` (upload, edit metadata, replace file) | ✓ | ✓ | ✓ / ✓ | ✓ / |
| `media.delete` | ✓ | ✓ | | |
| `singleton.editHomepage`, `singleton.editNavigation`, `singleton.publish` | ✓ | ✓ | | |
| `singleton.editSettings` (site_settings) | ✓ | | | |
| `submissions.read` | ✓ | ✓ | ✓ | ✓ |
| `submissions.update` / `submissions.export` | ✓ | ✓ | | |
| `audit.read` | ✓ | ✓ | | |
| `users.manage` (users; deleting submissions) | ✓ | | | |

Without a session you get 401. With the wrong role you get 403.

## Publishing, cache tags and revalidation

**Cache tags** (helpers: `cacheTags` in `@create/contract`):

| Data | Tags to put on web's `fetch(..., { next: { tags } })` |
|---|---|
| A list of a content type | `<type>`, e.g. `programme`, `impact_stat`, `event` |
| One item | `<type>` and `<type>:<slug>`, e.g. `programme:chsset` |
| Homepage, navigation, site settings | `homepage`, `navigation`, `settings` |

**What triggers a revalidate call**:

| Action | Tags sent |
|---|---|
| Publish, unpublish, archive or delete an item | `<type>`, `<type>:<slug>` (plus the old slug when it changes) |
| Reorder | `<type>` |
| Publish a singleton | its tag |
| Edit a live item's slug or demo flag | `<type>`, old and new item tags |
| Edit or replace a media file | the tags of every item and singleton that references it |

**The hook.** The API sends `POST ${WEB_REVALIDATE_URL}` with the header `x-revalidate-secret: ${REVALIDATE_SECRET}` and the body `{ "tags": [...] }`. It makes 3 attempts within about 5 s, each with a 1.5 s timeout. A failed hook never fails the publish.

**The response tells you how it went.** Publish-type endpoints return `{ item, revalidated, tags }`:
- `revalidated: true`: web confirmed the refresh. Show "Live on the site".
- `revalidated: false`: show "Publishing… the site will update within a minute". Web's own revalidation of 60 s or less is the safety net.

Publish, unpublish, archive and unarchive **don't change `updatedAt`**, so an open editor's autosave token stays valid.

## Preview

1. The CMS opens web's `/preview/enable?path=/programmes/chsset`.
2. Web checks `GET /v1/auth/me` with the forwarded cookie, enables `draftMode` and redirects.
3. In draft mode, server components call `/v1/preview/...` with the same paths as `/v1/public/...`, forwarding the `cookie` header. Any signed-in CMS role may preview; anyone else gets 401.
4. Preview lists include every non-archived item, using its draft. `GET /v1/preview/content/{type}/id/{id}` previews by id, which helps before a slug is final.

## Endpoints

### Health and auth
| Method and path | Who | Request → response |
|---|---|---|
| `GET /health` | anyone | → `{ status: "ok" \| "degraded", db, time }`; 503 when the DB is down |
| `POST /v1/auth/login` | anyone | `LoginRequest {email, password}` → `MeResponse {user: SessionUser}` and sets the cookie. Every failure returns the same 401 message. Rate limits: 5 tries per email and 30 per IP per 15 minutes, with 429 and `Retry-After`. |
| `POST /v1/auth/logout` | anyone | → `{ok:true}`; revokes the session and clears the cookie |
| `GET /v1/auth/me` | signed in | → `MeResponse` (`user.capabilities` included), or 401 |
| `POST /v1/auth/password` | signed in | `{currentPassword, newPassword (12+)}` → `{ok:true}`; signs out every session |

### Public (published only) and preview (drafts, signed in)
Use `/v1/public/...` for the live site and `/v1/preview/...` in draft mode.

| Method and path | Response |
|---|---|
| `GET …/content/{type}?ids=a,b&programmeId=&upcoming=true\|false&limit=` | `{ items: PublicItem[] }` in public order |
| `GET …/content/{type}/{slug}` | `{ item: PublicItem }`, or 404 |
| `GET …/singletons/{homepage\|navigation\|site_settings}` | `PublicSingleton { key, updatedAt, data, media }` |
| `GET /v1/public/sitemap` | `{ items: [{ path, type, updatedAt }] }` |
| `GET /v1/preview/content/{type}/id/{id}` | `{ item }` (draft) |

`PublicItem<T> = { id, type, slug, isDemo, publishedAt, updatedAt, sortOrder, path, data: T, media, registration? }`
- `data` is the payload: `PublicItem<ProgrammePayload>` and so on.
- `media` maps every media id that `data` references to `PublicMedia { id, url, mime, kind, width, height, alt, caption, credit, isDemo }`. Render `url` as given: it's `/api/v1/media/file/...` locally, or a Supabase public URL.
- `path` is the public URL (`/programmes/chsset`), or null for types without their own page.
- `registration` appears on events only: `{ count, placesLeft }`. `placesLeft` is null when there's no capacity limit, and 0 means full.
- `isDemo` means show the "Sample content" marker. `impact_stat.data.verified === false` means show "Figure pending verification". `partner.data.approved` says whether the partner has confirmed approval.

Default order:
- Orderable types (programme, partner, impact_stat, tour_stop, team_member, page): manual `sortOrder`.
- Events: `startsAt` ascending.
- Everything else: newest `publishedAt` first.
- `?ids=` keeps the order of the ids you pass.

### Public forms
`POST /v1/forms/{type}`, where `type` is one of `school_interest`, `student_application`, `volunteer`, `partnership`, `event_registration` or `contact`.

- **Body:** the matching contract schema, e.g. `contactFormSchema`. The input type is `FormInputMap[type]`.
- **Success:** 200 `{ ok: true, message }`. Show `message`.
- **Problems:** 400 `VALIDATION` with `fields`, which works directly with `useActionState`. You can also validate client-side with the same schema.
- **Body limit:** 32 KB, otherwise 413.
- **Rate limit:** `FORM_RATE_LIMIT` per IP per 10 minutes (default 10), plus a global backstop of 30× that. Exceeding it gives 429.
- **Honeypot:** include a visually hidden `website` input that real visitors leave empty. If it's filled, the API returns a normal-looking success and stores nothing.
- **Ignored fields:** unknown fields, such as `status`, `created_by` or `role`, are dropped.
- **Phone numbers:** optional everywhere; accepted as `024 123 4567` or `+233 24 123 4567` and stored as `+233241234567`.
- **Under-18s:** `student_application` and `event_registration` take `ageGroup: "under_18" | "18_plus"`. Under-18 applicants need `guardianName`, `guardianPhone` and `guardianConsent: true`. Those two forms need an email or a phone.
- **Programme and event checks:**
  - `student_application` needs a published programme whose `applicationForm.enabled` is true.
  - `school_interest.programmeId` is optional, but it must be published if given.
  - `event_registration` needs a published event with `registrationOpen` true, a start in the future, and places left.

| Form | Required fields (optional fields in brackets) |
|---|---|
| `school_interest` | schoolName, contactName, role (`head_teacher`, `teacher`, `stem_coordinator`, `administrator`, `other`), email, region, schoolLevel (`jhs`, `shs`, `both`), consent. (phone, town, programmeId, studentCount, message) |
| `student_application` | programmeId, fullName, ageGroup, schoolLevel (`jhs`, `shs`, `tertiary`, `not_in_school`), region, motivation (20+ chars), consent, plus email or phone. (schoolName, guardian fields) |
| `volunteer` | fullName, email, region, availability (`weekdays`, `weekends`, `flexible`), consent. (phone, occupation, areasOfInterest: CoreArea[], skills, message) |
| `partnership` | organisationName, contactName, email, partnershipType (`sponsorship`, `programme_delivery`, `in_kind`, `media`, `other`), message (20+ chars), consent. (jobTitle, phone, organisationUrl) |
| `event_registration` | eventId, fullName, attendeeType (`student`, `teacher`, `parent`, `partner`, `other`), ageGroup, consent, plus email or phone. (schoolOrOrganisation, guardian fields) |
| `contact` | name, email, subject, message (10+ chars), consent. (phone) |

`region` is one of the 16 `GHANA_REGIONS`. `consent` must be `true`.

### Admin: content (`/v1/admin/content/{type}`)
| Method and path | Who | Request → response |
|---|---|---|
| `GET /{type}?q=&status=&isDemo=&sort=updated_desc\|title_asc\|manual\|published_desc&page=&pageSize=` | any role | → `{ items: ContentSummary[], total, page, pageSize }`. Summaries include `flags {approved?, verified?, consentObtained?}`. |
| `POST /{type}` | contributor+ | `{ title, slug?, isDemo?, draft? }` → 201 `ContentDetail`. The slug comes from the title and is made unique if omitted. |
| `GET /{type}/{id}` | any role | → `ContentDetail { …summary, draft, published, createdBy }` |
| `PATCH /{type}/{id}` | contributor+ | `{ expectedUpdatedAt, draft, slug?, isDemo? }` → `{ id, updatedAt, status }` |
| `DELETE /{type}/{id}` | admin | → `{ok:true}` (revisions go too) |
| `POST /{type}/{id}/publish` | editor+ | → `{ item, revalidated, tags }`. If the draft is incomplete: 400 `VALIDATION` with `fields`. |
| `POST /{type}/{id}/unpublish` | editor+ | → `{ item, revalidated, tags }` (published becomes null, status `draft`) |
| `POST /{type}/{id}/archive` / `unarchive` | editor+ | → same shape (archived items are offline and hidden from preview) |
| `POST /{type}/{id}/duplicate` | contributor+ | → 201 `ContentDetail` (a draft titled "… (copy)") |
| `POST /{type}/reorder` | editor+ | `{ ids: uuid[] }` → `{ revalidated }` (sets `sortOrder` 0…n) |
| `GET /{type}/{id}/revisions` | any role | → `{ items: Revision[] }`: snapshots taken on publish, newest first, max 50 |
| `GET /{type}/{id}/revisions/{revisionId}` | any role | → `Revision & { payload }` |
| `POST /{type}/{id}/revisions/{revisionId}/restore` | contributor+ | → `ContentDetail`. The revision is copied into the draft; publish it to make it live. |

**Autosave protocol.**
1. Keep the `updatedAt` from the last GET or PATCH.
2. Send the **whole** draft with `expectedUpdatedAt`.
3. A 409 `CONFLICT` means someone else saved. `error.details` has `{ updatedAt, updatedBy }`; offer to reload.
4. Retrying the exact same draft after a dropped response is harmless: it returns 200 with the current `updatedAt`.

**Saving and publishing.**
- Drafts are validated in `draft` mode: shape and length limits only, and missing required fields are allowed.
- Publish validates in `publish` mode. It also checks that every referenced media id and content id still exists.
- A story can only be published with `consentObtained: true`.
- An `impact_stat` gets `verifiedAt` filled in automatically when `verified` is switched on.

**Status values.**

| Status | Meaning |
|---|---|
| `draft` | never published, or unpublished |
| `published` | live |
| `changed` | live, with newer draft edits |
| `archived` | offline and hidden from preview |

### Admin: homepage, navigation, settings (`/v1/admin/singletons/{key}`)
| Method and path | Who | Request → response |
|---|---|---|
| `GET /{key}` | any role | → `SingletonDetail { key, status, draft, published, publishedAt, updatedAt, updatedBy }` |
| `PATCH /{key}` | homepage and navigation: editor+; `site_settings`: admin | `{ expectedUpdatedAt, draft }` → `{ id, updatedAt, status }` (409 when stale) |
| `POST /{key}/publish` | same as PATCH | → `{ item, revalidated, tags }` |
| `GET /{key}/revisions` and `POST /{key}/revisions/{revisionId}/restore` | any role / editor+ | as for content |
| `GET /{key}/revisions/{revisionId}` | any role | → `Revision & { payload }` (`slug` is `null`). 404 if the revision belongs to another key. |

### Admin: media (`/v1/admin/media`)
| Method and path | Who | Request → response |
|---|---|---|
| `GET ?q=&folder=&kind=image\|document\|video&page=&pageSize=` | any role | → `{ items: Media[], total, page, pageSize, folders }`. `q` searches the filename, alt and caption. |
| `POST` (multipart: `file`, plus optional `alt`, `caption`, `credit`, `licence`, `folder`, `isDemo`) | contributor+ | → 201 `Media` |
| `GET /{id}` | any role | → `MediaDetail` (`Media` plus `usage: [{ entity, type, id, title, adminPath }]`) |
| `PATCH /{id}` | contributor+ | `{ alt?, caption?, credit?, licence?, folder?, tags?, isDemo? }` → `Media`. Live immediately; revalidates its users. |
| `POST /{id}/file` (multipart: `file`) | contributor+ | → `Media`. Replaces the file and keeps the id, metadata and references. Must be the same kind. |
| `DELETE /{id}` | editor+ | → `{ok:true}`. If anything still uses the file: 409 `IN_USE`, with `error.details.usage` listing where. |

**Upload rules.**
- The file type is detected from its bytes; the extension and the browser's type are ignored.
- Images: JPEG, PNG, WebP or AVIF, up to 10 MB. They're re-encoded to WebP (EXIF and GPS removed) and scaled down to fit 2560 px.
- PDF: up to 20 MB.
- MP4 or WebM video: up to 50 MB.
- SVG and anything else: 415.
- `UPLOAD_LIMITS` in the contract lets the CMS check before sending. Use `fetch` with `FormData` and don't set `Content-Type` yourself; use XHR if you want upload progress.

**Media files.** `GET /v1/media/file/{key}` serves local-driver files with the right `Content-Type`, `Accept-Ranges`, single-range 206 responses (needed for video in Safari), and `immutable` caching. Only keys recorded in the media table are served. Path traversal returns 404.

### Admin: submissions (`/v1/admin/submissions`)
| Method and path | Who | Request → response |
|---|---|---|
| `GET ?type=&status=&from=YYYY-MM-DD&to=YYYY-MM-DD&programmeId=&eventId=&q=&page=&pageSize=` | any role | → `{ items: SubmissionSummary[], total, page, pageSize, counts: Record<status, n> }` |
| `GET /export.csv?` (same filters) | editor+ | → `text/csv` download. Details below the table. |
| `GET /{id}` | any role | → `SubmissionDetail` (payload, notes, userAgent, updatedBy) |
| `PATCH /{id}` | editor+ | `{ status?, notes? }` → `SubmissionDetail` |
| `DELETE /{id}` | admin | → `{ok:true}` (for data-removal requests) |

The CSV export:
- is UTF-8 with a BOM, so Excel opens it correctly;
- has one column per form field, with human labels;
- prefixes a cell with `'` when it starts with `=`, `+`, `-`, `@`, a tab or a carriage return, to block formula injection;
- gives the number of rows in the `X-Row-Count` header;
- is recorded in the audit log.

Submission statuses are `new`, `in_review`, `accepted`, `declined` and `archived`. Declined and archived event registrations free up their place.

### Admin: users, audit, dashboard
| Method and path | Who | Request → response |
|---|---|---|
| `GET /v1/admin/dashboard` | any role | → `DashboardResponse` (details below) |
| `GET /v1/admin/audit?entityType=&entityId=&page=&pageSize=` | editor+ | → `{ items: AuditEntry[] … }` (who, action, entity, summary, `diff.changed`) |
| `GET /v1/admin/users` | admin | → `{ items: User[] }` |
| `POST /v1/admin/users` | admin | `{ email, name, role, password (12+) }` → 201 `User`. A duplicate email gets 409. |
| `PATCH /v1/admin/users/{id}` | admin | `{ name?, role?, isActive?, password? }` → `User`. Demoting or deactivating the last active admin gets 409. A password reset or deactivation signs the user out. |
| `DELETE /v1/admin/users/{id}` | admin | → `{ok:true}`. You can't delete yourself or the last admin. Their content stays. |

`DashboardResponse` contains:
- `content[type]`: `{ total, draft, published, changed, archived }`
- `submissions`: `{ new, total, newByType }`
- `unverifiedStats`, `unverifiedTourStops`, `partnersPendingApproval`
- `recentSubmissions`
- `recentActivity` (empty without `audit.read`)

Every mutating admin call writes `audit_log`, as do sign-ins and failed sign-ins for existing accounts.

## Content model cheatsheet (`@create/contract`)

- **Schemas.** `contentSchema(type, "draft" | "publish")`, `singletonSchema(key, mode)` and `emptyDraft(type, title)`. Payload types: `ProgrammePayload`, `EventPayload`, and so on. Use `ContentPayloadMap[type]` generically.
- **`title`.** Every payload has one:
  - partner: the name
  - impact_stat: the label
  - tour_stop: the school name
  - team_member: the person's name
- **References.** Media references are named `*MediaId` or `*MediaIds`. Content references are `*Id` or `*Ids` (for example `programmeId`, `impactStatIds`, `featuredProgrammeIds`). The API resolves media for you in `media`. Fetch referenced content with `?ids=`.
- **Rich text** is block JSON (`RichText`): `paragraph`, `heading` (level 2 or 3), `list` (bullet or number) and `quote`, with inline `{ text, bold?, italic?, href? }`.
  - There is never any HTML. Render it with React elements.
  - The CMS can edit it as markdown-lite text using `markdownToRichText` and `richTextToMarkdown`.
  - `richTextToPlain` gives plain text for excerpts.
  - Unsafe links (`javascript:`, `//host`, `http:`) are rejected.
- **Navigation links**: every header item, header child, footer link and legal link has `hidden: boolean` (default false), built with `navLinkSchema`. `headerCta` doesn't have one. The public and preview navigation endpoints drop hidden links server-side; the admin endpoint keeps them.
- **Page sections** (`Section`, a union on `kind`): `rich_text`, `callout`, `stats_strip`, `programme_list`, `cta`, `faq`, `image`, `downloads`, `partner_wall` and `form` (`formType` says which public form to render). Each section has a client-generated `id`.
- **Public routes** (`CONTENT_ROUTES`):

  | Type | Route |
  |---|---|
  | page | `/{slug}` |
  | programme | `/programmes/{slug}` |
  | event | `/events/{slug}` |
  | story | `/stories/{slug}` |
  | post | `/news/{slug}` |
  | resource | `/resources/{slug}` |
  | report | `/impact/reports/{slug}` |

- **Enums and labels:** `GHANA_REGIONS` (16), `CORE_AREAS` with `CORE_AREA_LABELS`, `CONTENT_TYPE_LABELS`, `SUBMISSION_TYPE_LABELS`, `SECTION_LABELS`, `ROLE_CAPABILITIES`, and `FORM_FIELD_LABELS`.

## What the seed creates
Everything is published, so the site works straight away.

**Real content from `docs/CONTENT.md`:**
- 5 programmes. Ghana Investment Tour is marked demo, and CREATE Labs is `planned` with its application form switched off.
- 13 impact statistics, all `verified: false` with source "createhubghana.org (Dec 2026), unverified": the 4 homepage figures and 9 programme figures.
- 15 partners, all `approved: false`. 9 have logos, uploaded through the storage adapter.
- The logo as a branding asset.
- Pages: `about`, `get-involved`, `partners` and `contact`.
- The homepage, navigation and site settings.

**Demo content (`is_demo`):**
- 5 tour stops: Bibiani, Kumasi, Accra, Tamale and Cape Coast.
- 2 events in 2027.
- 4 news posts and 6 course resources.
- 1 story.
- 1 report with a generated sample PDF.
- 3 sample form submissions.

Re-running the seed only adds what's missing, so CMS edits are never overwritten.

## Environment (`apps/api/.env.example`)
- **Required:** `DATABASE_URL`, `SESSION_SECRET` (32+ characters).
- **Server:** `API_PORT` (4000), `ALLOWED_ORIGINS` (comma-separated).
- **Revalidation hook:** `WEB_REVALIDATE_URL`, `REVALIDATE_SECRET`.
- **Proxies:** `TRUSTED_PROXY_HOPS` (1). The client IP is read that many entries from the right of `X-Forwarded-For`.
- **Cookies:** `COOKIE_SECURE`.
- **Storage:**
  - `STORAGE_DRIVER` is `local` or `supabase`.
  - `local` uses `STORAGE_DIR` and `MEDIA_PUBLIC_BASE`.
  - `supabase` uses `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_STORAGE_BUCKET`, and needs a public bucket.
  - Switching drivers is an env change only.
- **Limits and seed:** `FORM_RATE_LIMIT` (10), `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `TEST_DATABASE_URL`.

All tables are in the Postgres schema `app`, not `public`, with row-level security enabled and no policies. On Supabase this keeps the Data API (publishable key) from reaching them. The API connects as the owner.
