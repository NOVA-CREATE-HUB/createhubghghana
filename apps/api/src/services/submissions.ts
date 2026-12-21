import {
  FORM_FIELD_LABELS,
  FORM_SCHEMAS,
  HONEYPOT_FIELD,
  SUBMISSION_STATUSES,
  SUBMISSION_TYPE_LABELS,
  type SubmissionDetail,
  type SubmissionListQuery,
  type SubmissionStatus,
  type SubmissionSummary,
  type SubmissionType,
} from "@create/contract";
import { and, count, desc, eq, gte, inArray, lt, notInArray, sql, type SQL } from "drizzle-orm";
import { assertCan, CAP } from "../auth/permissions";
import { db } from "../db/client";
import { env } from "../env";
import { contentItems, formSubmissions, type SubmissionRow } from "../db/schema";
import type { Actor } from "../lib/context";

import { iso } from "../lib/dates";
import { ApiError, notFound, validationError } from "../lib/errors";
import { audit } from "./audit";
import { toCsv } from "./csv";
import { actorNames } from "./drafts";
import { enforce } from "./rate-limit";

type Json = Record<string, unknown>;

const SUBMISSION = "submission";

const THANKS: Record<SubmissionType, string> = {
  school_interest: "Thank you. We'll contact your school about next steps.",
  student_application: "Thank you. Your application has been received and we'll be in touch.",
  volunteer: "Thank you for offering your time. We'll get back to you soon.",
  partnership: "Thank you. Our partnerships team will reply to your enquiry.",
  event_registration: "You're registered. We'll send any updates to the contact details you gave.",
  contact: "Thank you. We've received your message and will reply soon.",
};

// ---------- public submission ----------

async function publishedOfType(id: string, type: "programme" | "event") {
  const [row] = await db()
    .select({ id: contentItems.id, published: contentItems.published })
    .from(contentItems)
    .where(and(eq(contentItems.id, id), eq(contentItems.type, type)))
    .limit(1);
  return row?.published ? { id: row.id, data: row.published } : null;
}

async function checkProgramme(id: string | undefined, requireOpen: boolean): Promise<string | null> {
  if (!id) return null;
  const programme = await publishedOfType(id, "programme");
  if (!programme) throw new ApiError("VALIDATION", "Choose a programme from the list", { programmeId: "Choose a programme from the list" });
  const form = programme.data.applicationForm as { enabled?: boolean } | undefined;
  if (requireOpen && !form?.enabled) {
    throw new ApiError("VALIDATION", "Applications for this programme are closed", {
      programmeId: "Applications for this programme are closed",
    });
  }
  return programme.id;
}

async function checkEvent(id: string): Promise<string> {
  const event = await publishedOfType(id, "event");
  const closed = (message: string) => new ApiError("VALIDATION", message, { eventId: message });
  if (!event) throw closed("Choose an event from the list");
  const { registrationOpen, capacity, startsAt } = event.data as { registrationOpen?: boolean; capacity?: number | null; startsAt?: string };
  if (!registrationOpen) throw closed("Registration for this event is closed");
  if (startsAt && new Date(startsAt).getTime() < Date.now()) throw closed("This event has already started");
  if (capacity) {
    const [{ taken }] = await db()
      .select({ taken: count() })
      .from(formSubmissions)
      .where(and(eq(formSubmissions.eventId, id), notInArray(formSubmissions.status, ["declined", "archived"])));
    if (taken >= capacity) throw closed("This event is full");
  }
  return event.id;
}

async function resolveRefs(type: SubmissionType, data: Json): Promise<{ programmeId: string | null; eventId: string | null }> {
  const programmeId = typeof data.programmeId === "string" ? data.programmeId : undefined;
  if (type === "student_application") return { programmeId: await checkProgramme(programmeId, true), eventId: null };
  if (type === "school_interest") return { programmeId: await checkProgramme(programmeId, false), eventId: null };
  if (type === "event_registration") return { programmeId: null, eventId: await checkEvent(String(data.eventId)) };
  return { programmeId: null, eventId: null };
}

export interface SubmitMeta {
  ipHash: string;
  userAgent: string;
}

