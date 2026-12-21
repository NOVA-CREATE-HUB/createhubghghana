import {
  cacheTags,
  type Media,
  type MediaDetail,
  type MediaKind,
  type MediaUpdateRequest,
  type MediaUsage,
  type PublicMedia,
} from "@create/contract";
import { and, count, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { assertCan, CAP } from "../auth/permissions";
import { db } from "../db/client";
import { contentItems, media, singletons, type MediaRow } from "../db/schema";
import { sameJson } from "../lib/canonical";
import type { Actor } from "../lib/context";
import { iso } from "../lib/dates";
import { ApiError, notFound } from "../lib/errors";
import { storage } from "../storage";
import { audit } from "./audit";
import { processUpload } from "./media-processing";
import { revalidate } from "./revalidate";

const MEDIA = "media";

export function toPublicMedia(row: MediaRow): PublicMedia {
  return {
    id: row.id,
    url: storage().url(row.key),
    mime: row.mime,
    kind: row.kind,
    width: row.width,
    height: row.height,
    alt: row.alt,
    caption: row.caption,
    credit: row.credit,
    isDemo: row.isDemo,
  };
}

export function toMedia(row: MediaRow): Media {
  return {
    ...toPublicMedia(row),
    key: row.key,
    originalFilename: row.originalFilename,
    size: row.size,
    licence: row.licence,
    folder: row.folder,
    tags: row.tags,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

/** Public media for a set of ids, keyed by id. Unknown ids are skipped. */
export async function mediaMap(ids: string[]): Promise<Record<string, PublicMedia>> {
  if (ids.length === 0) return {};
  const rows = await db().select().from(media).where(inArray(media.id, ids));
  return Object.fromEntries(rows.map((r) => [r.id, toPublicMedia(r)]));
}

export async function existingMediaIds(ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const rows = await db().select({ id: media.id }).from(media).where(inArray(media.id, ids));
  return new Set(rows.map((r) => r.id));
}

export interface MediaListQuery {
  page: number;
  pageSize: number;
  q?: string;
  folder?: string;
  kind?: MediaKind;
}

export async function listMedia(actor: Actor, query: MediaListQuery) {
  assertCan(actor.user, CAP.mediaRead);
  const filters: SQL[] = [];
  if (query.q) {
    const like = `%${query.q}%`;
    const match = or(ilike(media.originalFilename, like), ilike(media.alt, like), ilike(media.caption, like));
    if (match) filters.push(match);
  }
  if (query.folder !== undefined) filters.push(eq(media.folder, query.folder));
  if (query.kind) filters.push(eq(media.kind, query.kind));
  const where = filters.length ? and(...filters) : undefined;

  const [rows, [{ total }], folders] = await Promise.all([
    db()
      .select()
      .from(media)
      .where(where)
      .orderBy(desc(media.createdAt))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db().select({ total: count() }).from(media).where(where),
    db().selectDistinct({ folder: media.folder }).from(media).orderBy(media.folder),
  ]);
  return {
    items: rows.map(toMedia),
    total,
    page: query.page,
    pageSize: query.pageSize,
    folders: folders.map((f) => f.folder).filter(Boolean),
  };
}

/** Everywhere a media id appears, in drafts or published payloads. */
export async function mediaUsage(id: string): Promise<MediaUsage[]> {
  const pattern = `%${id}%`;
  const [content, single] = await Promise.all([
    db()
      .select({ id: contentItems.id, type: contentItems.type, title: contentItems.title })
      .from(contentItems)
      .where(or(sql`${contentItems.draft}::text LIKE ${pattern}`, sql`${contentItems.published}::text LIKE ${pattern}`)),
    db()
      .select({ key: singletons.key })
      .from(singletons)
      .where(or(sql`${singletons.draft}::text LIKE ${pattern}`, sql`${singletons.published}::text LIKE ${pattern}`)),
  ]);
  return [
    ...content.map((c) => ({
      entity: "content" as const,
      type: c.type,
      id: c.id,
      title: c.title || "(untitled)",
      adminPath: `/admin/content/${c.type}/${c.id}`,
    })),
    ...single.map((s) => ({
      entity: "singleton" as const,
      type: s.key,
      id: s.key,
      title: s.key.replace("_", " "),
      adminPath: `/admin/${s.key.replace("_", "-")}`,
    })),
  ];
}

async function findRow(id: string): Promise<MediaRow> {
  const [row] = await db().select().from(media).where(eq(media.id, id)).limit(1);
  if (!row) throw notFound("That file");
  return row;
}

export async function getMedia(actor: Actor, id: string): Promise<MediaDetail> {
  assertCan(actor.user, CAP.mediaRead);
  const row = await findRow(id);
  return { ...toMedia(row), usage: await mediaUsage(id) };
}

export interface UploadInput {
  bytes: Uint8Array;
  filename: string;
  alt?: string;
  caption?: string;
  credit?: string;
  licence?: string;
  folder?: string;
  isDemo?: boolean;
}

function newKey(ext: string): string {
  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${now.getUTCFullYear()}/${month}/${randomBytes(16).toString("hex")}.${ext}`;
}

const cleanFilename = (name: string) =>
  name
    .replace(/[^\w.\- ]+/g, "")
    .trim()
    .slice(0, 200);

/** Stores a file; callers must have checked `media.upload`. Also used by the seed. */
export async function storeUpload(input: UploadInput, createdBy: string | null): Promise<MediaRow> {
  const processed = await processUpload(input.bytes);
  const key = newKey(processed.ext);
  await storage().put(key, processed.body, processed.mime);
  try {
    const [row] = await db()
      .insert(media)
      .values({
        key,
        originalFilename: cleanFilename(input.filename),
        mime: processed.mime,
        kind: processed.kind,
        size: processed.body.byteLength,
        width: processed.width,
        height: processed.height,
        alt: input.alt?.trim().slice(0, 300) ?? "",
        caption: input.caption?.trim().slice(0, 500) ?? "",
        credit: input.credit?.trim().slice(0, 200) ?? "",
        licence: input.licence?.trim().slice(0, 200) ?? "",
        folder: input.folder?.trim().slice(0, 80) ?? "",
        isDemo: input.isDemo ?? false,
        createdBy,
      })
      .returning();
    return row;
  } catch (error) {
    await storage().delete(key);
    throw error;
  }
}

export async function uploadMedia(actor: Actor, input: UploadInput): Promise<Media> {
  assertCan(actor.user, CAP.mediaUpload);
  const row = await storeUpload(input, actor.user.id);
  await audit(actor, {
    action: CAP.mediaUpload,
    entityType: MEDIA,
    entityId: row.id,
    summary: `Uploaded ${row.originalFilename || row.key} (${row.mime}, ${row.size} bytes)`,
  });
  return toMedia(row);
}

/** Cache tags of everything currently showing this media item. */
async function tagsUsing(usage: MediaUsage[]): Promise<string[]> {
  const contentIds = usage.filter((u) => u.entity === "content").map((u) => u.id);
  const rows = contentIds.length
    ? await db()
        .select({ type: contentItems.type, slug: contentItems.slug })
        .from(contentItems)
        .where(inArray(contentItems.id, contentIds))
    : [];
  return [
    ...rows.flatMap((r) => [cacheTags.contentList(r.type), cacheTags.contentItem(r.type, r.slug)]),
    ...usage.filter((u) => u.entity === "singleton").map((u) => cacheTags.singleton(u.id as "homepage")),
  ];
}

export async function updateMedia(actor: Actor, id: string, input: MediaUpdateRequest): Promise<Media> {
  assertCan(actor.user, CAP.mediaUpload);
  const before = await findRow(id);
  const [row] = await db()
    .update(media)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(media.id, id))
    .returning();
  const changed = Object.keys(input).filter(
    (k) => !sameJson(before[k as keyof MediaRow], row[k as keyof MediaRow]),
  );
  await audit(actor, {
    action: "media.update",
    entityType: MEDIA,
    entityId: id,
    summary: `Updated ${changed.join(", ") || "nothing"} on ${row.originalFilename || row.key}`,
    diff: { changed },
  });
  if (changed.length) await revalidate(await tagsUsing(await mediaUsage(id)));
  return toMedia(row);
}

/**
 * Swaps the stored file but keeps the id, metadata and every reference, so a
 * corrected logo or photo appears everywhere it is used. Same kind only.
 */
export async function replaceMediaFile(actor: Actor, id: string, input: { bytes: Uint8Array; filename: string }): Promise<Media> {
  assertCan(actor.user, CAP.mediaUpload);
  const before = await findRow(id);
  const processed = await processUpload(input.bytes);
  if (processed.kind !== before.kind) {
    throw new ApiError("VALIDATION", `Replace this ${before.kind} with another ${before.kind}`, {
      file: `Choose a ${before.kind} file`,
    });
  }
  const key = newKey(processed.ext);
  await storage().put(key, processed.body, processed.mime);
  const [row] = await db()
    .update(media)
    .set({
      key,
      mime: processed.mime,
      size: processed.body.byteLength,
      width: processed.width,
      height: processed.height,
      originalFilename: cleanFilename(input.filename),
      updatedAt: new Date(),
    })
    .where(eq(media.id, id))
    .returning();
  await storage().delete(before.key);
  await audit(actor, {
    action: "media.replace",
    entityType: MEDIA,
    entityId: id,
    summary: `Replaced the file for ${before.originalFilename || before.key} with ${row.originalFilename || row.key}`,
  });
  await revalidate(await tagsUsing(await mediaUsage(id)));
  return toMedia(row);
}

export async function deleteMedia(actor: Actor, id: string): Promise<void> {
  assertCan(actor.user, CAP.mediaDelete);
  const row = await findRow(id);
  const usage = await mediaUsage(id);
  if (usage.length > 0) {
    throw new ApiError(
      "IN_USE",
      `This file is used in ${usage.length} place${usage.length === 1 ? "" : "s"}. Remove it there first.`,
      undefined,
      { usage },
    );
  }
  await db().delete(media).where(eq(media.id, id));
  await storage().delete(row.key);
  await audit(actor, {
    action: CAP.mediaDelete,
    entityType: MEDIA,
    entityId: id,
    summary: `Deleted ${row.originalFilename || row.key}`,
  });
}

export async function findByKey(key: string): Promise<MediaRow | null> {
  const [row] = await db().select().from(media).where(eq(media.key, key)).limit(1);
  return row ?? null;
}
