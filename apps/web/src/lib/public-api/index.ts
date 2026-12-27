import "server-only";
import {
  cacheTags,
  contentSchema,
  publicItemResponseSchema,
  publicListResponseSchema,
  publicSingletonResponseSchema,
  singletonSchema,
  type ContentDraftMap,
  type ContentType,
  type PublicItem,
  type PublicMedia,
  type SingletonKey,
  type SingletonPayloadMap,
} from "@create/contract";
import { z } from "zod";
import { apiGet, STRICT_PARSING } from "./http";

/**
 * Typed, server-only fetchers for the API's public endpoints.
 *
 * Payloads are parsed with the contract's *draft* schemas: they fill defaults
 * for missing fields, so a preview of a half-finished draft still renders.
 */

export type Item<K extends ContentType> = PublicItem<ContentDraftMap[K]>;
export type Media = PublicMedia;

export type ListResult<K extends ContentType> = { items: Item<K>[]; unavailable: boolean };
export type ItemResult<K extends ContentType> =
  | { item: Item<K>; unavailable: false }
  | { item: null; unavailable: boolean };

export type ListFilters = {
  ids?: string[];
  programmeId?: string;
  upcoming?: boolean;
  limit?: number;
};

function fail(what: string, error: z.ZodError): void {
  const message = `[public-api] ${what} does not match the contract: ${z.prettifyError(error)}`;
  if (STRICT_PARSING) throw new Error(message);
  console.error(message);
}

function parseEnvelope<S extends z.ZodType>(schema: S, body: unknown, what: string): z.infer<S> | null {
  const parsed = schema.safeParse(body);
  if (parsed.success) return parsed.data;
  fail(what, parsed.error);
  return body as z.infer<S>;
}

function parseData<K extends ContentType>(type: K, raw: PublicItem): Item<K> {
  const parsed = contentSchema(type, "draft").safeParse(raw.data);
  if (parsed.success) return { ...raw, data: parsed.data as ContentDraftMap[K] };
  fail(`${type} "${raw.slug}"`, parsed.error);
  return raw as unknown as Item<K>;
}

function query(filters: ListFilters): string {
  const params = new URLSearchParams();
  if (filters.ids?.length) params.set("ids", filters.ids.join(","));
  if (filters.programmeId) params.set("programmeId", filters.programmeId);
  if (filters.upcoming !== undefined) params.set("upcoming", String(filters.upcoming));
  if (filters.limit) params.set("limit", String(filters.limit));
  const s = params.toString();
  return s ? `?${s}` : "";
}

/** Published items of a type, in the API's public order. */
export async function listContent<K extends ContentType>(type: K, filters: ListFilters = {}): Promise<ListResult<K>> {
  if (filters.ids && filters.ids.length === 0) return { items: [], unavailable: false };
  const res = await apiGet(`/v1/public/content/${type}${query(filters)}`, [cacheTags.contentList(type)]);
  if (res.status !== "ok") return { items: [], unavailable: res.status === "unavailable" };
  const envelope = parseEnvelope(publicListResponseSchema, res.body, `${type} list`);
  return { items: (envelope?.items ?? []).map((raw) => parseData(type, raw)), unavailable: false };
}

/** One published item by slug; `item: null` with `unavailable: false` means 404. */
export async function getContent<K extends ContentType>(type: K, slug: string): Promise<ItemResult<K>> {
  const res = await apiGet(`/v1/public/content/${type}/${encodeURIComponent(slug)}`, [
    cacheTags.contentList(type),
    cacheTags.contentItem(type, slug),
  ]);
  if (res.status !== "ok") return { item: null, unavailable: res.status === "unavailable" };
  const envelope = parseEnvelope(publicItemResponseSchema, res.body, `${type} "${slug}"`);
  if (!envelope) return { item: null, unavailable: true };
  return { item: parseData(type, envelope.item), unavailable: false };
}

export type SingletonResult<K extends SingletonKey> = {
  data: SingletonPayloadMap[K] | null;
  media: Record<string, Media>;
  unavailable: boolean;
};

export async function getSingleton<K extends SingletonKey>(key: K): Promise<SingletonResult<K>> {
  const res = await apiGet(`/v1/public/singletons/${key}`, [cacheTags.singleton(key)]);
  if (res.status !== "ok") return { data: null, media: {}, unavailable: res.status === "unavailable" };
  const envelope = parseEnvelope(publicSingletonResponseSchema, res.body, key);
  if (!envelope) return { data: null, media: {}, unavailable: true };
  const parsed = singletonSchema(key, "draft").safeParse(envelope.data);
  if (!parsed.success) {
    fail(key, parsed.error);
    return { data: envelope.data as SingletonPayloadMap[K], media: envelope.media, unavailable: false };
  }
  return { data: parsed.data as SingletonPayloadMap[K], media: envelope.media, unavailable: false };
}

const sitemapSchema = z.object({
  items: z.array(z.object({ path: z.string(), type: z.string(), updatedAt: z.string() })),
});

export async function getSitemapEntries() {
  const res = await apiGet("/v1/public/sitemap", ["sitemap", "page", "programme", "event", "story", "post", "resource", "report"]);
  if (res.status !== "ok") return [];
  return parseEnvelope(sitemapSchema, res.body, "sitemap")?.items ?? [];
}

/** Resolves a media id against an item's media map. */
export function mediaOf(media: Record<string, Media>, id: string | null | undefined): Media | null {
  return id ? (media[id] ?? null) : null;
}
