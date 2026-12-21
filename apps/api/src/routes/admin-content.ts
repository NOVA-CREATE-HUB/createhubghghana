import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import {
  CONTENT_TYPES,
  contentDetailSchema,
  contentListQuerySchema,
  contentListResponseSchema,
  createContentRequestSchema,
  okResponseSchema,
  publishResponseSchema,
  reorderRequestSchema,
  revisionDetailSchema,
  revisionListResponseSchema,
  saveResponseSchema,
  updateDraftRequestSchema,
} from "@create/contract";
import { z } from "zod";
import type { AppEnv } from "../lib/context";
import { ERRORS, jsonBody, jsonContent } from "../lib/openapi";
import { requireActor } from "../middleware/context";
import * as content from "../services/content";
import { validationHook } from "./hook";

const TAG = "Admin: content";
const typeParam = z.object({ type: z.enum(CONTENT_TYPES) });
const itemParams = typeParam.extend({ id: z.uuid() });
const revisionParams = itemParams.extend({ revisionId: z.uuid() });
const ITEM_PATH = "/v1/admin/content/{type}/{id}";
const DETAIL = "The item, with draft and published payloads";
const PUBLISH_RESULT = "The item, plus whether web confirmed the cache refresh";

export const adminContentRoutes = new OpenAPIHono<AppEnv>({ defaultHook: validationHook });

adminContentRoutes.openapi(
  createRoute({
    method: "get",
    path: "/v1/admin/content/{type}",
    tags: [TAG],
    summary: "List items of a type (search, status filter, pagination). Any CMS role.",
    request: { params: typeParam, query: contentListQuerySchema },
    responses: { 200: jsonContent(contentListResponseSchema, "A page of items"), ...ERRORS },
  }),
  async (c) => {
    const { type } = c.req.valid("param");
    return c.json(await content.listContent(requireActor(c), type, c.req.valid("query")), 200);
  },
);

adminContentRoutes.openapi(
  createRoute({
    method: "post",
    path: "/v1/admin/content/{type}",
    tags: [TAG],
    summary: "Create a draft item. Contributor or above.",
    request: { params: typeParam, body: jsonBody(createContentRequestSchema) },
    responses: { 201: jsonContent(contentDetailSchema, "The new item"), ...ERRORS },
  }),
  async (c) => {
    const { type } = c.req.valid("param");
    return c.json(await content.createContent(requireActor(c), type, c.req.valid("json")), 201);
  },
);

adminContentRoutes.openapi(
  createRoute({
    method: "post",
    path: "/v1/admin/content/{type}/reorder",
    tags: [TAG],
    summary: "Set the manual public order (ids in order). Editor or above; goes live immediately.",
    request: { params: typeParam, body: jsonBody(reorderRequestSchema) },
    responses: { 200: jsonContent(z.object({ revalidated: z.boolean() }), "Order saved"), ...ERRORS },
  }),
  async (c) => {
    const { type } = c.req.valid("param");
    return c.json(await content.reorderContent(requireActor(c), type, c.req.valid("json").ids), 200);
  },
);

adminContentRoutes.openapi(
  createRoute({
    method: "get",
    path: ITEM_PATH,
    tags: [TAG],
    summary: "Get one item with draft and published payloads. Any CMS role.",
    request: { params: itemParams },
    responses: { 200: jsonContent(contentDetailSchema, DETAIL), ...ERRORS },
  }),
  async (c) => {
    const { type, id } = c.req.valid("param");
    return c.json(await content.getContent(requireActor(c), type, id), 200);
  },
);

adminContentRoutes.openapi(
  createRoute({
    method: "patch",
    path: ITEM_PATH,
    tags: [TAG],
    summary:
      "Autosave the draft. Send the full draft and the `updatedAt` you last saw; a stale value returns 409. Contributor or above (slug/demo changes on live items need editor).",
    request: { params: itemParams, body: jsonBody(updateDraftRequestSchema) },
    responses: { 200: jsonContent(saveResponseSchema, "Saved; use the new updatedAt next time"), ...ERRORS },
  }),
  async (c) => {
    const { type, id } = c.req.valid("param");
    return c.json(await content.updateDraft(requireActor(c), type, id, c.req.valid("json")), 200);
  },
);

