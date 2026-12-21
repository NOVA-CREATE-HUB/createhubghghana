import {
  CONTENT_TYPES,
  CONTENT_ROUTES,
  ORDERABLE_TYPES,
  type ContentType,
  type PublicItem,
} from "@create/contract";
import { and, count, eq, inArray, isNotNull, ne, notInArray, type SQL } from "drizzle-orm";
import { db } from "../db/client";
import { contentItems, formSubmissions, type ContentRow } from "../db/schema";
import { isoOrNull, iso } from "../lib/dates";
import { notFound } from "../lib/errors";
import { publicPath } from "./content-mapping";
import { mediaMap } from "./media";
import { collectRefs, uniqueIds } from "./refs";

/** `published` for the live site; `draft` for authenticated preview. */
export type Source = "published" | "draft";

type Json = Record<string, unknown>;

export interface PublicListFilters {
  ids?: string[];
  programmeId?: string;
  /** Events only: true = starts today or later, false = already started. */
  upcoming?: boolean;
  limit?: number;
}

function payloadOf(row: ContentRow, source: Source): Json | null {
  return source === "published" ? row.published : row.draft;
}

function visibleWhere(source: Source): SQL {
  return source === "published" ? isNotNull(contentItems.published) : ne(contentItems.status, "archived");
}

const ORDERABLE = new Set<ContentType>(ORDERABLE_TYPES);

function startsAt(item: PublicItem): string {
  return typeof item.data.startsAt === "string" ? item.data.startsAt : "";
}

/** Default public order per type. */
function compare(type: ContentType) {
  if (type === "event") return (a: PublicItem, b: PublicItem) => startsAt(a).localeCompare(startsAt(b));
  if (ORDERABLE.has(type)) {
    return (a: PublicItem, b: PublicItem) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug);
  }
  return (a: PublicItem, b: PublicItem) => (b.publishedAt ?? b.updatedAt).localeCompare(a.publishedAt ?? a.updatedAt);
}

function matches(item: PublicItem, filters: PublicListFilters, today: string): boolean {
  if (filters.programmeId && item.data.programmeId !== filters.programmeId) return false;
  if (filters.upcoming !== undefined) {
    const start = startsAt(item).slice(0, 10);
    const isUpcoming = start >= today;
    if (isUpcoming !== filters.upcoming) return false;
  }
  return true;
}

async function withMedia(rows: { row: ContentRow; data: Json }[]): Promise<PublicItem[]> {
  const map = await mediaMap(uniqueIds(rows.flatMap((r) => collectRefs(r.data, "media"))));
  return rows.map(({ row, data }) => {
    const ids = new Set(uniqueIds(collectRefs(data, "media")));
    return {
      id: row.id,
      type: row.type,
      slug: row.slug,
      isDemo: row.isDemo,
      publishedAt: isoOrNull(row.publishedAt),
      updatedAt: iso(row.updatedAt),
      sortOrder: row.sortOrder,
      path: publicPath(row.type, row.slug),
      data,
      media: Object.fromEntries(Object.entries(map).filter(([id]) => ids.has(id))),
    };
  });
}

/** Counts registrations that hold a place, for the events in this list. */
async function withRegistrations(items: PublicItem[]): Promise<PublicItem[]> {
  const events = items.filter((i) => i.type === "event");
  if (events.length === 0) return items;
  const rows = await db()
    .select({ eventId: formSubmissions.eventId, n: count() })
    .from(formSubmissions)
    .where(and(inArray(formSubmissions.eventId, events.map((e) => e.id)), notInArray(formSubmissions.status, ["declined", "archived"])))
    .groupBy(formSubmissions.eventId);
  const taken = new Map(rows.map((r) => [r.eventId, r.n]));
  return items.map((item) => {
    if (item.type !== "event") return item;
    const used = taken.get(item.id) ?? 0;
    const capacity = typeof item.data.capacity === "number" ? item.data.capacity : null;
    return { ...item, registration: { count: used, placesLeft: capacity === null ? null : Math.max(0, capacity - used) } };
  });
}

function present(rows: ContentRow[], source: Source) {
  return rows.flatMap((row) => {
    const data = payloadOf(row, source);
    return data ? [{ row, data }] : [];
  });
}

export async function listPublic(type: ContentType, source: Source, filters: PublicListFilters = {}): Promise<PublicItem[]> {
  const conditions = [eq(contentItems.type, type), visibleWhere(source)];
  if (filters.ids?.length) conditions.push(inArray(contentItems.id, filters.ids));
  const rows = await db().select().from(contentItems).where(and(...conditions));
  const today = new Date().toISOString().slice(0, 10);
  const items = (await withRegistrations(await withMedia(present(rows, source))))
    .filter((item) => matches(item, filters, today))
    .sort(compare(type));
  if (filters.ids?.length) {
    const order = new Map(filters.ids.map((id, i) => [id, i]));
    items.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }
  return filters.limit ? items.slice(0, filters.limit) : items;
}

async function one(where: SQL[], source: Source, what: string): Promise<PublicItem> {
  const rows = await db()
    .select()
    .from(contentItems)
    .where(and(...where, visibleWhere(source)))
    .limit(1);
  const [item] = await withRegistrations(await withMedia(present(rows, source)));
  if (!item) throw notFound(what);
  return item;
}

export function getPublicBySlug(type: ContentType, slug: string, source: Source): Promise<PublicItem> {
  return one([eq(contentItems.type, type), eq(contentItems.slug, slug)], source, "That page");
}

export function getPreviewById(type: ContentType, id: string): Promise<PublicItem> {
  return one([eq(contentItems.type, type), eq(contentItems.id, id)], "draft", "That item");
}

/** Every published, routable item: feeds web's sitemap.ts. */
export async function sitemapEntries(): Promise<{ path: string; updatedAt: string; type: ContentType }[]> {
  const routable = CONTENT_TYPES.filter((t) => CONTENT_ROUTES[t]);
  const rows = await db()
    .select({ type: contentItems.type, slug: contentItems.slug, updatedAt: contentItems.updatedAt, publishedAt: contentItems.publishedAt })
    .from(contentItems)
    .where(and(isNotNull(contentItems.published), inArray(contentItems.type, routable)));
  return rows.flatMap((r) => {
    const path = publicPath(r.type, r.slug);
    return path ? [{ path, type: r.type, updatedAt: (r.publishedAt ?? r.updatedAt).toISOString() }] : [];
  });
}
