import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client";
import type { AppEnv } from "../lib/context";
import { jsonContent } from "../lib/openapi";

const healthSchema = z.object({ status: z.enum(["ok", "degraded"]), db: z.boolean(), time: z.string() });

export const healthRoutes = new OpenAPIHono<AppEnv>();

healthRoutes.openapi(
  createRoute({
    method: "get",
    path: "/health",
    tags: ["Health"],
    summary: "Liveness plus a database round trip. 503 when the database is unreachable.",
    responses: {
      200: jsonContent(healthSchema, "Healthy"),
      503: jsonContent(healthSchema, "Database unreachable"),
    },
  }),
  async (c) => {
    const time = new Date().toISOString();
    try {
      await db().execute(sql`select 1`);
      return c.json({ status: "ok" as const, db: true, time }, 200);
    } catch {
      return c.json({ status: "degraded" as const, db: false, time }, 503);
    }
  },
);
