import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { changePasswordRequestSchema, loginRequestSchema, meResponseSchema, okResponseSchema } from "@create/contract";
import { bodyLimit } from "hono/body-limit";
import { toSessionUser } from "../auth/permissions";
import { clearSessionCookie } from "../auth/sessions";
import type { AppEnv } from "../lib/context";
import { ApiError } from "../lib/errors";
import { ERRORS, jsonBody, jsonContent } from "../lib/openapi";
import { requireActor } from "../middleware/context";
import { changeOwnPassword, login, logout } from "../services/auth";
import { validationHook } from "./hook";

const TAG = "Auth";
const small = bodyLimit({
  maxSize: 8 * 1024,
  onError: () => {
    throw new ApiError("PAYLOAD_TOO_LARGE", "Request too large");
  },
});

export const authRoutes = new OpenAPIHono<AppEnv>({ defaultHook: validationHook });

authRoutes.openapi(
  createRoute({
    method: "post",
    path: "/v1/auth/login",
    tags: [TAG],
    summary:
      "Sign in. Sets the httpOnly `chg_session` cookie. Wrong email, wrong password and deactivated accounts all get the same 401 message. Rate limited per IP and per email.",
    middleware: [small] as const,
    request: { body: jsonBody(loginRequestSchema) },
    responses: { 200: jsonContent(meResponseSchema, "Signed in"), ...ERRORS },
  }),
  async (c) => {
    const user = await login(c, c.req.valid("json"), { ipHash: c.get("ipHash"), userAgent: c.get("userAgent") });
    return c.json({ user: toSessionUser({ ...user, sessionId: "" }) }, 200);
  },
);

authRoutes.openapi(
  createRoute({
    method: "post",
    path: "/v1/auth/logout",
    tags: [TAG],
    summary: "Revoke this session and clear the cookie. Safe to call when already signed out.",
    responses: { 200: jsonContent(okResponseSchema, "Signed out"), ...ERRORS },
  }),
  async (c) => {
    const user = c.get("user");
    if (user) await logout({ user, ipHash: c.get("ipHash") });
    clearSessionCookie(c);
    return c.json({ ok: true as const }, 200);
  },
);

authRoutes.openapi(
  createRoute({
    method: "get",
    path: "/v1/auth/me",
    tags: [TAG],
    summary: "The signed-in user, role and capabilities; 401 when signed out. Web's proxy and preview route call this.",
    responses: { 200: jsonContent(meResponseSchema, "Signed in"), ...ERRORS },
  }),
  (c) => c.json({ user: toSessionUser(requireActor(c).user) }, 200),
);

authRoutes.openapi(
  createRoute({
    method: "post",
    path: "/v1/auth/password",
    tags: [TAG],
    summary: "Change your own password. Signs out every session, including this one.",
    middleware: [small] as const,
    request: { body: jsonBody(changePasswordRequestSchema) },
    responses: { 200: jsonContent(okResponseSchema, "Changed"), ...ERRORS },
  }),
  async (c) => {
    const { currentPassword, newPassword } = c.req.valid("json");
    await changeOwnPassword(requireActor(c), currentPassword, newPassword);
    clearSessionCookie(c);
    return c.json({ ok: true as const }, 200);
  },
);
