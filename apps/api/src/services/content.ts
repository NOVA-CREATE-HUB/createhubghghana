import {
  cacheTags,
  CONTENT_TYPE_LABELS,
  contentSchema,
  emptyDraft,
  slugify,
  type ContentDetail,
  type ContentStatus,
  type ContentType,
  type CreateContentRequest,
  type PublishResponse,
  type Revision,
  type SaveResponse,
  type UpdateDraftRequest,
} from "@create/contract";
import { and, asc, count, desc, eq, ilike, inArray, like, or, sql, type SQL } from "drizzle-orm";
import { assertCan, CAP } from "../auth/permissions";
import { db } from "../db/client";
import { contentItems, revisions, type ContentRow } from "../db/schema";
import type { Actor } from "../lib/context";
import { ApiError, notFound } from "../lib/errors";
import { audit, changedKeys } from "./audit";
import { detailOf, toSummary } from "./content-mapping";
import {
  actorNames,
  assertContentRefs,
  conflict,
  isUniqueViolation,
  parseExpected,
  sameJson,
  statusAfterDraftSave,
  validatePayload,
} from "./drafts";
import { revalidate } from "./revalidate";

type Json = Record<string, unknown>;

const label = (type: ContentType) => CONTENT_TYPE_LABELS[type].singular;

export async function findContent(type: ContentType, id: string): Promise<ContentRow> {
  const [row] = await db()
    .select()
    .from(contentItems)
    .where(and(eq(contentItems.type, type), eq(contentItems.id, id)))
    .limit(1);
  if (!row) throw notFound(label(type));
  return row;
}

function tagsFor(type: ContentType, ...slugs: string[]): string[] {
  return [cacheTags.contentList(type), ...slugs.map((s) => cacheTags.contentItem(type, s))];
}

// ---------- list & read ----------

export interface ContentListQuery {
  page: number;
  pageSize: number;
  q?: string;
  status?: ContentStatus;
  isDemo?: "true" | "false";
  sort: "updated_desc" | "title_asc" | "manual" | "published_desc";
}

const SORTS = {
  updated_desc: [desc(contentItems.updatedAt)],
  title_asc: [asc(contentItems.title)],
  manual: [asc(contentItems.sortOrder), asc(contentItems.title)],
  published_desc: [sql`${contentItems.publishedAt} DESC NULLS LAST`],
} as const;

export async function listContent(actor: Actor, type: ContentType, query: ContentListQuery) {
  assertCan(actor.user, CAP.contentRead);
  const filters: SQL[] = [eq(contentItems.type, type)];
  if (query.q) {
    const match = or(ilike(contentItems.title, `%${query.q}%`), ilike(contentItems.slug, `%${query.q}%`));
    if (match) filters.push(match);
  }
  if (query.status) filters.push(eq(contentItems.status, query.status));
  if (query.isDemo) filters.push(eq(contentItems.isDemo, query.isDemo === "true"));
  const where = and(...filters);
  const [rows, [{ total }]] = await Promise.all([
    db()
      .select()
      .from(contentItems)
      .where(where)
      .orderBy(...SORTS[query.sort])
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db().select({ total: count() }).from(contentItems).where(where),
  ]);
  const actors = await actorNames(rows.map((r) => r.updatedBy));
  return { items: rows.map((r) => toSummary(r, actors)), total, page: query.page, pageSize: query.pageSize };
}

export async function getContent(actor: Actor, type: ContentType, id: string): Promise<ContentDetail> {
  assertCan(actor.user, CAP.contentRead);
  return detailOf(await findContent(type, id));
}

// ---------- create & edit ----------

async function uniqueSlug(type: ContentType, base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || type.replace("_", "-");
  const rows = await db()
    .select({ slug: contentItems.slug, id: contentItems.id })
    .from(contentItems)
    .where(and(eq(contentItems.type, type), or(eq(contentItems.slug, root), like(contentItems.slug, `${root}-%`))));
  const taken = new Set(rows.filter((r) => r.id !== excludeId).map((r) => r.slug));
  if (!taken.has(root)) return root;
  let n = 2;
  while (taken.has(`${root}-${n}`)) n++;
  return `${root}-${n}`;
}

