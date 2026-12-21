import {
  CONTENT_STATUSES,
  CONTENT_TYPES,
  MEDIA_KINDS,
  ROLES,
  SINGLETON_KEYS,
  SUBMISSION_STATUSES,
  SUBMISSION_TYPES,
} from "@create/contract";
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Everything lives in the `app` schema, not `public`: on Supabase, `public` is
 * exposed through the Data API to anyone holding the publishable key. RLS is
 * enabled on every table with no policies; the API connects as the owner.
 */
export const app = pgSchema("app");

export const roleEnum = app.enum("role", ROLES);
export const contentTypeEnum = app.enum("content_type", CONTENT_TYPES);
export const contentStatusEnum = app.enum("content_status", CONTENT_STATUSES);
export const singletonKeyEnum = app.enum("singleton_key", SINGLETON_KEYS);
export const mediaKindEnum = app.enum("media_kind", MEDIA_KINDS);
export const submissionTypeEnum = app.enum("submission_type", SUBMISSION_TYPES);
export const submissionStatusEnum = app.enum("submission_status", SUBMISSION_STATUSES);

// Millisecond precision so `updatedAt` round-trips exactly through JSON for
// optimistic-concurrency checks.
const ts = (name: string) => timestamp(name, { withTimezone: true, precision: 3 });
const createdAt = () => ts("created_at").notNull().defaultNow();
const updatedAt = () => ts("updated_at").notNull().defaultNow();

type Json = Record<string, unknown>;

export const users = app.table("users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Stored lower-cased. */
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: roleEnum("role").notNull().default("viewer"),
    isActive: boolean("is_active").notNull().default(true),
    lastLoginAt: ts("last_login_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("users_email_key").on(t.email), check("users_email_lower", sql`${t.email} = lower(${t.email})`)],
).enableRLS();

export const sessions = app.table("sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** SHA-256 of the cookie token; the token itself is never stored. */
    tokenHash: text("token_hash").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    lastSeenAt: ts("last_seen_at").notNull().defaultNow(),
    expiresAt: ts("expires_at").notNull(),
    ipHash: text("ip_hash").notNull().default(""),
    userAgent: text("user_agent").notNull().default(""),
  },
  (t) => [
    uniqueIndex("sessions_token_hash_key").on(t.tokenHash),
    index("sessions_user_idx").on(t.userId),
    index("sessions_expires_idx").on(t.expiresAt),
  ],
).enableRLS();

export const contentItems = app.table("content_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: contentTypeEnum("type").notNull(),
    slug: text("slug").notNull(),
    /** Denormalised from `draft.title` for admin lists and search. */
    title: text("title").notNull().default(""),
    status: contentStatusEnum("status").notNull().default("draft"),
    isDemo: boolean("is_demo").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    draft: jsonb("draft").$type<Json>().notNull(),
    published: jsonb("published").$type<Json>(),
    publishedAt: ts("published_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  },
  (t) => [
    uniqueIndex("content_type_slug_key").on(t.type, t.slug),
    index("content_type_status_idx").on(t.type, t.status),
    index("content_type_order_idx").on(t.type, t.sortOrder),
    index("content_updated_idx").on(t.updatedAt),
    check("content_slug_format", sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
  ],
).enableRLS();

export const singletons = app.table("singletons", {
  key: singletonKeyEnum("key").primaryKey(),
  status: contentStatusEnum("status").notNull().default("draft"),
  draft: jsonb("draft").$type<Json>().notNull(),
  published: jsonb("published").$type<Json>(),
  publishedAt: ts("published_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
}).enableRLS();

export const revisions = app.table("revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    contentId: uuid("content_id").references(() => contentItems.id, { onDelete: "cascade" }),
    singletonKey: singletonKeyEnum("singleton_key").references(() => singletons.key, { onDelete: "cascade" }),
    slug: text("slug"),
    payload: jsonb("payload").$type<Json>().notNull(),
    note: text("note").notNull().default(""),
    createdAt: createdAt(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  },
  (t) => [
    index("revisions_content_idx").on(t.contentId, t.createdAt),
    index("revisions_singleton_idx").on(t.singletonKey, t.createdAt),
    check("revisions_one_owner", sql`(${t.contentId} IS NULL) <> (${t.singletonKey} IS NULL)`),
  ],
).enableRLS();

export const media = app.table("media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Storage key, e.g. "2026/12/3f9c…e1.webp". Random, never reused. */
    key: text("key").notNull(),
    originalFilename: text("original_filename").notNull().default(""),
    mime: text("mime").notNull(),
    kind: mediaKindEnum("kind").notNull(),
    size: integer("size").notNull(),
    width: integer("width"),
    height: integer("height"),
    alt: text("alt").notNull().default(""),
    caption: text("caption").notNull().default(""),
    credit: text("credit").notNull().default(""),
    licence: text("licence").notNull().default(""),
    folder: text("folder").notNull().default(""),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    isDemo: boolean("is_demo").notNull().default(false),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("media_key_key").on(t.key),
    index("media_folder_idx").on(t.folder),
    index("media_kind_idx").on(t.kind),
    index("media_created_idx").on(t.createdAt),
  ],
).enableRLS();

export const formSubmissions = app.table("form_submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: submissionTypeEnum("type").notNull(),
    status: submissionStatusEnum("status").notNull().default("new"),
    payload: jsonb("payload").$type<Json>().notNull(),
    programmeId: uuid("programme_id").references(() => contentItems.id, { onDelete: "set null" }),
    eventId: uuid("event_id").references(() => contentItems.id, { onDelete: "set null" }),
    notes: text("notes").notNull().default(""),
    ipHash: text("ip_hash").notNull().default(""),
    userAgent: text("user_agent").notNull().default(""),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  },
  (t) => [
    index("submissions_type_status_idx").on(t.type, t.status, t.createdAt),
    index("submissions_created_idx").on(t.createdAt),
    index("submissions_event_idx").on(t.eventId),
    index("submissions_programme_idx").on(t.programmeId),
  ],
).enableRLS();

export const auditLog = app.table("audit_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    at: ts("at").notNull().defaultNow(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    /** Snapshot, so the trail survives the user being deleted. */
    actorName: text("actor_name").notNull().default(""),
    actorEmail: text("actor_email").notNull().default(""),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    summary: text("summary").notNull().default(""),
    diff: jsonb("diff").$type<Json>(),
    ipHash: text("ip_hash").notNull().default(""),
  },
  (t) => [index("audit_at_idx").on(t.at), index("audit_entity_idx").on(t.entityType, t.entityId)],
).enableRLS();

export const rateLimits = app.table("rate_limits",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull().default(0),
    resetAt: ts("reset_at").notNull(),
  },
  (t) => [index("rate_limits_reset_idx").on(t.resetAt)],
).enableRLS();

export type UserRow = typeof users.$inferSelect;
export type ContentRow = typeof contentItems.$inferSelect;
export type SingletonRow = typeof singletons.$inferSelect;
export type MediaRow = typeof media.$inferSelect;
export type SubmissionRow = typeof formSubmissions.$inferSelect;
export type AuditRow = typeof auditLog.$inferSelect;
