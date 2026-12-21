import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import {
  SINGLETON_KEYS,
  revisionDetailSchema,
  revisionListResponseSchema,
  saveResponseSchema,
  singletonDetailSchema,
  singletonPublishResponseSchema,
  updateSingletonRequestSchema,
} from "@create/contract";
import { z } from "zod";
import type { AppEnv } from "../lib/context";
import { ERRORS, jsonBody, jsonContent } from "../lib/openapi";
import { requireActor } from "../middleware/context";
import * as singletons from "../services/singletons";
import { validationHook } from "./hook";

const TAG = "Admin: homepage, navigation, settings";
const keyParam = z.object({ key: z.enum(SINGLETON_KEYS) });
const PATH = "/v1/admin/singletons/{key}";
const revisionParams = keyParam.extend({ revisionId: z.uuid() });

export const adminSingletonRoutes = new OpenAPIHono<AppEnv>({ defaultHook: validationHook });

adminSingletonRoutes.openapi(
  createRoute({
    method: "get",
    path: PATH,
    tags: [TAG],
    summary: "Get draft and published. Any CMS role.",
    request: { params: keyParam },
    responses: { 200: jsonContent(singletonDetailSchema, "The singleton"), ...ERRORS },
  }),
  async (c) => c.json(await singletons.getSingleton(requireActor(c), c.req.valid("param").key), 200),
);

adminSingletonRoutes.openapi(
  createRoute({
    method: "patch",
    path: PATH,
    tags: [TAG],
    summary: "Autosave the draft (409 on stale expectedUpdatedAt). Homepage/navigation: editor+. Site settings: admin.",
    request: { params: keyParam, body: jsonBody(updateSingletonRequestSchema) },
    responses: { 200: jsonContent(saveResponseSchema, "Saved"), ...ERRORS },
  }),
  async (c) =>
    c.json(await singletons.updateSingletonDraft(requireActor(c), c.req.valid("param").key, c.req.valid("json")), 200),
);

adminSingletonRoutes.openapi(
  createRoute({
    method: "post",
    path: `${PATH}/publish`,
    tags: [TAG],
    summary: "Publish the draft and refresh web. Homepage/navigation: editor+. Site settings: admin.",
    request: { params: keyParam },
    responses: { 200: jsonContent(singletonPublishResponseSchema, "Published"), ...ERRORS },
  }),
  async (c) => c.json(await singletons.publishSingleton(requireActor(c), c.req.valid("param").key), 200),
);

adminSingletonRoutes.openapi(
  createRoute({
    method: "get",
    path: `${PATH}/revisions`,
    tags: [TAG],
    summary: "Published versions, newest first. Any CMS role.",
    request: { params: keyParam },
    responses: { 200: jsonContent(revisionListResponseSchema, "Revisions"), ...ERRORS },
  }),
  async (c) => c.json({ items: await singletons.listSingletonRevisions(requireActor(c), c.req.valid("param").key) }, 200),
);

adminSingletonRoutes.openapi(
  createRoute({
    method: "get",
    path: `${PATH}/revisions/{revisionId}`,
    tags: [TAG],
    summary: "One revision with its payload, for viewing. Any CMS role.",
    request: { params: revisionParams },
    responses: { 200: jsonContent(revisionDetailSchema, "The revision"), ...ERRORS },
  }),
  async (c) => {
    const { key, revisionId } = c.req.valid("param");
    return c.json(await singletons.getSingletonRevision(requireActor(c), key, revisionId), 200);
  },
);

adminSingletonRoutes.openapi(
  createRoute({
    method: "post",
    path: `${PATH}/revisions/{revisionId}/restore`,
    tags: [TAG],
    summary: "Copy a revision into the draft.",
    request: { params: revisionParams },
    responses: { 200: jsonContent(singletonDetailSchema, "The singleton"), ...ERRORS },
  }),
  async (c) => {
    const { key, revisionId } = c.req.valid("param");
    return c.json(await singletons.restoreSingletonRevision(requireActor(c), key, revisionId), 200);
  },
);
