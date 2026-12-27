/**
 * Shared enums. Safe to import from client and server code.
 */

export const ROLES = ["admin", "editor", "contributor", "viewer"] as const;
export type Role = (typeof ROLES)[number];

/** Higher number = more privilege. Used by `hasRole(user, min)`. */
export const ROLE_RANK: Record<Role, number> = {
  viewer: 0,
  contributor: 1,
  editor: 2,
  admin: 3,
};

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  editor: "Editor",
  contributor: "Contributor",
  viewer: "Viewer",
};

export const CAPABILITIES = [
  "content.read",
  "content.edit",
  "content.publish",
  "content.delete",
  "media.read",
  "media.upload",
  "media.delete",
  "singleton.editHomepage",
  "singleton.editNavigation",
  "singleton.editSettings",
  "singleton.publish",
  "submissions.read",
  "submissions.update",
  "submissions.export",
  "users.manage",
  "audit.read",
] as const;
export type Capability = (typeof CAPABILITIES)[number];

const VIEWER_CAPABILITIES = ["content.read", "media.read", "submissions.read"] as const satisfies readonly Capability[];
const CONTRIBUTOR_CAPABILITIES = [...VIEWER_CAPABILITIES, "content.edit", "media.upload"] as const;
const EDITOR_CAPABILITIES = [
  ...CONTRIBUTOR_CAPABILITIES,
  "content.publish",
  "media.delete",
  "singleton.editHomepage",
  "singleton.editNavigation",
  "singleton.publish",
  "submissions.update",
  "submissions.export",
  "audit.read",
] as const;

/** The roles table from ARCHITECTURE.md, as data. */
export const ROLE_CAPABILITIES: Record<Role, readonly Capability[]> = {
  admin: CAPABILITIES,
  editor: EDITOR_CAPABILITIES,
  contributor: CONTRIBUTOR_CAPABILITIES,
  viewer: VIEWER_CAPABILITIES,
};

export function roleCan(role: Role, capability: Capability): boolean {
  return ROLE_CAPABILITIES[role].includes(capability);
}

export const CONTENT_TYPES = [
  "page",
  "programme",
  "event",
  "story",
  "post",
  "resource",
  "report",
  "partner",
  "impact_stat",
  "tour_stop",
  "team_member",
] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const CONTENT_TYPE_LABELS: Record<ContentType, { singular: string; plural: string }> = {
  page: { singular: "Page", plural: "Pages" },
  programme: { singular: "Programme", plural: "Programmes" },
  event: { singular: "Event", plural: "Events" },
  story: { singular: "Testimonial", plural: "Testimonials" },
  post: { singular: "News post", plural: "News posts" },
  resource: { singular: "Resource", plural: "Resources" },
  report: { singular: "Report", plural: "Reports" },
  partner: { singular: "Partner", plural: "Partners" },
  impact_stat: { singular: "Impact statistic", plural: "Impact statistics" },
  tour_stop: { singular: "Tour stop", plural: "Tour stops" },
  team_member: { singular: "Team member", plural: "Team members" },
};

/** Types whose public order is set by hand (drag to reorder in the CMS). */
export const ORDERABLE_TYPES = [
  "programme",
  "partner",
  "impact_stat",
  "tour_stop",
  "team_member",
  "page",
] as const satisfies readonly ContentType[];

export const SINGLETON_KEYS = ["homepage", "navigation", "site_settings"] as const;
export type SingletonKey = (typeof SINGLETON_KEYS)[number];

export const CONTENT_STATUSES = ["draft", "published", "changed", "archived"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const CONTENT_STATUS_LABELS: Record<ContentStatus, string> = {
  draft: "Draft",
  published: "Published",
  changed: "Published, with unpublished changes",
  archived: "Archived",
};

export const SUBMISSION_TYPES = [
  "school_interest",
  "student_application",
  "volunteer",
  "partnership",
  "event_registration",
  "contact",
] as const;
export type SubmissionType = (typeof SUBMISSION_TYPES)[number];

export const SUBMISSION_TYPE_LABELS: Record<SubmissionType, string> = {
  school_interest: "School interest",
  student_application: "Student application",
  volunteer: "Volunteer",
  partnership: "Partnership enquiry",
  event_registration: "Event registration",
  contact: "Contact message",
};

export const SUBMISSION_STATUSES = ["new", "in_review", "accepted", "declined", "archived"] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  new: "New",
  in_review: "In review",
  accepted: "Accepted",
  declined: "Declined",
  archived: "Archived",
};

/** Ghana's 16 administrative regions (since 2018). */
export const GHANA_REGIONS = [
  "Ahafo",
  "Ashanti",
  "Bono",
  "Bono East",
  "Central",
  "Eastern",
  "Greater Accra",
  "North East",
  "Northern",
  "Oti",
  "Savannah",
  "Upper East",
  "Upper West",
  "Volta",
  "Western",
  "Western North",
] as const;
export type GhanaRegion = (typeof GHANA_REGIONS)[number];

export const CORE_AREAS = [
  "stem_education",
  "ai_robotics_coding",
  "innovation_tech_skills",
  "entrepreneurship_finance",
  "youth_leadership",
] as const;
export type CoreArea = (typeof CORE_AREAS)[number];

export const CORE_AREA_LABELS: Record<CoreArea, string> = {
  stem_education: "STEM education",
  ai_robotics_coding: "AI, robotics and coding",
  innovation_tech_skills: "Innovation and practical tech skills",
  entrepreneurship_finance: "Entrepreneurship, financial literacy and investment education",
  youth_leadership: "Youth leadership, mentorship and empowerment",
};

export const AUDIENCES = ["students", "schools", "volunteers", "partners"] as const;
export type Audience = (typeof AUDIENCES)[number];

export const PROGRAMME_STATUSES = ["active", "planned"] as const;
export type ProgrammeStatus = (typeof PROGRAMME_STATUSES)[number];

export const PARTNER_TIERS = ["sponsor", "partner"] as const;
export type PartnerTier = (typeof PARTNER_TIERS)[number];

export const MEDIA_KINDS = ["image", "document", "video"] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];

export const SOCIAL_PLATFORMS = [
  "facebook",
  "instagram",
  "x",
  "linkedin",
  "youtube",
  "tiktok",
  "whatsapp",
] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];