export async function submitForm(type: SubmissionType, body: unknown, meta: SubmitMeta): Promise<{ ok: true; message: string }> {
  const busy = "Too many submissions from this connection. Please wait a few minutes and try again.";
  await enforce({ key: `form:ip:${meta.ipHash}`, limit: env().FORM_RATE_LIMIT, windowSeconds: 600 }, busy);
  // Backstop if X-Forwarded-For is spoofed to dodge the per-IP limit: cap all forms together.
  await enforce({ key: "form:all", limit: env().FORM_RATE_LIMIT * 30, windowSeconds: 600 }, busy);
  const input = body && typeof body === "object" ? (body as Json) : {};
  // Bots fill every field; people never see this one. Pretend it worked.
  if (typeof input[HONEYPOT_FIELD] === "string" && input[HONEYPOT_FIELD] !== "") {
    return { ok: true, message: THANKS[type] };
  }
  // zod drops unknown keys, so client-sent `status`, `created_by`, `role`… never reach the row.
  const parsed = FORM_SCHEMAS[type].safeParse(input);
  if (!parsed.success) throw validationError(parsed.error, "Please check the highlighted fields");
  const payload: Json = { ...(parsed.data as Json) };
  delete payload[HONEYPOT_FIELD];
  const refs = await resolveRefs(type, payload);
  await db()
    .insert(formSubmissions)
    .values({ type, payload, ...refs, ipHash: meta.ipHash, userAgent: meta.userAgent });
  return { ok: true, message: THANKS[type] };
}

// ---------- admin ----------

function pick(payload: Json, keys: string[]): string {
  for (const key of keys) {
    const value = payload[key];
    if (typeof value === "string" && value) return value;
  }
  return "";
}

type Titles = Map<string, string>;

