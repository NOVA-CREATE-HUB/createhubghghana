import type { Hook } from "@hono/zod-openapi";
import type { AppEnv } from "../lib/context";
import { ApiError, zodFields } from "../lib/errors";

/** Request validation failures become 400 VALIDATION with per-field messages. */
export const validationHook: Hook<unknown, AppEnv, string, unknown> = (result) => {
  if (!result.success) {
    throw new ApiError("VALIDATION", "Some fields need attention", zodFields(result.error));
  }
};
