/**
 * Idempotent seed: safe to re-run. Existing users, media, content and singletons
 * are left alone (so CMS edits survive); only missing rows are created.
 * Demo account passwords go to storage/seed-credentials.txt, never stdout.
 */
import {
  CONTENT_TYPE_LABELS,
  contentSchema,
  singletonSchema,
  slugify,
  type ContentType,
  type SingletonKey,
  type SubmissionType,
} from "@create/contract";
import { and, eq } from "drizzle-orm";
import { existsSync } from "node:fs";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hashPassword } from "../src/auth/password";
import { closeDb, db } from "../src/db/client";
import { contentItems, formSubmissions, media, revisions, singletons, users } from "../src/db/schema";
import { env } from "../src/env";
import { randomToken } from "../src/lib/crypto";
import { storeUpload } from "../src/services/media";
import { COURSES, EVENTS, POSTS, SAMPLE_SUBMISSIONS, TESTIMONIALS, TOUR_STOPS } from "./seed/demo";
import { PARTNER_NOTE, PARTNERS } from "./seed/partners";
import { simplePdf } from "./seed/pdf";
import { PROGRAMMES } from "./seed/programmes";
import { homepage, NAVIGATION, pages, siteSettings } from "./seed/site";
import { HOME_STATS, PROGRAMME_STATS, STAT_SOURCE } from "./seed/stats";

type Json = Record<string, unknown>;

const here = path.dirname(fileURLToPath(import.meta.url));
const ASSETS =
  process.env.SEED_ASSETS_DIR ??
  [path.resolve(here, "../../../seed-assets"), path.resolve(here, "../../seed-assets")].find((p) => existsSync(p)) ??
  "seed-assets";
const CREDENTIALS_FILE = path.resolve(env().STORAGE_DIR, "seed-credentials.txt");

const created: Record<string, number> = {};
const count = (what: string) => {
  created[what] = (created[what] ?? 0) + 1;
};

// ---------- users ----------

async function ensureUser(email: string, name: string, role: "admin" | "editor" | "contributor" | "viewer", password: string) {
  const normalised = email.trim().toLowerCase();
  const [existing] = await db().select().from(users).where(eq(users.email, normalised)).limit(1);
  if (existing) return { user: existing, isNew: false };
  const [user] = await db()
    .insert(users)
    .values({ email: normalised, name, role, passwordHash: await hashPassword(password) })
    .returning();
  count("users");
  return { user, isNew: true };
}

async function seedUsers() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to seed the admin account");
  const { user: admin } = await ensureUser(email, "Site admin", "admin", password);

  const demoAccounts = [
    { email: "editor@example.org", name: "Demo editor", role: "editor" as const },
    { email: "contributor@example.org", name: "Demo contributor", role: "contributor" as const },
    { email: "viewer@example.org", name: "Demo viewer", role: "viewer" as const },
  ];
  const lines: string[] = [];
  for (const account of demoAccounts) {
    const demoPassword = randomToken(15);
    const { isNew } = await ensureUser(account.email, account.name, account.role, demoPassword);
    if (isNew) lines.push(`${account.role}\t${account.email}\t${demoPassword}`);
  }
  if (lines.length) {
    await mkdir(path.dirname(CREDENTIALS_FILE), { recursive: true });
    const header = `# Demo CMS accounts created ${new Date().toISOString()} (role, email, password). Keep private.\n`;
    await appendFile(CREDENTIALS_FILE, header + lines.join("\n") + "\n", { mode: 0o600 });
  }
  return admin;
}

// ---------- media ----------

async function ensureMedia(folder: string, file: string, alt: string, createdBy: string): Promise<string | null> {
  const [existing] = await db()
    .select({ id: media.id })
    .from(media)
    .where(and(eq(media.folder, folder), eq(media.originalFilename, file)))
    .limit(1);
  if (existing) return existing.id;
  const full = path.join(ASSETS, folder === "partners" ? "partners" : "", file);
  if (!existsSync(full)) return null;
  const row = await storeUpload(
    { bytes: new Uint8Array(await readFile(full)), filename: file, alt, folder, credit: "CREATE Hub Ghana website" },
    createdBy,
  );
  count("media");
  return row.id;
}

// ---------- content ----------

interface SeedItem {
  slug: string;
  draft: Json;
  isDemo?: boolean;
  sortOrder?: number;
  publishedAt?: Date;
}

