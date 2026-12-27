import { db } from "../db/client";
import { auditLog } from "../db/schema";
import { sameJson } from "../lib/canonical";
import type { Actor } from "../lib/context";

export interface AuditEvent {
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  diff?: Record<string, unknown> | null;
}

export async function audit(actor: Actor | null, event: AuditEvent): Promise<void> {
  await db()
    .insert(auditLog)
    .values({
      userId: actor?.user.id ?? null,
      actorName: actor?.user.name ?? "",
      actorEmail: actor?.user.email ?? "",
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId ?? null,
      summary: event.summary.slice(0, 500),
      diff: event.diff ?? null,
      ipHash: actor?.ipHash ?? "",
    });
}

/** Top-level keys whose values differ; enough to say "changed title, sections" without storing content twice. */
export function changedKeys(before: Record<string, unknown> | null, after: Record<string, unknown>): string[] {
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after)]);
  return [...keys].filter((k) => !sameJson(before?.[k], after[k])).sort();
}
