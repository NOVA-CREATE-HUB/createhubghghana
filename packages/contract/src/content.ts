import { z } from "zod";
import {
  AUDIENCES,
  CORE_AREAS,
  GHANA_REGIONS,
  PARTNER_TIERS,
  PROGRAMME_STATUSES,

  type ContentType,
} from "./enums";
import {
  dateField,
  dateTimeField,
  externalUrlSchema,
  idRefList,
  linkSchema,
  mediaRef,
  mediaRefList,
  optionalIdRef,
  optionalText,
  seoSchema,
  stringList,
  text,
  type Mode,
} from "./primitives";
import { richTextSchema } from "./rich-text";
import { sectionSchema } from "./sections";

/**
 * Payload schemas for every content type. Every payload has a `title`
 * (for partners it's the partner name, for stats the label, for tour stops the
 * school name, for team members the person's name) so lists and search are uniform.
 *
 * Build with `contentSchema(type, "draft")` for autosave and
 * `contentSchema(type, "publish")` for publishing.
 */

const region = z.union([z.literal(""), z.enum(GHANA_REGIONS)]).default("");
const coreAreas = z.array(z.enum(CORE_AREAS)).max(CORE_AREAS.length).default([]);

function requiredMedia(mode: Mode, message: string) {
  return mode === "publish" ? mediaRef.refine((v) => v !== null, message) : mediaRef;
}

export function pageSchema(mode: Mode) {
  return z.object({
    title: text(mode, 160, { required: true }),
    summary: optionalText(400),
    heroMediaId: mediaRef,
    sections: z.array(sectionSchema(mode)).max(40).default([]),
    seo: seoSchema,
  });
}

export function programmeSchema(mode: Mode) {
  return z.object({
    title: text(mode, 160, { required: true }),
    /** Short name / acronym, e.g. "CHSSET". */
    shortName: optionalText(40),
    summary: text(mode, 400, { required: true }),
    description: richTextSchema,
    programmeStatus: z.enum(PROGRAMME_STATUSES).default("active"),
    coreAreas,
    audiences: z.array(z.enum(AUDIENCES)).max(AUDIENCES.length).default([]),
    objectives: stringList(20, 300),
    beneficiaries: stringList(20, 300),
    eligibility: stringList(20, 300),
    howToParticipate: richTextSchema,
    impactStatIds: idRefList(12),
    applicationForm: z
      .object({
        enabled: z.boolean().default(false),
        formType: z.enum(["student_application", "school_interest", "volunteer"]).default("student_application"),
        closedMessage: optionalText(300),
      })
      .default({ enabled: false, formType: "student_application", closedMessage: "" }),
    heroMediaId: mediaRef,
    galleryMediaIds: mediaRefList(24),
    seo: seoSchema,
  });
}

export function eventSchema(mode: Mode) {
  return z
    .object({
      title: text(mode, 160, { required: true }),
      summary: text(mode, 400, { required: true }),
      description: richTextSchema,
      startsAt: dateTimeField(mode, { required: true }),
      endsAt: dateTimeField(mode),
      venue: optionalText(160),
      town: optionalText(80),
      region,
      programmeId: optionalIdRef,
      /** null = unlimited. */
      capacity: z.number().int().min(1).max(100000).nullable().default(null),
      registrationOpen: z.boolean().default(false),
      externalRegistrationUrl: externalUrlSchema,
      heroMediaId: mediaRef,
      seo: seoSchema,
    })
    .refine((e) => !e.endsAt || !e.startsAt || e.endsAt >= e.startsAt, {
      message: "The end must be after the start",
      path: ["endsAt"],
    });
}

export function storySchema(mode: Mode) {
  return z.object({
    title: text(mode, 160, { required: true }),
    summary: text(mode, 400, { required: true }),
    body: richTextSchema,
    /** How the subject is described publicly, e.g. "SHS 2 student, Bibiani". */
    subjectDescription: optionalText(160),
    /** Publishing a story requires recorded consent from the person (or guardian). */
    consentObtained: mode === "publish" ? z.literal(true, "Record consent before publishing this story") : z.boolean().default(false),
    consentNote: optionalText(400),
    programmeId: optionalIdRef,
    heroMediaId: mediaRef,
    seo: seoSchema,
  });
}

export function postSchema(mode: Mode) {
  return z.object({
    title: text(mode, 160, { required: true }),
    summary: text(mode, 400, { required: true }),
    body: richTextSchema,
    category: z.enum(["news", "event_highlight", "announcement"]).default("news"),
    author: optionalText(120),
    tags: stringList(10, 40),
    heroMediaId: mediaRef,
    seo: seoSchema,
  });
}

export function resourceSchema(mode: Mode) {
  return z.object({
    title: text(mode, 160, { required: true }),
    summary: text(mode, 400, { required: true }),
    description: richTextSchema,
    resourceType: z.enum(["download", "course", "guide", "video", "link"]).default("download"),
    fileMediaId: mediaRef,
    externalUrl: externalUrlSchema,
    audiences: z.array(z.enum(AUDIENCES)).max(AUDIENCES.length).default([]),
    coreAreas,
    programmeId: optionalIdRef,
    coverMediaId: mediaRef,
    seo: seoSchema,
  });
}

