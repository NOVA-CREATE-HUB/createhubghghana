import { existsSync, mkdirSync, openSync, closeSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, request as playwrightRequest, type Locator, type Page, type TestInfo } from "@playwright/test";

/**
 * Helpers shared by the public e2e specs.
 *
 * Submissions are confirmed through the admin API with the demo *editor*
 * account (never the admin). Login is rate limited (5 per email per 15 min),
 * so sign-in happens once: the first worker takes a lock file, signs in and
 * writes the cookie; the others wait for it and reuse it. The cookie is kept
 * between runs and replaced when the API says it has expired.
 */

const ROOT = path.resolve(__dirname, "../..");
// Outside test-results/, which other Playwright runs clean while this one runs.
const STATE_DIR = path.join(os.tmpdir(), "create-hub-e2e");
const SESSION_FILE = path.join(STATE_DIR, ".editor-session.json");
const LOCK_FILE = path.join(STATE_DIR, ".editor-session.lock");

export const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";

/** A unique, obviously fake address so each test can find its own submission. */
export function uniqueEmail(testInfo: TestInfo, form: string) {
  const project = testInfo.project.name.replace(/[^a-z0-9]/gi, "");
  const rand = Math.random().toString(36).slice(2, 8);
  return `e2e-${form}-${project}-${Date.now().toString(36)}${rand}@example.org`.toLowerCase();
}

function editorCredentials() {
  if (process.env.E2E_EDITOR_EMAIL && process.env.E2E_EDITOR_PASSWORD) {
    return { email: process.env.E2E_EDITOR_EMAIL, password: process.env.E2E_EDITOR_PASSWORD };
  }
  const file = path.join(ROOT, "apps/api/storage/seed-credentials.txt");
  const line = readFileSync(file, "utf8")
    .split("\n")
    .find((l) => l.startsWith("editor\t"));
  if (!line) throw new Error("No editor account in apps/api/storage/seed-credentials.txt; set E2E_EDITOR_EMAIL and E2E_EDITOR_PASSWORD");
  const [, email, password] = line.split("\t");
  return { email: email.trim(), password: password.trim() };
}

async function login(): Promise<string> {
  const ctx = await playwrightRequest.newContext({ baseURL: BASE_URL });
  try {
    const res = await ctx.post("/api/v1/auth/login", {
      data: editorCredentials(),
      headers: { Origin: BASE_URL, "Content-Type": "application/json" },
    });
    if (!res.ok()) throw new Error(`Editor login failed with ${res.status()}`);
    const cookie = (await ctx.storageState()).cookies.find((c) => c.name === "chg_session");
    if (!cookie) throw new Error("Editor login set no session cookie");
    return cookie.value;
  } finally {
    await ctx.dispose();
  }
}

let session: Promise<string> | null = null;

async function readOrCreateSession(): Promise<string> {
  mkdirSync(STATE_DIR, { recursive: true });
  if (existsSync(SESSION_FILE)) return JSON.parse(readFileSync(SESSION_FILE, "utf8")).value;
  // A lock left by a crashed run would block every worker; drop it after 30 s.
  if (existsSync(LOCK_FILE) && Date.now() - statSync(LOCK_FILE).mtimeMs > 30_000) rmSync(LOCK_FILE, { force: true });
  let owner = false;
  try {
    closeSync(openSync(LOCK_FILE, "wx"));
    owner = true;
  } catch {
    // Another worker is signing in.
  }
  if (owner) {
    const value = await login();
    writeFileSync(SESSION_FILE, JSON.stringify({ value }));
    return value;
  }
  for (let i = 0; i < 100; i++) {
    if (existsSync(SESSION_FILE)) return JSON.parse(readFileSync(SESSION_FILE, "utf8")).value;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("Timed out waiting for the editor session");
}

type Submission = { id: string; type: string; status: string; name: string; email: string };

/** Polls the admin inbox until the submission with this email shows up. */
export async function expectSubmission(type: string, email: string): Promise<Submission> {
  session ??= readOrCreateSession();
  let value = await session;
  const probe = await playwrightRequest.newContext({ baseURL: BASE_URL, extraHTTPHeaders: { Cookie: `chg_session=${value}` } });
  const me = await probe.get("/api/v1/auth/me");
  await probe.dispose();
  if (me.status() === 401) {
    rmSync(SESSION_FILE, { force: true });
    rmSync(LOCK_FILE, { force: true });
    session = readOrCreateSession();
    value = await session;
  }
  const ctx = await playwrightRequest.newContext({
    baseURL: BASE_URL,
    extraHTTPHeaders: { Cookie: `chg_session=${value}` },
  });
  try {
    let found: Submission | undefined;
    await expect
      .poll(
        async () => {
          const res = await ctx.get(`/api/v1/admin/submissions?type=${type}&q=${encodeURIComponent(email)}`);
          expect(res.status(), "admin submissions API").toBe(200);
          const body = (await res.json()) as { items: Submission[] };
          found = body.items.find((s) => s.email === email);
          return Boolean(found);
        },
        { message: `${type} submission for ${email} in the admin inbox`, timeout: 10_000 },
      )
      .toBe(true);
    expect(found!.type).toBe(type);
    return found!;
  } finally {
    await ctx.dispose();
  }
}

/** True when the layout shows the desktop navigation (Tailwind lg). */
export function isDesktop(page: Page) {
  return (page.viewportSize()?.width ?? 0) >= 1024;
}

/** The form inside a section or landmark, by the section's id. */
export function formIn(page: Page, sectionId: string): Locator {
  return page.locator(`#${sectionId} form`).first();
}

/** Matches a field's label exactly, with or without the "(required)" marker. */
export function labelled(label: string | RegExp): RegExp {
  if (label instanceof RegExp) return label;
  return new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( \\(required\\))?$`);
}

/** Ticks a checkbox or radio by its label. */
export async function tick(scope: Locator, label: string | RegExp) {
  const box = scope.getByLabel(labelled(label));
  await box.check();
  await expect(box).toBeChecked();
}

export const CONSENT = /CREATE Hub Ghana can store these details/;

export async function expectSuccess(scope: Locator, title: string | RegExp) {
  const status = scope.getByRole("status");
  await expect(status).toBeVisible({ timeout: 15_000 });
  await expect(status.getByRole("heading", { name: title })).toBeFocused();
}

export async function expectErrorSummary(form: Locator, invalidFields: Locator[]) {
  const alert = form.getByRole("alert");
  await expect(alert).toBeVisible();
  await expect(alert).toContainText("There is a problem");
  await expect(alert).toBeFocused();
  for (const field of invalidFields) await expect(field).toHaveAttribute("aria-invalid", "true");
}
