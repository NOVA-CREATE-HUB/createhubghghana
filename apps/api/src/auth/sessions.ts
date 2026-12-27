import { and, eq, gt, lt } from "drizzle-orm";
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { db } from "../db/client";
import { sessions, users } from "../db/schema";
import { env, isProduction } from "../env";
import type { AuthUser } from "../lib/context";
import { randomToken, sha256 } from "../lib/crypto";

export const SESSION_COOKIE = "chg_session";
const IDLE_MS = 7 * 24 * 60 * 60 * 1000;
/** Only touch the row (and re-issue the cookie) once an hour, not on every request. */
const SLIDE_AFTER_MS = 60 * 60 * 1000;

function cookieSecure(): boolean {
  return env().COOKIE_SECURE ?? isProduction();
}

function writeCookie(c: Context, token: string): void {
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "Lax",
    secure: cookieSecure(),
    path: "/",
    maxAge: IDLE_MS / 1000,
  });
}

export function clearSessionCookie(c: Context): void {
  deleteCookie(c, SESSION_COOKIE, { path: "/", secure: cookieSecure(), httpOnly: true, sameSite: "Lax" });
}

export async function createSession(
  c: Context,
  userId: string,
  meta: { ipHash: string; userAgent: string },
): Promise<void> {
  const token = randomToken(32);
  await db()
    .insert(sessions)
    .values({
      tokenHash: sha256(token),
      userId,
      expiresAt: new Date(Date.now() + IDLE_MS),
      ipHash: meta.ipHash,
      userAgent: meta.userAgent,
    });
  writeCookie(c, token);
}

/** Resolves the cookie to an active user, sliding the idle expiry. Returns null for anything invalid. */
export async function readSession(c: Context): Promise<AuthUser | null> {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token || token.length > 200) return null;
  const now = new Date();
  const [row] = await db()
    .select({
      sessionId: sessions.id,
      lastSeenAt: sessions.lastSeenAt,
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      isActive: users.isActive,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, now)))
    .limit(1);
  if (!row?.isActive) return null;

  if (now.getTime() - row.lastSeenAt.getTime() > SLIDE_AFTER_MS) {
    await db()
      .update(sessions)
      .set({ lastSeenAt: now, expiresAt: new Date(now.getTime() + IDLE_MS) })
      .where(eq(sessions.id, row.sessionId));
    writeCookie(c, token);
  }
  return { id: row.id, email: row.email, name: row.name, role: row.role, sessionId: row.sessionId };
}

export async function revokeSession(sessionId: string): Promise<void> {
  await db().delete(sessions).where(eq(sessions.id, sessionId));
}

export async function revokeAllSessions(userId: string): Promise<void> {
  await db().delete(sessions).where(eq(sessions.userId, userId));
}

export async function pruneExpiredSessions(): Promise<void> {
  await db().delete(sessions).where(lt(sessions.expiresAt, new Date()));
}
