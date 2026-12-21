import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import {
  auditListQuerySchema,
  auditListResponseSchema,
  createUserRequestSchema,
  dashboardResponseSchema,
  okResponseSchema,
  updateUserRequestSchema,
  userListResponseSchema,
  userSchema,
} from "@create/contract";
import { z } from "zod";
import type { AppEnv } from "../lib/context";
import { ERRORS, jsonBody, jsonContent } from "../lib/openapi";
import { requireActor } from "../middleware/context";
import { dashboard, listAudit } from "../services/dashboard";
import * as users from "../services/users";
import { validationHook } from "./hook";

const TAG = "Admin: users, audit, dashboard";
const idParam = z.object({ id: z.uuid() });
const ITEM = "/v1/admin/users/{id}";

export const adminUserRoutes = new OpenAPIHono<AppEnv>({ defaultHook: validationHook });

adminUserRoutes.openapi(
  createRoute({
    method: "get",
    path: "/v1/admin/dashboard",
    tags: [TAG],
    summary: "Counts per content type and status, new submissions, unverified stats, recent activity. Any CMS role.",
    responses: { 200: jsonContent(dashboardResponseSchema, "Dashboard"), ...ERRORS },
  }),
  async (c) => c.json(await dashboard(requireActor(c)), 200),
);

adminUserRoutes.openapi(
  createRoute({
    method: "get",
    path: "/v1/admin/audit",
    tags: [TAG],
    summary: "Audit trail, newest first; filter by entityType/entityId. Editor or above.",
    request: { query: auditListQuerySchema },
    responses: { 200: jsonContent(auditListResponseSchema, "A page of audit entries"), ...ERRORS },
  }),
  async (c) => c.json(await listAudit(requireActor(c), c.req.valid("query")), 200),
);

adminUserRoutes.openapi(
  createRoute({
    method: "get",
    path: "/v1/admin/users",
    tags: [TAG],
    summary: "All CMS users. Admin only.",
    responses: { 200: jsonContent(userListResponseSchema, "Users"), ...ERRORS },
  }),
  async (c) => c.json({ items: await users.listUsers(requireActor(c)) }, 200),
);

adminUserRoutes.openapi(
  createRoute({
    method: "post",
    path: "/v1/admin/users",
    tags: [TAG],
    summary: "Add a user with an initial password (12+ characters). Admin only.",
    request: { body: jsonBody(createUserRequestSchema) },
    responses: { 201: jsonContent(userSchema, "Created"), ...ERRORS },
  }),
  async (c) => c.json(await users.createUser(requireActor(c), c.req.valid("json")), 201),
);

adminUserRoutes.openapi(
  createRoute({
    method: "patch",
    path: ITEM,
    tags: [TAG],
    summary: "Rename, change role, deactivate or reset password. The last active admin can't be demoted. Admin only.",
    request: { params: idParam, body: jsonBody(updateUserRequestSchema) },
    responses: { 200: jsonContent(userSchema, "Updated"), ...ERRORS },
  }),
  async (c) => c.json(await users.updateUser(requireActor(c), c.req.valid("param").id, c.req.valid("json")), 200),
);

adminUserRoutes.openapi(
  createRoute({
    method: "delete",
    path: ITEM,
    tags: [TAG],
    summary: "Remove a user (their content stays). Admin only.",
    request: { params: idParam },
    responses: { 200: jsonContent(okResponseSchema, "Deleted"), ...ERRORS },
  }),
  async (c) => {
    await users.deleteUser(requireActor(c), c.req.valid("param").id);
    return c.json({ ok: true as const }, 200);
  },
);