async function ensureContent(type: ContentType, item: SeedItem, createdBy: string): Promise<string> {
  const [existing] = await db()
    .select({ id: contentItems.id })
    .from(contentItems)
    .where(and(eq(contentItems.type, type), eq(contentItems.slug, item.slug)))
    .limit(1);
  if (existing) return existing.id;

  const parsed = contentSchema(type, "publish").safeParse(item.draft);
  if (!parsed.success) {
    throw new Error(`Seed ${CONTENT_TYPE_LABELS[type].singular} "${item.slug}" is invalid: ${parsed.error.message}`);
  }
  const data = parsed.data as Json;
  const publishedAt = item.publishedAt ?? new Date();
  const id = await db().transaction(async (tx) => {
    const [row] = await tx
      .insert(contentItems)
      .values({
        type,
        slug: item.slug,
        title: String(data.title),
        status: "published",
        isDemo: item.isDemo ?? false,
        sortOrder: item.sortOrder ?? 0,
        draft: data,
        published: data,
        publishedAt,
        createdBy,
        updatedBy: createdBy,
      })
      .returning({ id: contentItems.id });
    await tx.insert(revisions).values({ contentId: row.id, slug: item.slug, payload: data, note: "Seeded", createdBy });
    return row.id;
  });
  count(type);
  return id;
}

async function ensureSingleton(key: SingletonKey, draft: Json, updatedBy: string): Promise<void> {
  const [existing] = await db().select({ key: singletons.key }).from(singletons).where(eq(singletons.key, key)).limit(1);
  if (existing) return;
  const data = singletonSchema(key, "publish").parse(draft) as Json;
  await db().transaction(async (tx) => {
    await tx
      .insert(singletons)
      .values({ key, status: "published", draft: data, published: data, publishedAt: new Date(), updatedBy });
    await tx.insert(revisions).values({ singletonKey: key, payload: data, note: "Seeded", createdBy: updatedBy });
  });
  count("singletons");
}

// ---------- sections ----------

async function seedProgrammesAndStats(adminId: string) {
  const programmeIds: Record<string, string> = {};
  for (const [i, p] of PROGRAMMES.entries()) {
    programmeIds[p.slug] = await ensureContent("programme", { ...p, sortOrder: i }, adminId);
  }
  const statDraft = (title: string, value: number, suffix: string, programmeId: string | null) => ({
    title,
    value,
    suffix,
    source: STAT_SOURCE,
    sourceUrl: "https://www.createhubghana.org/",
    verified: false,
    programmeId,
  });
  const homeStatIds: string[] = [];
  for (const [i, s] of HOME_STATS.entries()) {
    homeStatIds.push(await ensureContent("impact_stat", { slug: s.slug, sortOrder: i, draft: statDraft(s.title, s.value, s.suffix, null) }, adminId));
  }
  const byProgramme: Record<string, string[]> = {};
  for (const [i, s] of PROGRAMME_STATS.entries()) {
    const id = await ensureContent(
      "impact_stat",
      { slug: s.slug, sortOrder: HOME_STATS.length + i, draft: statDraft(s.title, s.value, "", programmeIds[s.programme]) },
      adminId,
    );
    byProgramme[s.programme] = [...(byProgramme[s.programme] ?? []), id];
  }
  // Link programme stats onto programmes that were created in this run (and have none yet).
  for (const [slug, statIds] of Object.entries(byProgramme)) {
    const [row] = await db().select().from(contentItems).where(eq(contentItems.id, programmeIds[slug])).limit(1);
    if (row && Array.isArray(row.draft.impactStatIds) && row.draft.impactStatIds.length === 0) {
      const next = { ...row.draft, impactStatIds: statIds };
      await db().update(contentItems).set({ draft: next, published: next }).where(eq(contentItems.id, row.id));
    }
  }
  return { programmeIds, homeStatIds };
}

async function seedPartners(adminId: string) {
  for (const [i, p] of PARTNERS.entries()) {
    const logoMediaId = p.logo ? await ensureMedia("partners", p.logo, `${p.name} logo`, adminId) : null;
    await ensureContent(
      "partner",
      { slug: slugify(p.name), sortOrder: i, draft: { title: p.name, tier: "partner", approved: false, description: PARTNER_NOTE, logoMediaId } },
      adminId,
    );
  }
}