function slugTaken(): ApiError {
  return new ApiError("CONFLICT", "Another item already uses this URL slug", { slug: "This slug is already taken" });
}

/** Sets `verifiedAt` the first time a statistic is marked verified. */
function applyDerivedFields(type: ContentType, draft: Json): Json {
  if (type === "impact_stat" && draft.verified === true && !draft.verifiedAt) {
    return { ...draft, verifiedAt: new Date().toISOString().slice(0, 10) };
  }
  return draft;
}

async function normaliseDraft(type: ContentType, input: unknown): Promise<Json> {
  const data = await validatePayload(contentSchema(type, "draft"), input);
  return applyDerivedFields(type, data);
}

export async function createContent(actor: Actor, type: ContentType, input: CreateContentRequest): Promise<ContentDetail> {
  assertCan(actor.user, CAP.contentEdit);
  const draft = await normaliseDraft(type, { ...emptyDraft(type), ...input.draft, title: input.title });
  const slug = input.slug ?? (await uniqueSlug(type, input.title));
  const [{ max }] = await db()
    .select({ max: sql<number>`coalesce(max(${contentItems.sortOrder}), -1)` })
    .from(contentItems)
    .where(eq(contentItems.type, type));
  try {
    const [row] = await db()
      .insert(contentItems)
      .values({
        type,
        slug,
        title: String(draft.title ?? ""),
        draft,
        isDemo: input.isDemo ?? false,
        sortOrder: Number(max) + 1,
        createdBy: actor.user.id,
        updatedBy: actor.user.id,
      })
      .returning();
    await audit(actor, {
      action: "content.create",
      entityType: type,
      entityId: row.id,
      summary: `Created ${label(type).toLowerCase()} "${row.title}"`,
    });
    return detailOf(row);
  } catch (error) {
    if (isUniqueViolation(error)) throw slugTaken();
    throw error;
  }
}

/** Slug and demo flag are live on the public site immediately, so changing them on a published item needs publish rights. */
function assertLiveFieldChange(actor: Actor, row: ContentRow, input: UpdateDraftRequest): void {
  const slugChanges = input.slug !== undefined && input.slug !== row.slug;
  const demoChanges = input.isDemo !== undefined && input.isDemo !== row.isDemo;
  if ((slugChanges || demoChanges) && row.published) assertCan(actor.user, CAP.contentPublish);
}

async function writeDraft(row: ContentRow, actor: Actor, input: UpdateDraftRequest, draft: Json, expected: Date) {
  try {
    const [updated] = await db()
      .update(contentItems)
      .set({
        draft,
        title: String(draft.title ?? ""),
        slug: input.slug ?? row.slug,
        isDemo: input.isDemo ?? row.isDemo,
        status: statusAfterDraftSave(row.status, draft, row.published),
        updatedAt: new Date(),
        updatedBy: actor.user.id,
      })
      .where(and(eq(contentItems.id, row.id), eq(contentItems.updatedAt, expected)))
      .returning();
    return updated;
  } catch (error) {
    if (isUniqueViolation(error)) throw slugTaken();
    throw error;
  }
}

/**
 * Autosave. Rejects stale writes (409) unless the stored draft already equals
 * this one — so a retried request after a dropped response is harmless.
 */
