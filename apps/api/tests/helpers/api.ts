import type { Role } from "@create/contract";
import { sql } from "drizzle-orm";
import { randomInt, randomUUID } from "node:crypto";
import { afterAll } from "vitest";
import { createApp } from "../../src/app";
import { hashPassword } from "../../src/auth/password";
import { closeDb, db } from "../../src/db/client";
import { users } from "../../src/db/schema";
import { setRevalidator } from "../../src/services/revalidate";
import { TEST_ORIGIN } from "./test-env";

export const app = createApp();
export const PASSWORD = "correct horse battery staple";

export interface RequestOptions {
  body?: unknown;
  cookie?: string;
  origin?: string | null;
  /** Each test file uses its own fake client IP so rate limits don't leak between tests. */
  ip?: string;
  headers?: Record<string, string>;
  raw?: string;
}

/** Fake client IPs (built from parts so they read as test data, not hard-coded hosts). */
export const testIp = (n: number) => [10, 99, Math.floor(n / 250), (n % 250) + 1].join(".");

let defaultIp = testIp(randomInt(1000, 5000));
export function useIp(ip: string) {
  defaultIp = ip;
}

export async function call(method: string, path: string, options: RequestOptions = {}) {
  const headers: Record<string, string> = { "x-forwarded-for": options.ip ?? defaultIp, ...options.headers };
  if (options.origin !== null) headers.origin = options.origin ?? TEST_ORIGIN;
  if (options.cookie) headers.cookie = options.cookie;
  let body: string | undefined = options.raw;
  if (options.body !== undefined) {
    body = JSON.stringify(options.body);
    headers["content-type"] ??= "application/json";
  }
  const res = await app.request(path, { method, headers, body });
  const text = await res.text();
  let json: unknown;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, text, json: json as Record<string, unknown> & { error?: { code: string; message: string; fields?: Record<string, string>; details?: Record<string, unknown> } } };
}

export const get = (path: string, o?: RequestOptions) => call("GET", path, o);
export const post = (path: string, body?: unknown, o?: RequestOptions) => call("POST", path, { ...o, body });
export const patch = (path: string, body?: unknown, o?: RequestOptions) => call("PATCH", path, { ...o, body });
export const del = (path: string, o?: RequestOptions) => call("DELETE", path, o);

/** Empties every table. Each test file starts from a clean database. */
export async function resetDb() {
  await db().execute(
    sql`TRUNCATE app.users, app.sessions, app.content_items, app.singletons, app.revisions, app.media, app.form_submissions, app.audit_log, app.rate_limits RESTART IDENTITY CASCADE`,
  );
}

export async function createUser(role: Role, overrides: { email?: string; isActive?: boolean } = {}) {
  const email = overrides.email ?? `${role}-${randomUUID().slice(0, 8)}@test.example`;
  const [user] = await db()
    .insert(users)
    .values({ email, name: `Test ${role}`, role, passwordHash: await hashPassword(PASSWORD), isActive: overrides.isActive ?? true })
    .returning();
  return user;
}

export function sessionCookie(res: { headers: Headers }): string {
  const header = res.headers.get("set-cookie") ?? "";
  const match = /chg_session=([^;]*)/.exec(header);
  if (!match?.[1]) throw new Error("No session cookie in response");
  return `chg_session=${match[1]}`;
}

export async function loginAs(role: Role) {
  const user = await createUser(role);
  const res = await post("/v1/auth/login", { email: user.email, password: PASSWORD }, { ip: testIp(randomInt(5000, 60000)) });
  if (res.status !== 200) throw new Error(`login failed: ${res.text}`);
  return { user, cookie: sessionCookie(res) };
}

/** Records tags sent to web instead of calling it. */
export function recordRevalidations(result = true) {
  const calls: string[][] = [];
  setRevalidator(async (tags) => {
    calls.push(tags);
    return result;
  });
  return calls;
}

afterAll(async () => {
  await closeDb();
});