function toSummary(row: SubmissionRow, titles: Titles): SubmissionSummary {
  const ref = (id: string | null) => (id ? { id, title: titles.get(id) ?? "(deleted)" } : null);
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    name: pick(row.payload, ["fullName", "contactName", "name", "organisationName", "schoolName"]),
    email: pick(row.payload, ["email"]),
    region: pick(row.payload, ["region"]),
    programme: ref(row.programmeId),
    event: ref(row.eventId),
    isDemo: row.isDemo,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

async function titlesFor(rows: SubmissionRow[]): Promise<Titles> {
  const ids = [...new Set(rows.flatMap((r) => [r.programmeId, r.eventId]).filter((v): v is string => !!v))];
  if (ids.length === 0) return new Map();
  const found = await db().select({ id: contentItems.id, title: contentItems.title }).from(contentItems).where(inArray(contentItems.id, ids));
  return new Map(found.map((r) => [r.id, r.title]));
}

function nextDay(date: string): Date {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d;
}

function filtersFor(query: Omit<SubmissionListQuery, "page" | "pageSize">, includeStatus = true): SQL[] {
  const filters: SQL[] = [];
  if (query.type) filters.push(eq(formSubmissions.type, query.type));
  if (query.programmeId) filters.push(eq(formSubmissions.programmeId, query.programmeId));
  if (query.eventId) filters.push(eq(formSubmissions.eventId, query.eventId));
  if (includeStatus && query.status) filters.push(eq(formSubmissions.status, query.status));
  if (query.from) filters.push(gte(formSubmissions.createdAt, new Date(`${query.from}T00:00:00Z`)));
  if (query.to) filters.push(lt(formSubmissions.createdAt, nextDay(query.to)));
  if (query.q) {
    const pattern = `%${query.q}%`;
    filters.push(sql`${formSubmissions.payload}::text ILIKE ${pattern}`);
  }
  return filters;
}

export async function listSubmissions(actor: Actor, query: SubmissionListQuery) {
  assertCan(actor.user, CAP.submissionsRead);
  const where = and(...filtersFor(query));
  const [rows, [{ total }], statusRows] = await Promise.all([
    db()
      .select()
      .from(formSubmissions)
      .where(where)
      .orderBy(desc(formSubmissions.createdAt))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db().select({ total: count() }).from(formSubmissions).where(where),
    db()
      .select({ status: formSubmissions.status, n: count() })
      .from(formSubmissions)
      .where(and(...filtersFor(query, false)))
      .groupBy(formSubmissions.status),
  ]);
  const counts = Object.fromEntries(SUBMISSION_STATUSES.map((s) => [s, 0])) as Record<SubmissionStatus, number>;
  for (const r of statusRows) counts[r.status] = r.n;
  const titles = await titlesFor(rows);
  return { items: rows.map((r) => toSummary(r, titles)), total, page: query.page, pageSize: query.pageSize, counts };
}

async function findRow(id: string): Promise<SubmissionRow> {
  const [row] = await db().select().from(formSubmissions).where(eq(formSubmissions.id, id)).limit(1);
  if (!row) throw notFound("That submission");
  return row;
}

async function toDetail(row: SubmissionRow): Promise<SubmissionDetail> {
  const [titles, actors] = await Promise.all([titlesFor([row]), actorNames([row.updatedBy])]);
  return {
    ...toSummary(row, titles),
    payload: row.payload,
    notes: row.notes,
    userAgent: row.userAgent,
    updatedBy: row.updatedBy ? (actors.get(row.updatedBy) ?? null) : null,
  };
}

export async function getSubmission(actor: Actor, id: string): Promise<SubmissionDetail> {
  assertCan(actor.user, CAP.submissionsRead);
  return toDetail(await findRow(id));
}

export async function updateSubmission(
  actor: Actor,
  id: string,
  input: { status?: SubmissionStatus; notes?: string },
): Promise<SubmissionDetail> {
  assertCan(actor.user, CAP.submissionsUpdate);
  const before = await findRow(id);
  const [row] = await db()
    .update(formSubmissions)
    .set({ ...input, updatedAt: new Date(), updatedBy: actor.user.id })
    .where(eq(formSubmissions.id, id))
    .returning();
  const changes = [
    input.status && input.status !== before.status ? `status ${before.status} → ${input.status}` : "",
    input.notes !== undefined && input.notes !== before.notes ? "notes" : "",
  ].filter(Boolean);
  await audit(actor, {
    action: "submission.update",
    entityType: SUBMISSION,
    entityId: id,
    summary: `Updated ${SUBMISSION_TYPE_LABELS[row.type].toLowerCase()}: ${changes.join(", ") || "no changes"}`,
  });
  return toDetail(row);
}

export async function deleteSubmission(actor: Actor, id: string): Promise<void> {
  assertCan(actor.user, CAP.usersManage);
  const row = await findRow(id);
  await db().delete(formSubmissions).where(eq(formSubmissions.id, id));
  await audit(actor, {
    action: "submission.delete",
    entityType: SUBMISSION,
    entityId: id,
    summary: `Deleted a ${SUBMISSION_TYPE_LABELS[row.type].toLowerCase()} (data removal)`,
  });
}

const EXPORT_LIMIT = 10_000;

export async function exportSubmissionsCsv(
  actor: Actor,
  query: Omit<SubmissionListQuery, "page" | "pageSize">,
): Promise<{ filename: string; csv: string; rows: number }> {
  assertCan(actor.user, CAP.submissionsExport);
  const rows = await db()
    .select()
    .from(formSubmissions)
    .where(and(...filtersFor(query)))
    .orderBy(desc(formSubmissions.createdAt))
    .limit(EXPORT_LIMIT);
  const titles = await titlesFor(rows);
  const present = new Set(rows.flatMap((r) => Object.keys(r.payload)));
  const fieldKeys = [
    ...Object.keys(FORM_FIELD_LABELS).filter((k) => present.has(k)),
    ...[...present].filter((k) => !(k in FORM_FIELD_LABELS)).sort(),
  ];
  const header = ["Submission ID", "Received (UTC)", "Form", "Status", "Programme", "Event", ...fieldKeys.map((k) => FORM_FIELD_LABELS[k] ?? k), "Internal notes", "Sample data"];
  const body = rows.map((r) => [
    r.id,
    iso(r.createdAt),
    SUBMISSION_TYPE_LABELS[r.type],
    r.status,
    r.programmeId ? (titles.get(r.programmeId) ?? "") : "",
    r.eventId ? (titles.get(r.eventId) ?? "") : "",
    ...fieldKeys.map((k) => r.payload[k]),
    r.notes,
    r.isDemo ? "yes" : "no",
  ]);
  await audit(actor, {
    action: "submission.export",
    entityType: SUBMISSION,
    summary: `Exported ${rows.length} submissions as CSV`,
    diff: { filters: query },
  });
  const stamp = new Date().toISOString().slice(0, 10);
  return { filename: `submissions-${query.type ?? "all"}-${stamp}.csv`, csv: toCsv(header, body), rows: rows.length };
}

