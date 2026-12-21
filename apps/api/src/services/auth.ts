import type { LoginRequest } from "@create/contract";
import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { hashPassword, verifyAgainstDummy, verifyPassword } from "../auth/password";
import { createSession, revokeAllSessions, revokeSession } from "../auth/sessions";
import { db } from "../db/client";
import { users, type UserRow } from "../db/schema";
import type { Actor } from "../lib/context";
import { hmac } from "../lib/crypto";
import { ApiError } from "../lib/errors";
import { audit } from "./audit";
import { enforce, hit, reset } from "./rate-limit";

/** One message for every failure, so responses never reveal whether an account exists. */
export const LOGIN_FAILED = "That email and password don't match an active account.";

const WINDOW = 15 * 60;
const PER_EMAIL = 5;
const PER_IP = 30;
const TOO_MANY = "Too many sign-in attempts. Wait 15 minutes and try again.";

async function credentialsValid(user: UserRow | undefined, password: string): Promise<boolean> {
  if (!user) {
    await verifyAgainstDummy(password);
    return false;
  }
  const ok = await verifyPassword(user.passwordHash, password);
  return ok && user.isActive;
}

export async function login(c: Context, input: LoginRequest, meta: { ipHash: string; userAgent: string }) {
  const emailKey = `login:email:${hmac(input.email)}`;
  const ipKey = `login:ip:${meta.ipHash}`;
  // Count the attempt first so parallel guesses can't race past the limit.
  await enforce({ key: ipKey, limit: PER_IP, windowSeconds: WINDOW }, TOO_MANY);
  await enforce({ key: emailKey, limit: PER_EMAIL, windowSeconds: WINDOW }, TOO_MANY);

  const [user] = await db().select().from(users).where(eq(users.email, input.email)).limit(1);
  if (!(await credentialsValid(user, input.password))) {
    if (user) {
      await audit(null, { action: "auth.login_failed", entityType: "user", entityId: user.id, summary: "Failed sign-in" });
    }
    throw new ApiError("UNAUTHENTICATED", LOGIN_FAILED);
  }

  await reset(emailKey);
  await db().update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await createSession(c, user.id, meta);
  const actor: Actor = {
    user: { id: user.id, email: user.email, name: user.name, role: user.role, sessionId: "" },
    ipHash: meta.ipHash,
  };
  await audit(actor, { action: "auth.login", entityType: "user", entityId: user.id, summary: "Signed in" });
  return actor.user;
}

export async function logout(actor: Actor): Promise<void> {
  await revokeSession(actor.user.sessionId);
  await audit(actor, { action: "auth.logout", entityType: "user", entityId: actor.user.id, summary: "Signed out" });
}

export async function changeOwnPassword(actor: Actor, currentPassword: string, newPassword: string): Promise<void> {
  const limited = await hit({ key: `password:user:${actor.user.id}`, limit: 5, windowSeconds: WINDOW });
  if (!limited.allowed) throw new ApiError("RATE_LIMITED", TOO_MANY);
  const [user] = await db().select().from(users).where(eq(users.id, actor.user.id)).limit(1);
  if (!user || !(await verifyPassword(user.passwordHash, currentPassword))) {
    throw new ApiError("VALIDATION", "Your current password isn't right", { currentPassword: "Your current password isn't right" });
  }
  await db()
    .update(users)
    .set({ passwordHash: await hashPassword(newPassword), updatedAt: new Date() })
    .where(eq(users.id, user.id));
  await revokeAllSessions(user.id);
  await audit(actor, { action: "auth.password_change", entityType: "user", entityId: user.id, summary: "Changed own password" });
}
