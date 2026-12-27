import type { ContentStatus } from "@create/contract";
import { inArray } from "drizzle-orm";
import type { ZodType } from "zod";
import { db } from "../db/client";
import { contentItems, users } from "../db/schema";
import { sameJson } from "../lib/canonical";
import { ApiError, validationError } from "../lib/errors";
import { existingMediaIds } from "./media";
import { collectRefs, uniqueIds } from "./refs";

type Json = Record<string, unknown>;

export { sameJson } from "../lib/canonical";

export function statusAfterDraftSave(current: ContentStatus, draft: Json, published: Json | null): ContentStatus {
  if (current === "archived") return "archived";
  if (!published) return "draft";
  return sameJson(draft, published) ? "published" : "changed";
}

export function parseExpected(value: string): Date {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError("BAD_REQUEST", "expectedUpdatedAt must be an ISO date-time", { expectedUpdatedAt: "Invalid date" });
  }
  return date;
}

export function conflict(updatedAt: Date, updatedBy: { id: string; name: string } | null): ApiError {
  return new ApiError(
    "CONFLICT",
    updatedBy
      ? `${updatedBy.name} saved a newer version. Reload to see their changes before editing.`
      : "A newer version was saved. Reload to see it before editing.",
    undefined,
    { updatedAt: updatedAt.toISOString(), updatedBy },
  );
}

/** Validates a payload with a zod schema, then checks every referenced media id exists. */
export async function validatePayload(schema: ZodType, input: unknown, message?: string): Promise<Json> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw validationError(parsed.error, message);
  const data = parsed.data as Json;
  const refs = collectRefs(data, "media");
  const found = await existingMediaIds(uniqueIds(refs));
  const missing = refs.filter((r) => !found.has(r.id));
  if (missing.length) {
    throw new ApiError(
      "VALIDATION",
      message ?? "Some fields need attention",
      Object.fromEntries(missing.map((r) => [r.path, "That file no longer exists in the media library"])),
    );
  }
  return data;
}

/** On publish, every content reference must point at an existing item. */
export async function assertContentRefs(data: Json): Promise<void> {
  const refs = collectRefs(data, "content");
  const ids = uniqueIds(refs);
  if (ids.length === 0) return;
  const rows = await db().select({ id: contentItems.id }).from(contentItems).where(inArray(contentItems.id, ids));
  const found = new Set(rows.map((r) => r.id));
  const missing = refs.filter((r) => !found.has(r.id));
  if (missing.length) {
    throw new ApiError(
      "VALIDATION",
      "Some linked items no longer exist",
      Object.fromEntries(missing.map((r) => [r.path, "This linked item was deleted"])),
    );
  }
}

export async function actorNames(ids: (string | null)[]): Promise<Map<string, { id: string; name: string }>> {
  const unique = [...new Set(ids.filter((v): v is string => !!v))];
  if (unique.length === 0) return new Map();
  const rows = await db().select({ id: users.id, name: users.name }).from(users).where(inArray(users.id, unique));
  return new Map(rows.map((r) => [r.id, r]));
}

/** Postgres unique-violation (e.g. duplicate slug). */
export function isUniqueViolation(error: unknown): boolean {
  const code = (error as { code?: string; cause?: { code?: string } }).code ?? (error as { cause?: { code?: string } }).cause?.code;
  return code === "23505";
}
