import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  API_PORT: z.coerce.number().int().default(4000),
  ALLOWED_ORIGINS: z
    .string()
    .default("http://localhost:3000")
    .transform((v) =>
      v
        .split(",")
        .map((o) => o.trim().replace(/\/$/, ""))
        .filter(Boolean),
    ),
  WEB_REVALIDATE_URL: z.string().default(""),
  REVALIDATE_SECRET: z.string().default(""),
  STORAGE_DRIVER: z.enum(["local", "supabase"]).default("local"),
  STORAGE_DIR: z.string().default("./storage"),
  /** Prefix for local media URLs. Relative by default so it works through web's /api rewrite. */
  MEDIA_PUBLIC_BASE: z.string().default("/api/v1/media/file"),
  SUPABASE_URL: z.string().default(""),
  SUPABASE_SERVICE_ROLE_KEY: z.string().default(""),
  SUPABASE_STORAGE_BUCKET: z.string().default("media"),
  /** How many proxies sit in front of the API (web's rewrite counts as one). */
  TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  COOKIE_SECURE: z
    .enum(["true", "false", ""])
    .default("")
    .transform((v) => (v === "" ? undefined : v === "true")),
  /** Public form submissions allowed per IP per 10 minutes. Raise only for local e2e runs. */
  FORM_RATE_LIMIT: z.coerce.number().int().min(1).max(100000).default(10),
  LOG_LEVEL: z.enum(["silent", "info"]).default("info"),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

/** Parsed lazily so tests can set process.env before first use. */
export function env(): Env {
  if (!cached) {
    const parsed = envSchema.safeParse(process.env);
    if (!parsed.success) {
      const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
      throw new Error(`Invalid environment: ${problems}`);
    }
    cached = parsed.data;
  }
  return cached;
}

export function isProduction(): boolean {
  return env().NODE_ENV === "production";
}
