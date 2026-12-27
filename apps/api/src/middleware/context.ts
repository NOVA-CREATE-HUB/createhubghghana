import type { MiddlewareHandler } from "hono";
import { getCookie } from "hono/cookie";
import { readSession, SESSION_COOKIE } from "../auth/sessions";
import type { Actor, AppEnv } from "../lib/context";
import { ApiError } from "../lib/errors";
import { clientIp, userAgent } from "../lib/request";
import { hashIp } from "../lib/crypto";

/** Request metadata and the signed-in user (if any). Never throws for a bad cookie: the route decides. */
export const requestContext: MiddlewareHandler<AppEnv> = async (c, next) => {
  const ip = clientIp(c);
  c.set("ip", ip);
  c.set("ipHash", hashIp(ip));
  c.set("userAgent", userAgent(c));
  c.set("user", getCookie(c, SESSION_COOKIE) ? await readSession(c) : null);
  await next();
};

type Ctx = { get: <K extends "user" | "ipHash">(key: K) => AppEnv["Variables"][K] };

/** The acting user, or 401. Every admin route calls this; role checks happen in the services. */
export function requireActor(c: Ctx): Actor {
  const user = c.get("user");
  if (!user) throw new ApiError("UNAUTHENTICATED", "Sign in to continue");
  return { user, ipHash: c.get("ipHash") };
}
