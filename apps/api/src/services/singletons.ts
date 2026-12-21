import {
  cacheTags,
  singletonSchema,
  type Capability,
  type PublicSingleton,
  type SingletonDetail,
  type SingletonKey,
} from "@create/contract";
import { and, desc, eq } from "drizzle-orm";
import { assertCan, CAP } from "../auth/permissions";
import { db } from "../db/client";
import { revisions, singletons, type SingletonRow } from "../db/schema";
import type { Actor } from "../lib/context";
import { iso, isoOrNull } from "../lib/dates";
import { notFound } from "../lib/errors";
import { audit, changedKeys } from "./audit";
import { actorNames, assertContentRefs, conflict, parseExpected, sameJson, statusAfterDraftSave, validatePayload } from "./drafts";
import { mediaMap } from "./media";
import { collectRefs, uniqueIds } from "./refs";
import { revalidate } from "./revalidate";

const REVISION = "That revision";

type Json = Record<string, unknown>;

const SINGLETON = "singleton";

const EDIT_CAPABILITY: Record<SingletonKey, Capability> = {
  homepage: CAP.editHomepage,
  navigation: CAP.editNavigation,
  site_settings: CAP.editSettings,
};

const LABEL: Record<SingletonKey, string> = {
  homepage: "Homepage",
  navigation: "Navigation",
  site_settings: "Site settings",
};

async function findRow(key: SingletonKey): Promise<SingletonRow> {
  const [row] = await db().select().from(singletons).where(eq(singletons.key, key)).limit(1);
  if (!row) throw notFound(LABEL[key]);
  return row;
}

async function toDetail(row: SingletonRow): Promise<SingletonDetail> {
  const actors = await actorNames([row.updatedBy]);
  return {
    key: row.key,
    status: row.status,
    draft: row.draft,
    published: row.published,
    publishedAt: isoOrNull(row.publishedAt),
    updatedAt: iso(row.updatedAt),
    updatedBy: row.updatedBy ? (actors.get(row.updatedBy) ?? null) : null,
  };
}

export async function getSingleton(actor: Actor, key: SingletonKey): Promise<SingletonDetail> {
  assertCan(actor.user, CAP.contentRead);
  return toDetail(await findRow(key));
}

export async function updateSingletonDraft(
  actor: Actor,
  key: SingletonKey,
  input: { expectedUpdatedAt: string; draft: Json },
) {
  assertCan(actor.user, EDIT_CAPABILITY[key]);
  const expected = parseExpected(input.expectedUpdatedAt);
  const row = await findRow(key);
  const draft = await validatePayload(singletonSchema(key, "draft"), input.draft);
  const [updated] = await db()
    .update(singletons)
    .set({
      draft,
      status: statusAfterDraftSave(row.status, draft, row.published),
      updatedAt: new Date(),
      updatedBy: actor.user.id,
    })
    .where(and(eq(singletons.key, key), eq(singletons.updatedAt, expected)))
    .returning();
  if (!updated) {
    const current = await findRow(key);
    if (sameJson(current.draft, draft)) {
      return { id: key, updatedAt: iso(current.updatedAt), status: current.status };
    }
    const actors = await actorNames([current.updatedBy]);
    throw conflict(current.updatedAt, current.updatedBy ? (actors.get(current.updatedBy) ?? null) : null);
  }
  await audit(actor, {
    action: "singleton.update",
    entityType: SINGLETON,
    entityId: key,
    summary: `Saved draft of ${LABEL[key].toLowerCase()}`,
    diff: { changed: changedKeys(row.draft, draft) },
  });
  return { id: key, updatedAt: iso(updated.updatedAt), status: updated.status };
}