async function seedDemoContent(adminId: string, programmeIds: Record<string, string>) {
  for (const [i, stop] of TOUR_STOPS.entries()) {
    await ensureContent(
      "tour_stop",
      {
        slug: `sample-${slugify(stop.town)}`,
        isDemo: true,
        sortOrder: i,
        draft: {
          title: `Sample school, ${stop.town}`,
          ...stop,
          verified: false,
          notes: "Sample tour stop to show the map. Replace it with a real visit.",
          programmeId: programmeIds.chsset,
        },
      },
      adminId,
    );
  }
  const eventIds: string[] = [];
  for (const e of EVENTS) {
    eventIds.push(await ensureContent("event", { slug: e.slug, isDemo: true, draft: { ...e.draft, programmeId: programmeIds[e.programme] } }, adminId));
  }
  for (const p of POSTS) {
    await ensureContent(
      "post",
      {
        slug: slugify(p.title),
        isDemo: true,
        publishedAt: new Date(Date.now() - p.daysAgo * 86_400_000),
        draft: { title: p.title, summary: p.summary, body: p.body, category: p.category, author: "CREATE Hub Ghana" },
      },
      adminId,
    );
  }
  for (const c of COURSES) {
    await ensureContent(
      "resource",
      { slug: slugify(c.title), isDemo: true, draft: { title: c.title, summary: c.summary, resourceType: "course", coreAreas: c.coreAreas, audiences: ["students"] } },
      adminId,
    );
  }
  for (const t of TESTIMONIALS) {
    await ensureContent("story", { slug: t.slug, isDemo: true, draft: { ...t.draft, programmeId: programmeIds[t.programme] ?? null } }, adminId);
  }
  await seedSampleReport(adminId, programmeIds.chsset);
  return eventIds;
}

const REPORT_FILE = "sample-report.pdf";

async function seedSampleReport(adminId: string, programmeId: string) {
  const [existing] = await db()
    .select({ id: media.id })
    .from(media)
    .where(and(eq(media.folder, "reports"), eq(media.originalFilename, REPORT_FILE)))
    .limit(1);
  let fileMediaId = existing?.id;
  if (!fileMediaId) {
    const pdf = simplePdf([
      "Sample report",
      "This is sample content from the CREATE Hub Ghana CMS seed.",
      "It shows how project and impact reports appear on the site.",
      "Real reports will be uploaded by the CREATE Hub Ghana team.",
    ]);
    const row = await storeUpload({ bytes: pdf, filename: REPORT_FILE, folder: "reports", alt: "Sample report (PDF)", isDemo: true }, adminId);
    fileMediaId = row.id;
    count("media");
  }
  await ensureContent(
    "report",
    {
      slug: "sample-impact-report",
      isDemo: true,
      draft: {
        title: "Sample impact report",
        summary: "A sample PDF showing how reports appear. It contains no real figures.",
        period: "Sample",
        fileMediaId,
        programmeId,
      },
    },
    adminId,
  );
}

async function seedSubmissions() {
  const [existing] = await db().select({ id: formSubmissions.id }).from(formSubmissions).where(eq(formSubmissions.isDemo, true)).limit(1);
  if (existing) return;
  for (const s of SAMPLE_SUBMISSIONS) {
    await db()
      .insert(formSubmissions)
      .values({ type: s.type as SubmissionType, payload: { ...s.payload }, isDemo: true, userAgent: "seed" });
    count("submissions");
  }
}

async function main() {
  const admin = await seedUsers();
  const logoId = await ensureMedia("branding", "create-hub-ghana-logo.png", "CREATE Hub Ghana logo", admin.id);
  const { programmeIds, homeStatIds } = await seedProgrammesAndStats(admin.id);
  await seedPartners(admin.id);
  const eventIds = await seedDemoContent(admin.id, programmeIds);
  for (const [i, page] of pages(homeStatIds).entries()) {
    await ensureContent("page", { ...page, sortOrder: i }, admin.id);
  }
  await ensureSingleton(
    "homepage",
    homepage({
      programmes: ["chsset", "stemeep", "rau-pam", "ghana-investment-tour"].map((s) => programmeIds[s]),
      stats: homeStatIds,
      events: eventIds,
      heroMediaId: null,
    }),
    admin.id,
  );
  await ensureSingleton("navigation", NAVIGATION, admin.id);
  await ensureSingleton("site_settings", siteSettings(logoId), admin.id);
  await seedSubmissions();

  const summary = Object.entries(created)
    .map(([k, v]) => `${v} ${k}`)
    .join(", ");
  console.log(`Seed complete. Created: ${summary || "nothing (already seeded)"}.`);
  if (created.users) console.log(`New demo account passwords were written to ${path.relative(process.cwd(), CREDENTIALS_FILE)}.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
