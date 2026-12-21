import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { request as playwrightRequest, test, type APIRequestContext, type Browser, type BrowserContext, type TestInfo } from "@playwright/test";

/**
 * Helpers for the CMS specs.
 *
 * Credentials are read at run time from the git-ignored seed files (or env
 * vars) and never printed. Sign-in is rate limited per address and per IP,
 * so each role signs in once and every worker reuses the cookie, which is
 * cached under node_modules/.cache/cms-e2e/ and checked before reuse.
 */

export type Role = "admin" | "editor" | "contributor" | "viewer";

const ROOT = path.resolve(__dirname, "../..");
// Not test-results/: Playwright empties that at the start of every run, and
// signing in again each run soon hits the per-IP sign-in limit.
const STATE_DIR = path.join(ROOT, "node_modules/.cache/cms-e2e");
export const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const COOKIE = "chg_session";

function readEnvFile(file: string): Record<string, string> {
  if (!existsSync(file)) return {};
  const out: Record<string, string> = {};
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

export function credentials(role: Role): { email: string; password: string } {
  const upper = role.toUpperCase();
  const fromEnv = { email: process.env[`E2E_${upper}_EMAIL`], password: process.env[`E2E_${upper}_PASSWORD`] };
  if (fromEnv.email && fromEnv.password) return { email: fromEnv.email, password: fromEnv.password };
  if (role === "admin") {
    const env = readEnvFile(path.join(ROOT, "apps/api/.env.local"));
    if (!env.SEED_ADMIN_EMAIL || !env.SEED_ADMIN_PASSWORD) throw new Error("No admin account: set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD");
    return { email: env.SEED_ADMIN_EMAIL, password: env.SEED_ADMIN_PASSWORD };
  }
  const line = readFileSync(path.join(ROOT, "apps/api/storage/seed-credentials.txt"), "utf8")
    .split("\n")
    .find((l) => l.startsWith(`${role}\t`));
  if (!line) throw new Error(`No ${role} account in apps/api/storage/seed-credentials.txt`);
  const [, email, password] = line.split("\t");
  return { email: email.trim(), password: password.trim() };
}

async function stillValid(value: string): Promise<boolean> {
  const ctx = await playwrightRequest.newContext({ baseURL: BASE_URL, extraHTTPHeaders: { Cookie: `${COOKIE}=${value}` } });
  try {
    return (await ctx.get("/api/v1/auth/me")).ok();
  } finally {
    await ctx.dispose();
  }
}

async function signIn(role: Role): Promise<string> {
  const ctx = await playwrightRequest.newContext({ baseURL: BASE_URL });
  try {
    const res = await ctx.post("/api/v1/auth/login", {
      data: credentials(role),
      headers: { Origin: BASE_URL, "Content-Type": "application/json" },
    });
    if (!res.ok()) throw new Error(`${role} sign-in failed with ${res.status()}`);
    const cookie = (await ctx.storageState()).cookies.find((c) => c.name === COOKIE);
    if (!cookie) throw new Error(`${role} sign-in set no session cookie`);
    return cookie.value;
  } finally {
    await ctx.dispose();
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const memo = new Map<Role, Promise<string>>();

async function readOrCreate(role: Role): Promise<string> {
  mkdirSync(STATE_DIR, { recursive: true });
  const file = path.join(STATE_DIR, `.cms-${role}-session`);
  const lock = `${file}.lock`;
  for (let attempt = 0; attempt < 120; attempt++) {
    if (existsSync(file)) {
      const value = readFileSync(file, "utf8").trim();
      if (value && (await stillValid(value))) return value;
    }
    let fd: number | null = null;
    try {
      fd = openSync(lock, "wx");
    } catch {
      await sleep(250);
      continue;
    }
    try {
      const value = await signIn(role);
      writeFileSync(file, value, { mode: 0o600 });
      return value;
    } finally {
      closeSync(fd);
      rmSync(lock, { force: true });
    }
  }
  throw new Error(`Timed out waiting for the ${role} session`);
}

/** The session cookie value for a role, shared by every worker in the run. */
export function sessionFor(role: Role): Promise<string> {
  let p = memo.get(role);
  if (!p) {
    p = readOrCreate(role);
    memo.set(role, p);
  }
  return p;
}

/** Give a browser context a signed-in role. */
export async function signInContext(context: BrowserContext, role: Role) {
  await context.addCookies([{ name: COOKIE, value: await sessionFor(role), url: BASE_URL, httpOnly: true, sameSite: "Lax" }]);
}

/** An API client signed in as a role, for set-up and clean-up. */
export async function apiAs(role: Role): Promise<APIRequestContext> {
  return playwrightRequest.newContext({
    baseURL: BASE_URL,
    extraHTTPHeaders: { Cookie: `${COOKIE}=${await sessionFor(role)}`, Origin: BASE_URL },
  });
}

/** A context with no cookies at all: what a visitor sees (no draft mode). */
export async function visitorContext(browser: Browser, testInfo: TestInfo): Promise<BrowserContext> {
  return browser.newContext({ ...testInfo.project.use, baseURL: BASE_URL, storageState: { cookies: [], origins: [] } });
}

/** A unique, recognisable title so parallel projects never collide. */
export function uniqueTitle(testInfo: TestInfo, what: string) {
  const project = testInfo.project.name.replace(/[^a-z0-9]/gi, "");
  return `E2E ${what} ${project} ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Call first in a test: run it only on the named projects (the config runs every e2e project). */
export function onlyOn(testInfo: TestInfo, ...projects: string[]) {
  test.skip(!projects.includes(testInfo.project.name), `Runs on ${projects.join(" and ")} only`);
}

export const DESKTOP = "e2e-desktop";
export const PHONE = "e2e-phone-android";

export async function createProgramme(role: Role, title: string, summary?: string) {
  const api = await apiAs(role);
  try {
    const res = await api.post("/api/v1/admin/content/programme", { data: { title, isDemo: true } });
    if (!res.ok()) throw new Error(`Couldn't create a programme: ${res.status()}`);
    const item = (await res.json()) as { id: string; slug: string; updatedAt: string; draft: Record<string, unknown> };
    if (summary) {
      const saved = await api.patch(`/api/v1/admin/content/programme/${item.id}`, {
        data: { expectedUpdatedAt: item.updatedAt, draft: { ...item.draft, summary } },
      });
      if (!saved.ok()) throw new Error(`Couldn't save the programme: ${saved.status()}`);
    }
    return item;
  } finally {
    await api.dispose();
  }
}

export async function deleteProgramme(id: string) {
  const api = await apiAs("admin");
  try {
    await api.delete(`/api/v1/admin/content/programme/${id}`);
  } finally {
    await api.dispose();
  }
}
