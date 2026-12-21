import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import {
  CONTENT_TYPES,
  SINGLETON_KEYS,
  publicItemResponseSchema,
  publicListResponseSchema,
  publicSingletonResponseSchema,
  slugSchema,
} from "@create/contract";
import type { Context } from "hono";
import { z } from "zod";
import { assertCan, CAP } from "../auth/permissions";
import type { AppEnv } from "../lib/context";
import { ERRORS, jsonContent, PUBLIC_ERRORS } from "../lib/openapi";
import { requireActor } from "../middleware/context";
import { getPreviewById, getPublicBySlug, listPublic, sitemapEntries, type Source } from "../services/content-public";
import { getPublicSingleton } from "../services/singletons";
import { validationHook } from "./hook";

const typeParam = z.object({ type: z.enum(CONTENT_TYPES) });
const slugParams = typeParam.extend({ slug: slugSchema });
const keyParam = z.object({ key: z.enum(SINGLETON_KEYS) });

const listQuery = z.object({
  /** Comma-separated ids; results keep this order. */
  ids: z
    .string()
    .max(2000)
    .optional()
    .transform((v) => (v ? v.split(",").map((s) => s.trim()) : undefined))
    .pipe(z.array(z.uuid()).max(50).optional()),
  programmeId: z.uuid().optional(),
  upcoming: z.enum(["true", "false"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

type ListQuery = z.infer<typeof listQuery>;
const filtersOf = (q: ListQuery) => ({
  ids: q.ids,
  programmeId: q.programmeId,
  upcoming: q.upcoming === undefined ? undefined : q.upcoming === "true",
  limit: q.limit,
});

/** Preview reads drafts; any signed-in CMS user may preview (viewers can already read drafts in the CMS). */
function previewGuard(c: Context<AppEnv>): void {
  assertCan(requireActor(c).user, CAP.contentRead);
}

function mount(app: OpenAPIHono<AppEnv>, base: "/v1/public" | "/v1/preview", source: Source) {
  const isPreview = source === "draft";
  const tag = isPreview ? "Preview (drafts, signed-in only)" : "Public (published only)";
  const errors = isPreview ? ERRORS : PUBLIC_ERRORS;
  const guard = (c: Context<AppEnv>) => {
    if (isPreview) previewGuard(c);
  };
  const what = isPreview ? "draft" : "published";

  app.openapi(
    createRoute({
      method: "get",
      path: `${base}/content/{type}`,
      tags: [tag],
      summary: `List ${what} items of a type in public order. Filters: ids (keeps order), programmeId, upcoming (events), limit.`,
      request: { params: typeParam, query: listQuery },
      responses: { 200: jsonContent(publicListResponseSchema, "Items with their referenced media"), ...errors },
    }),
    async (c) => {
      guard(c);
      const items = await listPublic(c.req.valid("param").type, source, filtersOf(c.req.valid("query")));
      return c.json({ items }, 200);
    },
  );

  app.openapi(
    createRoute({
      method: "get",
      path: `${base}/content/{type}/{slug}`,
      tags: [tag],
      summary: `One ${what} item by slug.`,
      request: { params: slugParams },
      responses: { 200: jsonContent(publicItemResponseSchema, "The item"), ...errors },
    }),
    async (c) => {
      guard(c);
      const { type, slug } = c.req.valid("param");
      return c.json({ item: await getPublicBySlug(type, slug, source) }, 200);
    },
  );

  app.openapi(
    createRoute({
      method: "get",
      path: `${base}/singletons/{key}`,
      tags: [tag],
      summary: `The ${what} homepage, navigation or site_settings.`,
      request: { params: keyParam },
      responses: { 200: jsonContent(publicSingletonResponseSchema, "The singleton"), ...errors },
    }),
    async (c) => {
      guard(c);
      return c.json(await getPublicSingleton(c.req.valid("param").key, source), 200);
    },
  );
}

export const publicRoutes = new OpenAPIHono<AppEnv>({ defaultHook: validationHook });
mount(publicRoutes, "/v1/public", "published");

publicRoutes.openapi(
  createRoute({
    method: "get",
    path: "/v1/public/sitemap",
    tags: ["Public (published only)"],
    summary: "Every published page with its path and last change, for web's sitemap.ts.",
    responses: {
      200: jsonContent(
        z.object({ items: z.array(z.object({ path: z.string(), type: z.enum(CONTENT_TYPES), updatedAt: z.string() })) }),
        "Paths",
      ),
    },
  }),
  async (c) => c.json({ items: await sitemapEntries() }, 200),
);

export const previewRoutes = new OpenAPIHono<AppEnv>({ defaultHook: validationHook });
mount(previewRoutes, "/v1/preview", "draft");

previewRoutes.openapi(
  createRoute({
    method: "get",
    path: "/v1/preview/content/{type}/id/{id}",
    tags: ["Preview (drafts, signed-in only)"],
    summary: "One draft item by id (works before a slug is final).",
    request: { params: typeParam.extend({ id: z.uuid() }) },
    responses: { 200: jsonContent(publicItemResponseSchema, "The draft item"), ...ERRORS },
  }),
  async (c) => {
    previewGuard(c);
    const { type, id } = c.req.valid("param");
    return c.json({ item: await getPreviewById(type, id) }, 200);
  },
);