export function reportSchema(mode: Mode) {
  return z.object({
    title: text(mode, 160, { required: true }),
    summary: text(mode, 400, { required: true }),
    /** e.g. "2025/26 academic year". */
    period: optionalText(80),
    year: z.number().int().min(2000).max(2100).nullable().default(null),
    fileMediaId: requiredMedia(mode, "Attach the report PDF"),
    coverMediaId: mediaRef,
    programmeId: optionalIdRef,
    seo: seoSchema,
  });
}

export function partnerSchema(mode: Mode) {
  return z.object({
    /** Partner name. */
    title: text(mode, 160, { required: true }),
    tier: z.enum(PARTNER_TIERS).default("partner"),
    /** Approval to display their branding has been confirmed by the partner. */
    approved: z.boolean().default(false),
    url: externalUrlSchema,
    description: optionalText(400),
    logoMediaId: mediaRef,
  });
}

export function impactStatSchema(mode: Mode) {
  return z.object({
    /** Label, e.g. "Students empowered". */
    title: text(mode, 120, { required: true }),
    value: z.number().finite().min(0).max(1e9).default(0),
    /** Shown after the number, e.g. "+" or "%". */
    suffix: optionalText(8),
    description: optionalText(300),
    source: text(mode, 300, { required: true }),
    sourceUrl: externalUrlSchema,
    verified: z.boolean().default(false),
    /** Set automatically when `verified` is switched on, if left blank. */
    verifiedAt: dateField(mode),
    programmeId: optionalIdRef,
  });
}

export function tourStopSchema(mode: Mode) {
  const coord = (min: number, max: number) =>
    mode === "publish"
      ? z.number("Add a coordinate").finite().min(min).max(max)
      : z.number().finite().min(min).max(max).nullable().default(null);
  return z.object({
    /** School name. */
    title: text(mode, 160, { required: true }),
    town: text(mode, 80, { required: true }),
    region,
    lat: coord(4, 12),
    lng: coord(-4, 2),
    visitDate: dateField(mode),
    studentsReached: z.number().int().min(0).max(100000).nullable().default(null),
    verified: z.boolean().default(false),
    notes: optionalText(400),
    programmeId: optionalIdRef,
    mediaIds: mediaRefList(12),
  });
}

export function teamMemberSchema(mode: Mode) {
  return z.object({
    /** Full name. */
    title: text(mode, 120, { required: true }),
    role: text(mode, 120, { required: true }),
    bio: optionalText(800),
    photoMediaId: mediaRef,
    links: z.array(linkSchema(mode)).max(5).default([]),
  });
}

export const CONTENT_SCHEMAS = {
  page: pageSchema,
  programme: programmeSchema,
  event: eventSchema,
  story: storySchema,
  post: postSchema,
  resource: resourceSchema,
  report: reportSchema,
  partner: partnerSchema,
  impact_stat: impactStatSchema,
  tour_stop: tourStopSchema,
  team_member: teamMemberSchema,
} as const satisfies Record<ContentType, (mode: Mode) => z.ZodType>;

export type PagePayload = z.infer<ReturnType<typeof pageSchema>>;
export type ProgrammePayload = z.infer<ReturnType<typeof programmeSchema>>;
export type EventPayload = z.infer<ReturnType<typeof eventSchema>>;
export type StoryPayload = z.infer<ReturnType<typeof storySchema>>;
export type PostPayload = z.infer<ReturnType<typeof postSchema>>;
export type ResourcePayload = z.infer<ReturnType<typeof resourceSchema>>;
export type ReportPayload = z.infer<ReturnType<typeof reportSchema>>;
export type PartnerPayload = z.infer<ReturnType<typeof partnerSchema>>;
export type ImpactStatPayload = z.infer<ReturnType<typeof impactStatSchema>>;
export type TourStopPayload = z.infer<ReturnType<typeof tourStopSchema>>;
export type TeamMemberPayload = z.infer<ReturnType<typeof teamMemberSchema>>;

/** Draft payload types: same shape, but nullable where publish requires a value. */
export type ContentDraftMap = { [K in ContentType]: z.infer<ReturnType<(typeof CONTENT_SCHEMAS)[K]>> };

export type ContentPayloadMap = {
  page: PagePayload;
  programme: ProgrammePayload;
  event: EventPayload;
  story: StoryPayload;
  post: PostPayload;
  resource: ResourcePayload;
  report: ReportPayload;
  partner: PartnerPayload;
  impact_stat: ImpactStatPayload;
  tour_stop: TourStopPayload;
  team_member: TeamMemberPayload;
};
export type ContentPayload<K extends ContentType = ContentType> = ContentPayloadMap[K];

/** Which content types have their own public URL, and where. */
export const CONTENT_ROUTES: Partial<Record<ContentType, (slug: string) => string>> = {
  page: (slug) => `/${slug}`,
  programme: (slug) => `/programmes/${slug}`,
  event: (slug) => `/events/${slug}`,
  story: (slug) => `/stories/${slug}`,
  post: (slug) => `/news/${slug}`,
  resource: (slug) => `/resources/${slug}`,
  report: (slug) => `/impact/reports/${slug}`,
};

export function contentSchema<K extends ContentType>(type: K, mode: Mode) {
  return CONTENT_SCHEMAS[type](mode) as ReturnType<(typeof CONTENT_SCHEMAS)[K]>;
}

/** A valid, empty draft for a new item. */
export function emptyDraft<K extends ContentType>(type: K, title = ""): ContentDraftMap[K] {
  return contentSchema(type, "draft").parse({ title }) as ContentDraftMap[K];
}

