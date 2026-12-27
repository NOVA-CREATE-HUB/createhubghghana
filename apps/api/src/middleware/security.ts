import type { MiddlewareHandler } from "hono";
import { env } from "../env";
import { ApiError } from "../lib/errors";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** Routes that take multipart/form-data instead of JSON. */
const MULTIPART_PATHS = [/^\/v1\/admin\/media\/?$/, /^\/v1\/admin\/media\/[0-9a-f-]{36}\/file$/];

function hasBody(headers: Headers): boolean {
  const length = headers.get("content-length");
  return headers.has("transfer-encoding") || (length !== null && length !== "0");
}

function contentTypeAllowed(path: string, contentType: string): boolean {
  const type = contentType.split(";")[0].trim().toLowerCase();
  if (type === "application/json") return true;
  return type === "multipart/form-data" && MULTIPART_PATHS.some((p) => p.test(path));
}

/**
 * CSRF guard for cookie-authenticated mutations: the Origin must be one we
 * trust, and bodies must be JSON (or multipart for uploads), which a
 * cross-site HTML form can't send without a CORS preflight.
 */
export const csrfGuard: MiddlewareHandler = async (c, next) => {
  if (!MUTATING.has(c.req.method)) return next();
  const origin = c.req.header("origin")?.replace(/\/$/, "");
  if (!origin || !env().ALLOWED_ORIGINS.includes(origin)) {
    throw new ApiError("FORBIDDEN", "This request came from a site that isn't allowed to make changes");
  }
  const contentType = c.req.header("content-type");
  if (contentType && !contentTypeAllowed(c.req.path, contentType)) {
    throw new ApiError("UNSUPPORTED_MEDIA_TYPE", "Send the request body as JSON");
  }
  if (!contentType && hasBody(c.req.raw.headers)) {
    throw new ApiError("UNSUPPORTED_MEDIA_TYPE", "Send the request body as JSON");
  }
  return next();
};

const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'";

export const securityHeaders: MiddlewareHandler = async (c, next) => {
  await next();
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "no-referrer");
  c.header("Cross-Origin-Resource-Policy", "same-site");
  if (!c.req.path.startsWith("/docs")) {
    c.header("Content-Security-Policy", API_CSP);
    c.header("X-Frame-Options", "DENY");
  }
  if (!c.res.headers.has("Cache-Control")) c.header("Cache-Control", "no-store");
};
