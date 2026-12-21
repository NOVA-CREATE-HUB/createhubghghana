import {
  CONTENT_STATUSES,
  CONTENT_TYPES,
  SUBMISSION_TYPES,
  type AuditEntry,
  type ContentType,
  type DashboardResponse,
  type SubmissionType,
} from "@create/contract";
import { and, count, desc, eq, ne, sql } from "drizzle-orm";
import { assertCan, can, CAP } from "../auth/permissions";
import { db } from "../db/client";
import { auditLog, contentItems, formSubmissions, type AuditRow } from "../db/schema";
import type { Actor } from "../lib/context";
import { iso } from "../lib/dates";
import { listSubmissions } from "./submissions";

export function toAuditEntry(row: AuditRow): AuditEntry {
  return {
    id: row.id,
    at: iso(row.at),
    actor: row.actorEmail || row.userId ? { id: row.userId, name: row.actorName, email: row.actorEmail } : null,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    summary: row.summary,
    diff: row.diff,
  };
}

export async function listAudit(
  actor: Actor,
  query: { page: number; pageSize: number; entityType?: string; entityId?: string },
) {
  assertCan(actor.user, CAP.auditRead);
  const filters = [
    query.entityType ? eq(auditLog.entityType, query.entityType) : undefined,
    query.entityId ? eq(auditLog.entityId, query.entityId) : undefined,
  ].filter((f) => f !== undefined);
  const where = filters.length ? and(...filters) : undefined;
  const [rows, [{ total }]] = await Promise.all([
    db()
      .select()
      .from(auditLog)
      .where(where)
      .orderBy(desc(auditLog.at), desc(auditLog.id))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db().select({ total: count() }).from(auditLog).where(where),
  ]);
  return { items: rows.map(toAuditEntry), total, page: query.page, pageSize: query.pageSize };
}

type Counts = DashboardResponse["content"][ContentType];

const zeroByType = () => Object.fromEntries(SUBMISSION_TYPES.map((t) => [t, 0])) as Record<SubmissionType, number>;

export async function dashboard(actor: Actor): Promise<DashboardResponse> {
  assertCan(actor.user, CAP.contentRead);
  const [byStatus, [{ total, fresh }], [{ unverified }], recent, newByTypeRows, [pending]] = await Promise.all([
    db()
      .select({ type: contentItems.type, status: contentItems.status, n: count() })
      .from(contentItems)
      .groupBy(contentItems.type, contentItems.status),
    db()
      .select({ total: count(), fresh: sql<number>`count(*) FILTER (WHERE ${formSubmissions.status} = 'new')`.mapWith(Number) })
      .from(formSubmissions),
    db()
      .select({ unverified: count() })
      .from(contentItems)
      .where(and(eq(contentItems.type, "impact_stat"), sql`coalesce((${contentItems.published}->>'verified')::boolean, false) = false`)),
    can(actor.user, CAP.auditRead)
      ? db().select().from(auditLog).orderBy(desc(auditLog.at), desc(auditLog.id)).limit(10)
      : Promise.resolve([] as AuditRow[]),
    db()
      .select({ type: formSubmissions.type, n: count() })
      .from(formSubmissions)
      .where(eq(formSubmissions.status, "new"))
      .groupBy(formSubmissions.type),
    db()
      .select({
        partners: sql<number>`count(*) FILTER (WHERE ${contentItems.type} = 'partner' AND coalesce((${contentItems.draft}->>'approved')::boolean, false) = false)`.mapWith(Number),
        tourStops: sql<number>`count(*) FILTER (WHERE ${contentItems.type} = 'tour_stop' AND coalesce((${contentItems.draft}->>'verified')::boolean, false) = false)`.mapWith(Number),
      })
      .from(contentItems)
      .where(ne(contentItems.status, "archived")),
  ]);

  const empty = (): Counts => ({ total: 0, ...Object.fromEntries(CONTENT_STATUSES.map((s) => [s, 0])) }) as Counts;
  const content = Object.fromEntries(CONTENT_TYPES.map((t) => [t, empty()])) as Record<ContentType, Counts>;
  for (const row of byStatus) {
    content[row.type][row.status] += row.n;
    content[row.type].total += row.n;
  }
  const submissions = await listSubmissions(actor, { page: 1, pageSize: 5 });
  return {
    content,
    submissions: {
      new: fresh,
      total,
      newByType: { ...zeroByType(), ...Object.fromEntries(newByTypeRows.map((r) => [r.type, r.n])) },
    },
    unverifiedStats: unverified,
    unverifiedTourStops: pending.tourStops,
    partnersPendingApproval: pending.partners,
    recentSubmissions: submissions.items,
    recentActivity: recent.map(toAuditEntry),
  };
}
