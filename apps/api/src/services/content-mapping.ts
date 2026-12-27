import {
  CONTENT_ROUTES,
  type ContentDetail,
  type ContentSummary,
  type ContentType,
} from "@create/contract";
import type { ContentRow } from "../db/schema";
import { iso, isoOrNull } from "../lib/dates";
import { actorNames } from "./drafts";

export function publicPath(type: ContentType, slug: string): string | null {
  const route = CONTENT_ROUTES[type];
  return route ? route(slug) : null;
}

type Actors = Map<string, { id: string; name: string }>;
const actorOf = (actors: Actors, id: string | null) => (id ? (actors.get(id) ?? null) : null);

function flagsOf(draft: Record<string, unknown>): ContentSummary["flags"] {
  const flags: ContentSummary["flags"] = {};
  for (const key of ["approved", "verified", "consentObtained"] as const) {
    if (typeof draft[key] === "boolean") flags[key] = draft[key];
  }
  return flags;
}

export function toSummary(row: ContentRow, actors: Actors): ContentSummary {
  return {
    id: row.id,
    type: row.type,
    slug: row.slug,
    title: row.title,
    status: row.status,
    isDemo: row.isDemo,
    sortOrder: row.sortOrder,
    path: publicPath(row.type, row.slug),
    publishedAt: isoOrNull(row.publishedAt),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
    updatedBy: actorOf(actors, row.updatedBy),
    flags: flagsOf(row.draft),
  };
}

export function toDetail(row: ContentRow, actors: Actors): ContentDetail {
  return {
    ...toSummary(row, actors),
    draft: row.draft,
    published: row.published,
    createdBy: actorOf(actors, row.createdBy),
  };
}

export async function detailOf(row: ContentRow): Promise<ContentDetail> {
  return toDetail(row, await actorNames([row.updatedBy, row.createdBy]));
}