export async function updateDraft(
  actor: Actor,
  type: ContentType,
  id: string,
  input: UpdateDraftRequest,
): Promise<SaveResponse> {
  assertCan(actor.user, CAP.contentEdit);
  const expected = parseExpected(input.expectedUpdatedAt);
  const row = await findContent(type, id);
  assertLiveFieldChange(actor, row, input);
  const draft = await normaliseDraft(type, input.draft);
  const updated = await writeDraft(row, actor, input, draft, expected);

  if (!updated) {
    const current = await findContent(type, id);
    const sameAsStored = sameJson(current.draft, draft) && (input.slug ?? current.slug) === current.slug;
    if (sameAsStored) return { id, updatedAt: current.updatedAt.toISOString(), status: current.status };
    const actors = await actorNames([current.updatedBy]);
    throw conflict(current.updatedAt, current.updatedBy ? (actors.get(current.updatedBy) ?? null) : null);
  }

  await audit(actor, {
    action: "content.update",
    entityType: type,
    entityId: id,
    summary: `Saved draft of "${updated.title}"`,
    diff: { changed: changedKeys(row.draft, draft) },
  });
  if (row.published && (updated.slug !== row.slug || updated.isDemo !== row.isDemo)) {
    await revalidate(tagsFor(type, row.slug, updated.slug));
  }
  return { id, updatedAt: updated.updatedAt.toISOString(), status: updated.status };
}

// ---------- publishing ----------

export async function publishContent(actor: Actor, type: ContentType, id: string): Promise<PublishResponse> {
  assertCan(actor.user, CAP.contentPublish);
  const row = await findContent(type, id);
  const published = await validatePayload(
    contentSchema(type, "publish"),
    row.draft,
    "Finish these fields before publishing",
  );
  await assertContentRefs(published);

  const [updated] = await db().transaction(async (tx) => {
    await tx.insert(revisions).values({
      contentId: id,
      slug: row.slug,
      payload: published,
      note: row.published ? "Published changes" : "First published",
      createdBy: actor.user.id,
    });
    return tx
      .update(contentItems)
      .set({ draft: published, published, status: "published", publishedAt: new Date(), updatedBy: actor.user.id })
      .where(eq(contentItems.id, id))
      .returning();
  });

  await audit(actor, {
    action: CAP.contentPublish,
    entityType: type,
    entityId: id,
    summary: `Published "${updated.title}"`,
    diff: { changed: changedKeys(row.published, published) },
  });
  const tags = tagsFor(type, row.slug);
  const revalidated = await revalidate(tags);
  return { item: await detailOf(updated), revalidated, tags };
}

async function takeOffline(
  actor: Actor,
  type: ContentType,
  id: string,
  next: { status: ContentStatus; action: string; verb: string },
): Promise<PublishResponse> {
  assertCan(actor.user, CAP.contentPublish);
  const row = await findContent(type, id);
  const [updated] = await db()
    .update(contentItems)
    .set({ published: null, status: next.status, publishedAt: null, updatedBy: actor.user.id })
    .where(eq(contentItems.id, id))
    .returning();
  await audit(actor, {
    action: next.action,
    entityType: type,
    entityId: id,
    summary: `${next.verb} "${row.title}"`,
  });
  const tags = tagsFor(type, row.slug);
  const revalidated = row.published ? await revalidate(tags) : true;
  return { item: await detailOf(updated), revalidated, tags };
}

export const unpublishContent = (actor: Actor, type: ContentType, id: string) =>
  takeOffline(actor, type, id, { status: "draft", action: "content.unpublish", verb: "Unpublished" });

export const archiveContent = (actor: Actor, type: ContentType, id: string) =>
  takeOffline(actor, type, id, { status: "archived", action: "content.archive", verb: "Archived" });

/** Moves an archived item back to drafts (it stays offline until published). */
export const unarchiveContent = (actor: Actor, type: ContentType, id: string) =>
  takeOffline(actor, type, id, { status: "draft", action: "content.unarchive", verb: "Moved back to drafts" });

export async function duplicateContent(actor: Actor, type: ContentType, id: string): Promise<ContentDetail> {
  assertCan(actor.user, CAP.contentEdit);
  const row = await findContent(type, id);
  const title = `${row.title} (copy)`.slice(0, 160);
  return createContent(actor, type, {
    title,
    slug: await uniqueSlug(type, `${row.slug}-copy`),
    isDemo: row.isDemo,
    draft: { ...row.draft, title },
  });
}