adminContentRoutes.openapi(
  createRoute({
    method: "delete",
    path: ITEM_PATH,
    tags: [TAG],
    summary: "Delete permanently, with its revisions. Admin only.",
    request: { params: itemParams },
    responses: { 200: jsonContent(okResponseSchema, "Deleted"), ...ERRORS },
  }),
  async (c) => {
    const { type, id } = c.req.valid("param");
    await content.deleteContent(requireActor(c), type, id);
    return c.json({ ok: true as const }, 200);
  },
);

const ACTIONS = {
  publish: { run: content.publishContent, summary: "Validate the draft strictly, make it live, snapshot a revision and refresh web. Editor or above." },
  unpublish: { run: content.unpublishContent, summary: "Take the item off the public site (draft is kept). Editor or above." },
  archive: { run: content.archiveContent, summary: "Take offline and hide from default lists. Editor or above." },
  unarchive: { run: content.unarchiveContent, summary: "Move an archived item back to drafts. Editor or above." },
} as const;

for (const [action, { run, summary }] of Object.entries(ACTIONS)) {
  adminContentRoutes.openapi(
    createRoute({
      method: "post",
      path: `${ITEM_PATH}/${action}`,
      tags: [TAG],
      summary,
      request: { params: itemParams },
      responses: { 200: jsonContent(publishResponseSchema, PUBLISH_RESULT), ...ERRORS },
    }),
    async (c) => {
      const { type, id } = c.req.valid("param");
      return c.json(await run(requireActor(c), type, id), 200);
    },
  );
}

adminContentRoutes.openapi(
  createRoute({
    method: "post",
    path: `${ITEM_PATH}/duplicate`,
    tags: [TAG],
    summary: "Copy the draft into a new draft item. Contributor or above.",
    request: { params: itemParams },
    responses: { 201: jsonContent(contentDetailSchema, "The copy"), ...ERRORS },
  }),
  async (c) => {
    const { type, id } = c.req.valid("param");
    return c.json(await content.duplicateContent(requireActor(c), type, id), 201);
  },
);

adminContentRoutes.openapi(
  createRoute({
    method: "get",
    path: `${ITEM_PATH}/revisions`,
    tags: [TAG],
    summary: "Published versions, newest first (max 50). Any CMS role.",
    request: { params: itemParams },
    responses: { 200: jsonContent(revisionListResponseSchema, "Revisions"), ...ERRORS },
  }),
  async (c) => {
    const { type, id } = c.req.valid("param");
    return c.json({ items: await content.listRevisions(requireActor(c), type, id) }, 200);
  },
);

adminContentRoutes.openapi(
  createRoute({
    method: "get",
    path: `${ITEM_PATH}/revisions/{revisionId}`,
    tags: [TAG],
    summary: "One revision with its payload, for comparing. Any CMS role.",
    request: { params: revisionParams },
    responses: { 200: jsonContent(revisionDetailSchema, "The revision"), ...ERRORS },
  }),
  async (c) => {
    const { type, id, revisionId } = c.req.valid("param");
    return c.json(await content.getRevision(requireActor(c), type, id, revisionId), 200);
  },
);

adminContentRoutes.openapi(
  createRoute({
    method: "post",
    path: `${ITEM_PATH}/revisions/{revisionId}/restore`,
    tags: [TAG],
    summary: "Copy a revision into the draft (not live until published). Contributor or above.",
    request: { params: revisionParams },
    responses: { 200: jsonContent(contentDetailSchema, DETAIL), ...ERRORS },
  }),
  async (c) => {
    const { type, id, revisionId } = c.req.valid("param");
    return c.json(await content.restoreRevision(requireActor(c), type, id, revisionId), 200);
  },
);