export async function publishSingleton(actor: Actor, key: SingletonKey) {
  assertCan(actor.user, EDIT_CAPABILITY[key]);
  assertCan(actor.user, CAP.singletonPublish);
  const row = await findRow(key);
  const published = await validatePayload(singletonSchema(key, "publish"), row.draft, "Finish these fields before publishing");
  await assertContentRefs(published);
  const [updated] = await db().transaction(async (tx) => {
    await tx.insert(revisions).values({ singletonKey: key, payload: published, note: "Published", createdBy: actor.user.id });
    return tx
      .update(singletons)
      .set({ draft: published, published, status: "published", publishedAt: new Date(), updatedBy: actor.user.id })
      .where(eq(singletons.key, key))
      .returning();
  });
  await audit(actor, {
    action: CAP.singletonPublish,
    entityType: SINGLETON,
    entityId: key,
    summary: `Published ${LABEL[key].toLowerCase()}`,
    diff: { changed: changedKeys(row.published, published) },
  });
  const tags = [cacheTags.singleton(key)];
  const revalidated = await revalidate(tags);
  return { item: await toDetail(updated), revalidated, tags };
}

export async function listSingletonRevisions(actor: Actor, key: SingletonKey) {
  assertCan(actor.user, CAP.contentRead);
  const rows = await db()
    .select()
    .from(revisions)
    .where(eq(revisions.singletonKey, key))
    .orderBy(desc(revisions.createdAt))
    .limit(50);
  const actors = await actorNames(rows.map((r) => r.createdBy));
  return rows.map((r) => toRevision(r, actors));
}

type RevisionRow = typeof revisions.$inferSelect;

function toRevision(r: RevisionRow, actors: Awaited<ReturnType<typeof actorNames>>) {
  return {
    id: r.id,
    createdAt: iso(r.createdAt),
    createdBy: r.createdBy ? (actors.get(r.createdBy) ?? null) : null,
    slug: null,
    note: r.note,
  };
}

export async function getSingletonRevision(actor: Actor, key: SingletonKey, revisionId: string) {
  assertCan(actor.user, CAP.contentRead);
  const [row] = await db()
    .select()
    .from(revisions)
    .where(and(eq(revisions.id, revisionId), eq(revisions.singletonKey, key)))
    .limit(1);
  if (!row) throw notFound(REVISION);
  return { ...toRevision(row, await actorNames([row.createdBy])), payload: row.payload };
}

export async function restoreSingletonRevision(actor: Actor, key: SingletonKey, revisionId: string) {
  assertCan(actor.user, EDIT_CAPABILITY[key]);
  const row = await findRow(key);
  const [revision] = await db()
    .select()
    .from(revisions)
    .where(and(eq(revisions.id, revisionId), eq(revisions.singletonKey, key)))
    .limit(1);
  if (!revision) throw notFound(REVISION);
  const draft = await validatePayload(singletonSchema(key, "draft"), revision.payload);
  const [updated] = await db()
    .update(singletons)
    .set({ draft, status: statusAfterDraftSave(row.status, draft, row.published), updatedAt: new Date(), updatedBy: actor.user.id })
    .where(eq(singletons.key, key))
    .returning();
  await audit(actor, {
    action: "singleton.restore",
    entityType: SINGLETON,
    entityId: key,
    summary: `Restored an earlier version of ${LABEL[key].toLowerCase()} into the draft`,
    diff: { revisionId },
  });
  return toDetail(updated);
}

type Linkish = { hidden?: boolean; children?: Linkish[]; links?: Linkish[] };

const visible = (links: unknown): Linkish[] =>
  (Array.isArray(links) ? (links as Linkish[]) : [])
    .filter((l) => l.hidden !== true)
    .map((l) => ({
      ...l,
      ...(l.children ? { children: visible(l.children) } : {}),
      ...(l.links ? { links: visible(l.links) } : {}),
    }));

/** Hidden menu links stay in the CMS but never reach the site (or preview). */
function withoutHiddenLinks(data: Json): Json {
  return { ...data, header: visible(data.header), footer: visible(data.footer), legal: visible(data.legal) };
}

export async function getPublicSingleton(key: SingletonKey, source: "published" | "draft"): Promise<PublicSingleton> {
  const row = await findRow(key);
  const stored = source === "published" ? row.published : row.draft;
  if (!stored) throw notFound(LABEL[key]);
  const data = key === "navigation" ? withoutHiddenLinks(stored) : stored;
  return {
    key,
    updatedAt: iso(row.publishedAt ?? row.updatedAt),
    data,
    media: await mediaMap(uniqueIds(collectRefs(data, "media"))),
  };
}
