import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context } from "hono";
import { env } from "../env";

/**
 * Client IP. Each trusted proxy (web's rewrite, a platform edge) appends the
 * address it saw to X-Forwarded-For, so we read N entries from the right
 * instead of trusting the client-controlled leftmost value.
 */
export function clientIp(c: Context): string {
  const hops = env().TRUSTED_PROXY_HOPS;
  const forwarded = c.req.header("x-forwarded-for");
  if (hops > 0 && forwarded) {
    const parts = forwarded
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const candidate = parts[Math.max(0, parts.length - hops)];
    if (candidate) return candidate;
  }
  try {
    return getConnInfo(c).remote.address ?? "unknown";
  } catch {
    // app.request() in tests has no socket.
    return "unknown";
  }
}

export function userAgent(c: Context): string {
  return (c.req.header("user-agent") ?? "").slice(0, 300);
}
