import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import {
  okResponseSchema,
  submissionDetailSchema,
  submissionListQuerySchema,
  submissionListResponseSchema,
  updateSubmissionRequestSchema,
} from "@create/contract";
import { z } from "zod";
import type { AppEnv } from "../lib/context";
import { ERRORS, jsonBody, jsonContent } from "../lib/openapi";
import { requireActor } from "../middleware/context";
import * as submissions from "../services/submissions";
import { validationHook } from "./hook";

const TAG = "Admin: form submissions";
const idParam = z.object({ id: z.uuid() });
const ITEM = "/v1/admin/submissions/{id}";

export const adminSubmissionRoutes = new OpenAPIHono<AppEnv>({ defaultHook: validationHook });

adminSubmissionRoutes.openapi(
  createRoute({
    method: "get",
    path: "/v1/admin/submissions",
    tags: [TAG],
    summary: "Inbox: filter by form type, status, date range (from/to inclusive, YYYY-MM-DD) and text. Any CMS role.",
    request: { query: submissionListQuerySchema },
    responses: { 200: jsonContent(submissionListResponseSchema, "A page of submissions with counts per status"), ...ERRORS },
  }),
  async (c) => c.json(await submissions.listSubmissions(requireActor(c), c.req.valid("query")), 200),
);

adminSubmissionRoutes.openapi(
  createRoute({
    method: "get",
    path: "/v1/admin/submissions/export.csv",
    tags: [TAG],
    summary:
      "Download a CSV (UTF-8 with BOM, formula-injection safe) using the same filters as the inbox. Editor or above; viewers and contributors get 403.",
    request: { query: submissionListQuerySchema.omit({ page: true, pageSize: true }) },
    responses: {
      200: { content: { "text/csv": { schema: z.string() } }, description: "CSV file" },
      ...ERRORS,
    },
  }),
  async (c) => {
    const result = await submissions.exportSubmissionsCsv(requireActor(c), c.req.valid("query"));
    return c.body(result.csv, 200, {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${result.filename}"`,
      "X-Row-Count": String(result.rows),
    });
  },
);

adminSubmissionRoutes.openapi(
  createRoute({
    method: "get",
    path: ITEM,
    tags: [TAG],
    summary: "One submission with its full payload and notes. Any CMS role.",
    request: { params: idParam },
    responses: { 200: jsonContent(submissionDetailSchema, "The submission"), ...ERRORS },
  }),
  async (c) => c.json(await submissions.getSubmission(requireActor(c), c.req.valid("param").id), 200),
);

adminSubmissionRoutes.openapi(
  createRoute({
    method: "patch",
    path: ITEM,
    tags: [TAG],
    summary: "Change status and/or internal notes. Editor or above.",
    request: { params: idParam, body: jsonBody(updateSubmissionRequestSchema) },
    responses: { 200: jsonContent(submissionDetailSchema, "Updated"), ...ERRORS },
  }),
  async (c) =>
    c.json(await submissions.updateSubmission(requireActor(c), c.req.valid("param").id, c.req.valid("json")), 200),
);

adminSubmissionRoutes.openapi(
  createRoute({
    method: "delete",
    path: ITEM,
    tags: [TAG],
    summary: "Erase a submission (data-removal requests). Admin only.",
    request: { params: idParam },
    responses: { 200: jsonContent(okResponseSchema, "Deleted"), ...ERRORS },
  }),
  async (c) => {
    await submissions.deleteSubmission(requireActor(c), c.req.valid("param").id);
    return c.json({ ok: true as const }, 200);
  },
);
