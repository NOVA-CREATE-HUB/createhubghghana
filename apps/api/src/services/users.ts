import type { CreateUserRequest, Role, UpdateUserRequest, User } from "@create/contract";
import { and, count, eq, ne } from "drizzle-orm";
import { hashPassword } from "../auth/password";
import { assertCan, CAP } from "../auth/permissions";
import { revokeAllSessions } from "../auth/sessions";
import { db } from "../db/client";
import { users, type UserRow } from "../db/schema";
import type { Actor } from "../lib/context";
import { iso, isoOrNull } from "../lib/dates";
import { ApiError, notFound } from "../lib/errors";
import { audit } from "./audit";
import { isUniqueViolation } from "./drafts";

const USER = "user";

export function toUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    isActive: row.isActive,
    lastLoginAt: isoOrNull(row.lastLoginAt),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

async function findRow(id: string): Promise<UserRow> {
  const [row] = await db().select().from(users).where(eq(users.id, id)).limit(1);
  if (!row) throw notFound("That user");
  return row;
}

export async function listUsers(actor: Actor): Promise<User[]> {
  assertCan(actor.user, CAP.usersManage);
  const rows = await db().select().from(users).orderBy(users.name);
  return rows.map(toUser);
}

export async function createUser(actor: Actor, input: CreateUserRequest): Promise<User> {
  assertCan(actor.user, CAP.usersManage);
  try {
    const [row] = await db()
      .insert(users)
      .values({ email: input.email, name: input.name, role: input.role, passwordHash: await hashPassword(input.password) })
      .returning();
    await audit(actor, { action: "user.create", entityType: USER, entityId: row.id, summary: `Added ${row.name} as ${row.role}` });
    return toUser(row);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError("CONFLICT", "Someone already uses this email address", { email: "Already in use" });
    }
    throw error;
  }
}

async function otherActiveAdmins(excludeId: string): Promise<number> {
  const [{ n }] = await db()
    .select({ n: count() })
    .from(users)
    .where(and(eq(users.role, "admin"), eq(users.isActive, true), ne(users.id, excludeId)));
  return n;
}

/** There must always be at least one active admin. */
async function assertKeepsAnAdmin(row: UserRow, nextRole: Role, nextActive: boolean): Promise<void> {
  const losesAdmin = row.role === "admin" && row.isActive && (nextRole !== "admin" || !nextActive);
  if (losesAdmin && (await otherActiveAdmins(row.id)) === 0) {
    throw new ApiError("CONFLICT", "This is the last active admin. Make someone else an admin first.", { role: "Last admin" });
  }
}

function activeChange(row: UserRow, input: UpdateUserRequest): string {
  if (input.isActive === undefined || input.isActive === row.isActive) return "";
  return input.isActive ? "reactivated" : "deactivated";
}

function describeChanges(row: UserRow, input: UpdateUserRequest): string[] {
  return [
    input.name !== undefined && input.name !== row.name ? "name" : "",
    input.role !== undefined && input.role !== row.role ? `role ${row.role} → ${input.role}` : "",
    activeChange(row, input),
    input.password ? "password reset" : "",
  ].filter(Boolean);
}

export async function updateUser(actor: Actor, id: string, input: UpdateUserRequest): Promise<User> {
  assertCan(actor.user, CAP.usersManage);
  const row = await findRow(id);
  await assertKeepsAnAdmin(row, input.role ?? row.role, input.isActive ?? row.isActive);
  const [updated] = await db()
    .update(users)
    .set({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.role !== undefined ? { role: input.role } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.password ? { passwordHash: await hashPassword(input.password) } : {}),
      updatedAt: new Date(),
    })
    .where(eq(users.id, id))
    .returning();
  if (input.password || input.isActive === false) await revokeAllSessions(id);
  await audit(actor, {
    action: "user.update",
    entityType: USER,
    entityId: id,
    summary: `Updated ${updated.name}: ${describeChanges(row, input).join(", ") || "no changes"}`,
  });
  return toUser(updated);
}

export async function deleteUser(actor: Actor, id: string): Promise<void> {
  assertCan(actor.user, CAP.usersManage);
  if (id === actor.user.id) throw new ApiError("CONFLICT", "You can't delete your own account");
  const row = await findRow(id);
  await assertKeepsAnAdmin(row, "viewer", false);
  await db().delete(users).where(eq(users.id, id));
  await audit(actor, { action: "user.delete", entityType: USER, entityId: id, summary: `Removed ${row.name} (${row.email})` });
}
