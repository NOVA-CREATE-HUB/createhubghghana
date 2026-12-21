import { errorResponseSchema } from "@create/contract";
import type { ZodType } from "zod";

export const jsonContent = <T extends ZodType>(schema: T, description: string) => ({
  content: { "application/json": { schema } },
  description,
});

export const jsonBody = <T extends ZodType>(schema: T) => ({
  content: { "application/json": { schema } },
  required: true,
});

const err = (description: string) => jsonContent(errorResponseSchema, description);

/** Standard error responses, documented on every route. */
export const ERRORS = {
  400: err("Invalid input. `fields` maps field paths to messages."),
  401: err("Not signed in"),
  403: err("Signed in, but this role can't do this (or the Origin isn't allowed)"),
  404: err("Not found"),
  409: err("Conflict: stale `expectedUpdatedAt`, duplicate slug or email, or the item is in use"),
  429: err("Rate limited; see Retry-After"),
} as const;

export const PUBLIC_ERRORS = { 400: ERRORS[400], 404: ERRORS[404], 429: ERRORS[429] } as const;

export const UPLOAD_ERRORS = {
  413: err("Too large for its type"),
  415: err("Type not allowed (e.g. SVG) or not recognised"),
} as const;
