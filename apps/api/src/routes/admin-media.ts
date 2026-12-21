import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import {
  mediaDetailSchema,
  mediaListQuerySchema,
  mediaListResponseSchema,
  mediaSchema,
  mediaUpdateRequestSchema,
  okResponseSchema,
} from "@create/contract";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import type { AppEnv } from "../lib/context";
import { ApiError } from "../lib/errors";
import { ERRORS, jsonBody, jsonContent, UPLOAD_ERRORS } from "../lib/openapi";
import { requireActor } from "../middleware/context";
import * as media from "../services/media";
import { validationHook } from "./hook";

const TAG = "Admin: media";
const idParam = z.object({ id: z.uuid() });
const ITEM = "/v1/admin/media/{id}";
const MAX_UPLOAD_BYTES = 51 * 1024 * 1024;

const uploadLimit = bodyLimit({
  maxSize: MAX_UPLOAD_BYTES,
  onError: () => {
    throw new ApiError("PAYLOAD_TOO_LARGE", "This file is too large. The limit is 50 MB for video.");
  },
});

async function readFile(form: FormData): Promise<{ bytes: Uint8Array; filename: string }> {
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError("VALIDATION", "Choose a file to upload", { file: "Choose a file" });
  return { bytes: new Uint8Array(await file.arrayBuffer()), filename: file.name };
}

const uploadForm = z.object({
  file: z.any().describe("The file (binary)"),
  alt: z.string().max(300).optional(),
  caption: z.string().max(500).optional(),
  credit: z.string().max(200).optional(),
  licence: z.string().max(200).optional(),
  folder: z.string().max(80).optional(),
  isDemo: z.enum(["true", "false"]).optional(),
});

const textField = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value : undefined;
};

export const adminMediaRoutes = new OpenAPIHono<AppEnv>({ defaultHook: validationHook });

adminMediaRoutes.openapi(
  createRoute({
    method: "get",
    path: "/v1/admin/media",
    tags: [TAG],
    summary: "List and search the library (filename, alt, caption), by folder and kind. Any CMS role.",
    request: { query: mediaListQuerySchema },
    responses: { 200: jsonContent(mediaListResponseSchema, "A page of media"), ...ERRORS },
  }),
  async (c) => c.json(await media.listMedia(requireActor(c), c.req.valid("query")), 200),
);

adminMediaRoutes.openapi(
  createRoute({
    method: "post",
    path: "/v1/admin/media",
    tags: [TAG],
    summary:
      "Upload one file as multipart/form-data. Type is detected from the bytes. Images (JPEG/PNG/WebP/AVIF, ≤10 MB) are re-encoded to WebP without EXIF; PDF ≤20 MB; MP4/WebM ≤50 MB. SVG is refused. Contributor or above.",
    middleware: [uploadLimit] as const,
    request: { body: { content: { "multipart/form-data": { schema: uploadForm } }, required: true } },
    responses: {
      201: jsonContent(mediaSchema, "Stored"),
      ...UPLOAD_ERRORS,
      ...ERRORS,
    },
  }),
  async (c) => {
    const actor = requireActor(c);
    const form = await c.req.formData();
    const created = await media.uploadMedia(actor, {
      ...(await readFile(form)),
      alt: textField(form, "alt"),
      caption: textField(form, "caption"),
      credit: textField(form, "credit"),
      licence: textField(form, "licence"),
      folder: textField(form, "folder"),
      isDemo: textField(form, "isDemo") === "true",
    });
    return c.json(created, 201);
  },
);

adminMediaRoutes.openapi(
  createRoute({
    method: "get",
    path: ITEM,
    tags: [TAG],
    summary: "One file with everywhere it is used. Any CMS role.",
    request: { params: idParam },
    responses: { 200: jsonContent(mediaDetailSchema, "The file and its usage"), ...ERRORS },
  }),
  async (c) => c.json(await media.getMedia(requireActor(c), c.req.valid("param").id), 200),
);

adminMediaRoutes.openapi(
  createRoute({
    method: "patch",
    path: ITEM,
    tags: [TAG],
    summary: "Edit alt text, caption, credit, licence, folder, tags, demo flag. Live immediately. Contributor or above.",
    request: { params: idParam, body: jsonBody(mediaUpdateRequestSchema) },
    responses: { 200: jsonContent(mediaSchema, "Updated"), ...ERRORS },
  }),
  async (c) => c.json(await media.updateMedia(requireActor(c), c.req.valid("param").id, c.req.valid("json")), 200),
);

adminMediaRoutes.openapi(
  createRoute({
    method: "delete",
    path: ITEM,
    tags: [TAG],
    summary: "Delete a file. Refused with 409 IN_USE (details.usage lists where) while anything references it. Editor or above.",
    request: { params: idParam },
    responses: { 200: jsonContent(okResponseSchema, "Deleted"), ...ERRORS },
  }),
  async (c) => {
    await media.deleteMedia(requireActor(c), c.req.valid("param").id);
    return c.json({ ok: true as const }, 200);
  },
);

adminMediaRoutes.openapi(
  createRoute({
    method: "post",
    path: `${ITEM}/file`,
    tags: [TAG],
    summary:
      "Replace the stored file (multipart `file`), keeping the id, metadata and every reference. Same checks as upload; must be the same kind (image→image). Contributor or above.",
    middleware: [uploadLimit] as const,
    request: {
      params: idParam,
      body: { content: { "multipart/form-data": { schema: z.object({ file: z.any().describe("The file (binary)") }) } }, required: true },
    },
    responses: { 200: jsonContent(mediaSchema, "Replaced"), ...UPLOAD_ERRORS, ...ERRORS },
  }),
  async (c) => {
    const actor = requireActor(c);
    const file = await readFile(await c.req.formData());
    return c.json(await media.replaceMediaFile(actor, c.req.valid("param").id, file), 200);
  },
);