export async function deleteContent(actor: Actor, type: ContentType, id: string): Promise<void> {
  assertCan(actor.user, CAP.contentDelete);
  const row = await findContent(type, id);
  await db().delete(contentItems).where(eq(contentItems.id, id));
  await audit(actor, {
    action: CAP.contentDelete,
    entityType: type,
    entityId: id,
    summary: `Deleted ${label(type).toLowerCase()} "${row.title}"`,
  });
  if (row.published) await revalidate(tagsFor(type, row.slug));
}

export async function reorderContent(actor: Actor, type: ContentType, ids: string[]): Promise<{ revalidated: boolean }> {
  assertCan(actor.user, CAP.contentPublish);
  const unique = [...new Set(ids)];
  const rows = await db()
    .select({ id: contentItems.id })
    .from(contentItems)
    .where(and(eq(contentItems.type, type), inArray(contentItems.id, unique)));
  if (rows.length !== unique.length) {
    throw new ApiError("BAD_REQUEST", `Some ids aren't ${CONTENT_TYPE_LABELS[type].plural.toLowerCase()}`, { ids: "Unknown id" });
  }
  await db().transaction(async (tx) => {
    for (const [index, itemId] of unique.entries()) {
      await tx.update(contentItems).set({ sortOrder: index }).where(eq(contentItems.id, itemId));
    }
  });
  await audit(actor, { action: "content.reorder", entityType: type, summary: `Reordered ${unique.length} items` });
  return { revalidated: await revalidate([cacheTags.contentList(type)]) };
}

// ---------- revisions ----------

export async function listRevisions(actor: Actor, type: ContentType, id: string) {
  assertCan(actor.user, CAP.contentRead);
  await findContent(type, id);
  const rows = await db()
    .select()
    .from(revisions)
    .where(eq(revisions.contentId, id))
    .orderBy(desc(revisions.createdAt))
    .limit(50);
  const actors = await actorNames(rows.map((r) => r.createdBy));
  return rows.map((r) => toRevision(r, actors));
}

type RevisionRow = typeof revisions.$inferSelect;

function toRevision(r: RevisionRow, actors: Map<string, { id: string; name: string }>): Revision {
  return {
    id: r.id,
    createdAt: r.createdAt.toISOString(),
    createdBy: r.createdBy ? (actors.get(r.createdBy) ?? null) : null,
    slug: r.slug,
    note: r.note,
  };
}

export async function getRevision(actor: Actor, type: ContentType, id: string, revisionId: string) {
  assertCan(actor.user, CAP.contentRead);
  const [row] = await db()
    .select()
    .from(revisions)
    .where(and(eq(revisions.id, revisionId), eq(revisions.contentId, id)))
    .limit(1);
  if (!row) throw notFound("That revision");
  await findContent(type, id);
  return { ...toRevision(row, await actorNames([row.createdBy])), payload: row.payload };
}

export async function restoreRevision(
  actor: Actor,
  type: ContentType,
  id: string,
  revisionId: string,
): Promise<ContentDetail> {
  assertCan(actor.user, CAP.contentEdit);
  const row = await findContent(type, id);
  const [revision] = await db()
    .select()
    .from(revisions)
    .where(and(eq(revisions.id, revisionId), eq(revisions.contentId, id)))
    .limit(1);
  if (!revision) throw notFound("That revision");
  const draft = await normaliseDraft(type, revision.payload);
  const [updated] = await db()
    .update(contentItems)
    .set({
      draft,
      title: String(draft.title ?? ""),
      status: statusAfterDraftSave(row.status, draft, row.published),
      updatedAt: new Date(),
      updatedBy: actor.user.id,
    })
    .where(eq(contentItems.id, id))
    .returning();
  await audit(actor, {
    action: "content.restore",
    entityType: type,
    entityId: id,
    summary: `Restored the ${revision.createdAt.toISOString().slice(0, 10)} version of "${updated.title}" into the draft`,
    diff: { revisionId, changed: changedKeys(row.draft, draft) },
  });
  return detailOf(updated);
}
