import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { SUBMISSION_TYPES, submitFormResponseSchema } from "@create/contract";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import type { AppEnv } from "../lib/context";
import { ApiError } from "../lib/errors";
import { jsonContent, PUBLIC_ERRORS } from "../lib/openapi";
import { submitForm } from "../services/submissions";
import { validationHook } from "./hook";

export const formRoutes = new OpenAPIHono<AppEnv>({ defaultHook: validationHook });

formRoutes.openapi(
  createRoute({
    method: "post",
    path: "/v1/forms/{type}",
    tags: ["Public forms"],
    summary:
      "Submit a public form. Body: the matching @create/contract form schema (e.g. contactFormSchema). Unknown fields are dropped; a filled `website` honeypot gets a fake success. 10 per 10 minutes per IP. 400 VALIDATION returns `fields` for each problem.",
    middleware: [
      bodyLimit({
        maxSize: 32 * 1024,
        onError: () => {
          throw new ApiError("PAYLOAD_TOO_LARGE", "That's more text than this form accepts");
        },
      }),
    ] as const,
    request: {
      params: z.object({ type: z.enum(SUBMISSION_TYPES) }),
      // Validated per type in the service, so the error messages are the form's own.
      body: { content: { "application/json": { schema: z.record(z.string(), z.unknown()) } }, required: true },
    },
    responses: { 200: jsonContent(submitFormResponseSchema, "Received"), ...PUBLIC_ERRORS },
  }),
  async (c) => {
    const result = await submitForm(c.req.valid("param").type, c.req.valid("json"), {
      ipHash: c.get("ipHash"),
      userAgent: c.get("userAgent"),
    });
    return c.json(result, 200);
  },
);
