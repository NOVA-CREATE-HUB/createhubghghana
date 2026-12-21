import { lt, sql } from "drizzle-orm";
import { db } from "../db/client";
import { rateLimits } from "../db/schema";
import { ApiError } from "../lib/errors";

export interface RateLimitRule {
  /** Namespaced key, e.g. `login:ip:<hash>`. Never a raw IP or e-mail. */
  key: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  retryAfterSeconds: number;
}

/** Fixed-window counter in Postgres; one atomic upsert per hit. */
export async function hit(rule: RateLimitRule): Promise<RateLimitResult> {
  const rows = await db().execute<{ count: number; reset_at: Date | string }>(sql`
    INSERT INTO app.rate_limits (key, count, reset_at)
    VALUES (${rule.key}, 1, now() + make_interval(secs => ${rule.windowSeconds}))
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN app.rate_limits.reset_at <= now() THEN 1 ELSE app.rate_limits.count + 1 END,
      reset_at = CASE WHEN app.rate_limits.reset_at <= now()
        THEN now() + make_interval(secs => ${rule.windowSeconds}) ELSE app.rate_limits.reset_at END
    RETURNING count, reset_at
  `);
  const row = rows[0];
  const resetAt = new Date(row.reset_at);
  return {
    allowed: row.count <= rule.limit,
    count: row.count,
    retryAfterSeconds: Math.max(1, Math.ceil((resetAt.getTime() - Date.now()) / 1000)),
  };
}

/** Throws 429 with Retry-After when the rule is exceeded. */
export async function enforce(rule: RateLimitRule, message: string): Promise<void> {
  const result = await hit(rule);
  if (!result.allowed) {
    throw new ApiError("RATE_LIMITED", message, undefined, { retryAfterSeconds: result.retryAfterSeconds }, {
      "Retry-After": String(result.retryAfterSeconds),
    });
  }
}

/** Current count without incrementing (0 when the window has expired). */
export async function peek(key: string): Promise<RateLimitResult> {
  const rows = await db().execute<{ count: number; reset_at: Date | string }>(
    sql`SELECT count, reset_at FROM app.rate_limits WHERE key = ${key} AND reset_at > now()`,
  );
  const row = rows[0];
  if (!row) return { allowed: true, count: 0, retryAfterSeconds: 0 };
  return {
    allowed: true,
    count: row.count,
    retryAfterSeconds: Math.max(1, Math.ceil((new Date(row.reset_at).getTime() - Date.now()) / 1000)),
  };
}

export async function reset(key: string): Promise<void> {
  await db().execute(sql`DELETE FROM app.rate_limits WHERE key = ${key}`);
}

export async function pruneExpired(): Promise<void> {
  await db().delete(rateLimits).where(lt(rateLimits.resetAt, sql`now() - interval '1 day'`));
}
