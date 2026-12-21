import { z } from "zod";
import {
  CAPABILITIES,
  CONTENT_STATUSES,
  CONTENT_TYPES,
  MEDIA_KINDS,
  ROLES,
  SINGLETON_KEYS,
  SUBMISSION_STATUSES,
  SUBMISSION_TYPES,
} from "./enums";
import { slugSchema } from "./primitives";

/**
 * Request and response shapes for the REST API (`/v1/...`).
 * The API validates its own responses against these in tests, and web's API
 * client parses with them.
 */

// ---------- errors ----------

export const ERROR_CODES = [
  "BAD_REQUEST",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "VALIDATION",
  "IN_USE",
  "PAYLOAD_TOO_LARGE",
  "UNSUPPORTED_MEDIA_TYPE",
  "RATE_LIMITED",
  "INTERNAL",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const errorResponseSchema = z.object({
  error: z.object({
    code: z.enum(ERROR_CODES),
    message: z.string(),
    /** Field path (dot-separated, e.g. "hero.heading") → one human message. */
    fields: z.record(z.string(), z.string()).optional(),
    /** Extra machine-readable context, e.g. current `updatedAt` on a 409. */
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});
export type ErrorResponse = z.infer<typeof errorResponseSchema>;

export const okResponseSchema = z.object({ ok: z.literal(true) });

const isoString = z.string();
const uuid = z.uuid();

export function paginated<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    total: z.number().int(),
    page: z.number().int(),
    pageSize: z.number().int(),
  });
}

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

// ---------- auth & users ----------

export const loginRequestSchema = z.object({
  email: z.string().trim().toLowerCase().max(254),
  password: z.string().max(1000),
});
export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const sessionUserSchema = z.object({
  id: uuid,
  email: z.string(),
  name: z.string(),
  role: z.enum(ROLES),
  capabilities: z.array(z.enum(CAPABILITIES)),
});
export type SessionUser = z.infer<typeof sessionUserSchema>;

export const meResponseSchema = z.object({ user: sessionUserSchema });
export type MeResponse = z.infer<typeof meResponseSchema>;

export const PASSWORD_MIN = 12;
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`)
  .max(200, "Keep the password under 200 characters");

export const changePasswordRequestSchema = z.object({
  currentPassword: z.string().max(1000),
  newPassword: passwordSchema,
});

export const userSchema = z.object({
  id: uuid,
  email: z.string(),
  name: z.string(),
  role: z.enum(ROLES),
  isActive: z.boolean(),
  lastLoginAt: isoString.nullable(),
  createdAt: isoString,
  updatedAt: isoString,
});
export type User = z.infer<typeof userSchema>;

export const createUserRequestSchema = z.object({
  email: z.email("Use a valid email address").trim().toLowerCase().max(254),
  name: z.string().trim().min(1, "Add a name").max(120),
  role: z.enum(ROLES),
  password: passwordSchema,
});
export type CreateUserRequest = z.infer<typeof createUserRequestSchema>;

export const updateUserRequestSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  role: z.enum(ROLES).optional(),
  isActive: z.boolean().optional(),
  /** Admin password reset. Revokes the user's sessions. */
  password: passwordSchema.optional(),
});
export type UpdateUserRequest = z.infer<typeof updateUserRequestSchema>;

export const userListResponseSchema = z.object({ items: z.array(userSchema) });

// ---------- media ----------

export const publicMediaSchema = z.object({
  id: uuid,
  url: z.string(),
  mime: z.string(),
  kind: z.enum(MEDIA_KINDS),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
  alt: z.string(),
  caption: z.string(),
  credit: z.string(),
  isDemo: z.boolean(),
});
export type PublicMedia = z.infer<typeof publicMediaSchema>;

export const mediaSchema = publicMediaSchema.extend({
  key: z.string(),
  originalFilename: z.string(),
  size: z.number().int(),
  licence: z.string(),
  folder: z.string(),
  tags: z.array(z.string()),
  createdAt: isoString,
  updatedAt: isoString,
});
export type Media = z.infer<typeof mediaSchema>;

export const mediaUsageSchema = z.object({
  entity: z.enum(["content", "singleton"]),
  type: z.string(),
  id: z.string(),
  title: z.string(),
  /** Where in the CMS to fix it, e.g. "/admin/content/programme/<id>". */
  adminPath: z.string(),
});
export type MediaUsage = z.infer<typeof mediaUsageSchema>;

export const mediaDetailSchema = mediaSchema.extend({ usage: z.array(mediaUsageSchema) });
export type MediaDetail = z.infer<typeof mediaDetailSchema>;

export const mediaListQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(200).optional(),
  folder: z.string().trim().max(80).optional(),
  kind: z.enum(MEDIA_KINDS).optional(),
});
export const mediaListResponseSchema = paginated(mediaSchema).extend({ folders: z.array(z.string()) });

export const mediaUpdateRequestSchema = z.object({
  alt: z.string().trim().max(300).optional(),
  caption: z.string().trim().max(500).optional(),
  credit: z.string().trim().max(200).optional(),
  licence: z.string().trim().max(200).optional(),
  folder: z.string().trim().max(80).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  isDemo: z.boolean().optional(),
});
export type MediaUpdateRequest = z.infer<typeof mediaUpdateRequestSchema>;

/** Upload limits, so the CMS can check before sending. */
export const UPLOAD_LIMITS = {
  image: { maxBytes: 10 * 1024 * 1024, mimes: ["image/jpeg", "image/png", "image/webp", "image/avif"] },
  document: { maxBytes: 20 * 1024 * 1024, mimes: ["application/pdf"] },
  video: { maxBytes: 50 * 1024 * 1024, mimes: ["video/mp4", "video/webm"] },
} as const;

// ---------- content ----------

const payload = z.record(z.string(), z.unknown());

export const publicItemSchema = z.object({
  id: uuid,
  type: z.enum(CONTENT_TYPES),
  slug: z.string(),
  isDemo: z.boolean(),
  publishedAt: isoString.nullable(),
  updatedAt: isoString,
  sortOrder: z.number().int(),
  /** Public path, or null for types without their own page (partners, stats…). */
  path: z.string().nullable(),
  data: payload,
  /** Every media item the payload references, keyed by id. */
  media: z.record(z.string(), publicMediaSchema),
  /** Events only: registrations so far (excluding declined/archived) and places left (null = no capacity set). */
  registration: z.object({ count: z.number().int(), placesLeft: z.number().int().nullable() }).optional(),
});
/** `data` is typed per content type: `PublicItem<ProgrammePayload>`. */
export type PublicItem<T = Record<string, unknown>> = Omit<z.infer<typeof publicItemSchema>, "data"> & { data: T };

export const publicListResponseSchema = z.object({ items: z.array(publicItemSchema) });
export const publicItemResponseSchema = z.object({ item: publicItemSchema });

export const publicSingletonResponseSchema = z.object({
  key: z.enum(SINGLETON_KEYS),
  updatedAt: isoString,
  data: payload,
  media: z.record(z.string(), publicMediaSchema),
});
export type PublicSingleton<T = Record<string, unknown>> = Omit<z.infer<typeof publicSingletonResponseSchema>, "data"> & {
  data: T;
};

export const actorSchema = z.object({ id: uuid, name: z.string() }).nullable();

export const contentSummarySchema = z.object({
  id: uuid,
  type: z.enum(CONTENT_TYPES),
  slug: z.string(),
  title: z.string(),
  status: z.enum(CONTENT_STATUSES),
  isDemo: z.boolean(),
  sortOrder: z.number().int(),
  path: z.string().nullable(),
  publishedAt: isoString.nullable(),
  createdAt: isoString,
  updatedAt: isoString,
  updatedBy: actorSchema,
  /** Draft flags worth showing as chips: partner `approved`, impact_stat/tour_stop `verified`, story `consentObtained`. */
  flags: z.object({
    approved: z.boolean().optional(),
    verified: z.boolean().optional(),
    consentObtained: z.boolean().optional(),
  }),
});
export type ContentSummary = z.infer<typeof contentSummarySchema>;

export const contentDetailSchema = contentSummarySchema.extend({
  draft: payload,
  published: payload.nullable(),
  createdBy: actorSchema,
});
/** `draft` / `published` are typed per content type: `ContentDetail<ProgrammePayload>`. */
export type ContentDetail<T = Record<string, unknown>> = Omit<z.infer<typeof contentDetailSchema>, "draft" | "published"> & {
  draft: T;
  published: T | null;
};

export const CONTENT_SORTS = ["updated_desc", "title_asc", "manual", "published_desc"] as const;

export const contentListQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(200).optional(),
  status: z.enum(CONTENT_STATUSES).optional(),
  isDemo: z.enum(["true", "false"]).optional(),
  sort: z.enum(CONTENT_SORTS).default("updated_desc"),
});
export const contentListResponseSchema = paginated(contentSummarySchema);

export const createContentRequestSchema = z.object({
  title: z.string().trim().min(1, "Add a title").max(160),
  /** Defaults to a slug made from the title (made unique). */
  slug: slugSchema.optional(),
  isDemo: z.boolean().optional(),
  /** Optional initial draft; merged over an empty draft. */
  draft: payload.optional(),
});
export type CreateContentRequest = z.infer<typeof createContentRequestSchema>;

export const updateDraftRequestSchema = z.object({
  /** The `updatedAt` you last saw. If the row changed since, you get 409 CONFLICT. */
  expectedUpdatedAt: isoString,
  draft: payload,
  slug: slugSchema.optional(),
  isDemo: z.boolean().optional(),
});
export type UpdateDraftRequest = z.infer<typeof updateDraftRequestSchema>;

export const saveResponseSchema = z.object({
  id: z.string(),
  updatedAt: isoString,
  status: z.enum(CONTENT_STATUSES),
});
export type SaveResponse = z.infer<typeof saveResponseSchema>;

export const publishResponseSchema = z.object({
  item: contentDetailSchema,
  /** True when web confirmed the cache refresh; false means "live within a minute". */
  revalidated: z.boolean(),
  tags: z.array(z.string()),
});
export type PublishResponse = z.infer<typeof publishResponseSchema>;

export const reorderRequestSchema = z.object({ ids: z.array(uuid).min(1).max(500) });

export const revisionSchema = z.object({
  id: uuid,
  createdAt: isoString,
  createdBy: actorSchema,
  slug: z.string().nullable(),
  note: z.string(),
});
export type Revision = z.infer<typeof revisionSchema>;
export const revisionDetailSchema = revisionSchema.extend({ payload });
export const revisionListResponseSchema = z.object({ items: z.array(revisionSchema) });

// ---------- singletons ----------

export const singletonDetailSchema = z.object({
  key: z.enum(SINGLETON_KEYS),
  status: z.enum(CONTENT_STATUSES),
  draft: payload,
  published: payload.nullable(),
  publishedAt: isoString.nullable(),
  updatedAt: isoString,
  updatedBy: actorSchema,
});
export type SingletonDetail<T = Record<string, unknown>> = Omit<
  z.infer<typeof singletonDetailSchema>,
  "draft" | "published"
> & { draft: T; published: T | null };

export const updateSingletonRequestSchema = z.object({ expectedUpdatedAt: isoString, draft: payload });

export const singletonPublishResponseSchema = z.object({
  item: singletonDetailSchema,
  revalidated: z.boolean(),
  tags: z.array(z.string()),
});

// ---------- submissions ----------

export const submitFormResponseSchema = z.object({ ok: z.literal(true), message: z.string() });

export const submissionRefSchema = z.object({ id: uuid, title: z.string() }).nullable();

export const submissionSummarySchema = z.object({
  id: uuid,
  type: z.enum(SUBMISSION_TYPES),
  status: z.enum(SUBMISSION_STATUSES),
  /** Best display name: person or organisation. */
  name: z.string(),
  email: z.string(),
  region: z.string(),
  programme: submissionRefSchema,
  event: submissionRefSchema,
  isDemo: z.boolean(),
  createdAt: isoString,
  updatedAt: isoString,
});
export type SubmissionSummary = z.infer<typeof submissionSummarySchema>;

export const submissionDetailSchema = submissionSummarySchema.extend({
  payload,
  notes: z.string(),
  userAgent: z.string(),
  updatedBy: actorSchema,
});
export type SubmissionDetail = z.infer<typeof submissionDetailSchema>;

export const submissionListQuerySchema = paginationQuerySchema.extend({
  type: z.enum(SUBMISSION_TYPES).optional(),
  status: z.enum(SUBMISSION_STATUSES).optional(),
  /** Inclusive `YYYY-MM-DD` bounds on the received date. */
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  q: z.string().trim().max(200).optional(),
  programmeId: z.uuid().optional(),
  eventId: z.uuid().optional(),
});
export type SubmissionListQuery = z.infer<typeof submissionListQuerySchema>;
export const submissionListResponseSchema = paginated(submissionSummarySchema).extend({
  counts: z.record(z.enum(SUBMISSION_STATUSES), z.number().int()),
});

export const updateSubmissionRequestSchema = z.object({
  status: z.enum(SUBMISSION_STATUSES).optional(),
  notes: z.string().max(5000).optional(),
});

// ---------- audit & dashboard ----------

export const auditEntrySchema = z.object({
  id: z.number().int(),
  at: isoString,
  actor: z.object({ id: z.string().nullable(), name: z.string(), email: z.string() }).nullable(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string().nullable(),
  summary: z.string(),
  diff: z.record(z.string(), z.unknown()).nullable(),
});
export type AuditEntry = z.infer<typeof auditEntrySchema>;

export const auditListQuerySchema = paginationQuerySchema.extend({
  entityType: z.string().max(40).optional(),
  entityId: z.string().max(80).optional(),
});
export const auditListResponseSchema = paginated(auditEntrySchema);

const statusCounts = z.object({
  total: z.number().int(),
  draft: z.number().int(),
  published: z.number().int(),
  changed: z.number().int(),
  archived: z.number().int(),
});

export const dashboardResponseSchema = z.object({
  content: z.record(z.enum(CONTENT_TYPES), statusCounts),
  submissions: z.object({
    new: z.number().int(),
    total: z.number().int(),
    newByType: z.record(z.enum(SUBMISSION_TYPES), z.number().int()),
  }),
  /** Published impact stats not yet verified. */
  unverifiedStats: z.number().int(),
  /** Tour stops (not archived) whose draft isn't verified. */
  unverifiedTourStops: z.number().int(),
  /** Partners (not archived) whose draft isn't approved. */
  partnersPendingApproval: z.number().int(),
  recentSubmissions: z.array(submissionSummarySchema),
  recentActivity: z.array(auditEntrySchema),
});
export type DashboardResponse = z.infer<typeof dashboardResponseSchema>;
