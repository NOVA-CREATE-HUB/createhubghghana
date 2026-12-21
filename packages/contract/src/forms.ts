import { z } from "zod";
import { CORE_AREAS, GHANA_REGIONS, type SubmissionType } from "./enums";
import { ghanaPhoneOptional, idRef } from "./primitives";

/**
 * Public form payloads. Every form also accepts the honeypot field `website`,
 * which real visitors never see or fill. The API answers a filled honeypot
 * with a normal-looking success and stores nothing.
 */

export const HONEYPOT_FIELD = "website";

const name = (label: string) =>
  z.string().trim().min(2, `Add ${label}`).max(120, "Keep this under 120 characters");
const email = z.email("Use a valid email address like name@example.com").trim().toLowerCase().max(254);
const optionalEmail = z.union([z.literal(""), email]).default("");
const shortText = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`).default("");
const message = (min: number, max: number) =>
  z.string().trim().min(min, min > 0 ? `Write at least ${min} characters` : undefined).max(max, `Keep this under ${max} characters`);
const region = z.enum(GHANA_REGIONS, "Choose a region");
const consent = z.literal(true, "Tick the box to let us store and use these details");
const FULL_NAME = "your full name";
const honeypot = z.string().max(500).optional();

export const AGE_GROUPS = ["under_18", "18_plus"] as const;
export const SCHOOL_LEVELS = ["jhs", "shs", "tertiary", "not_in_school"] as const;
export const SCHOOL_ROLES = ["head_teacher", "teacher", "stem_coordinator", "administrator", "other"] as const;

/** Under-18s need a parent or guardian's name, phone and consent. */
function guardianRules(data: {
  ageGroup: (typeof AGE_GROUPS)[number];
  guardianName: string;
  guardianPhone: string;
  guardianConsent: boolean;
}, ctx: z.RefinementCtx) {
  if (data.ageGroup !== "under_18") return;
  if (data.guardianName.length < 2) {
    ctx.addIssue({ code: "custom", path: ["guardianName"], message: "Add a parent or guardian's name" });
  }
  if (!data.guardianPhone) {
    ctx.addIssue({ code: "custom", path: ["guardianPhone"], message: "Add a parent or guardian's phone number" });
  }
  if (!data.guardianConsent) {
    ctx.addIssue({
      code: "custom",
      path: ["guardianConsent"],
      message: "A parent or guardian must agree before someone under 18 can apply",
    });
  }
}

/**
 * Run a whole-form rule as soon as the fields it reads are valid, even when other
 * fields still fail. Zod skips object refinements after any failure by default,
 * which would hide these errors until a second submit.
 */
function whenValid(keys: readonly string[]) {
  return { when: (payload: z.core.ParsePayload) => !payload.issues.some((issue) => keys.includes(String(issue.path?.[0]))) };
}
const GUARDIAN_KEYS = ["ageGroup", "guardianName", "guardianPhone", "guardianConsent"] as const;
const CONTACT_KEYS = ["email", "phone"] as const;

const guardianFields = {
  ageGroup: z.enum(AGE_GROUPS, "Tell us if you are under 18"),
  guardianName: shortText(120),
  guardianPhone: ghanaPhoneOptional,
  guardianConsent: z.boolean().default(false),
};

export const schoolInterestFormSchema = z.object({
  schoolName: name("the school's name"),
  contactName: name("your name"),
  role: z.enum(SCHOOL_ROLES, "Choose your role"),
  email,
  phone: ghanaPhoneOptional,
  region,
  town: shortText(80),
  schoolLevel: z.enum(["jhs", "shs", "both"], "Choose the school level"),
  programmeId: idRef.optional(),
  studentCount: z.number().int().min(1).max(10000).optional(),
  message: message(0, 2000).default(""),
  consent,
  website: honeypot,
});

export const studentApplicationFormSchema = z
  .object({
    programmeId: idRef,
    fullName: name(FULL_NAME),
    email: optionalEmail,
    phone: ghanaPhoneOptional,
    ...guardianFields,
    schoolName: shortText(160),
    schoolLevel: z.enum(SCHOOL_LEVELS, "Choose your school level"),
    region,
    motivation: message(20, 2000),
    consent,
    website: honeypot,
  })
  .superRefine(guardianRules, whenValid(GUARDIAN_KEYS))
  .refine((d) => d.email !== "" || d.phone !== "", {
    message: "Add an email address or a phone number so we can reply",
    path: ["email"],
    ...whenValid(CONTACT_KEYS),
  });

export const volunteerFormSchema = z.object({
  fullName: name(FULL_NAME),
  email,
  phone: ghanaPhoneOptional,
  region,
  occupation: shortText(120),
  areasOfInterest: z.array(z.enum(CORE_AREAS)).max(CORE_AREAS.length).default([]),
  availability: z.enum(["weekdays", "weekends", "flexible"], "Choose when you are available"),
  skills: message(0, 1000).default(""),
  message: message(0, 2000).default(""),
  consent,
  website: honeypot,
});

export const PARTNERSHIP_TYPES = ["sponsorship", "programme_delivery", "in_kind", "media", "other"] as const;

export const partnershipFormSchema = z.object({
  organisationName: name("your organisation's name"),
  contactName: name("your name"),
  jobTitle: shortText(120),
  email,
  phone: ghanaPhoneOptional,
  website: honeypot,
  organisationUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Use a full link like https://example.org")
    .default(""),
  partnershipType: z.enum(PARTNERSHIP_TYPES, "Choose a kind of partnership"),
  message: message(20, 3000),
  consent,
});

export const ATTENDEE_TYPES = ["student", "teacher", "parent", "partner", "other"] as const;

export const eventRegistrationFormSchema = z
  .object({
    eventId: idRef,
    fullName: name(FULL_NAME),
    email: optionalEmail,
    phone: ghanaPhoneOptional,
    attendeeType: z.enum(ATTENDEE_TYPES, "Tell us how you're attending"),
    schoolOrOrganisation: shortText(160),
    ...guardianFields,
    consent,
    website: honeypot,
  })
  .superRefine(guardianRules, whenValid(GUARDIAN_KEYS))
  .refine((d) => d.email !== "" || d.phone !== "", {
    message: "Add an email address or a phone number so we can confirm your place",
    path: ["email"],
    ...whenValid(CONTACT_KEYS),
  });

export const contactFormSchema = z.object({
  name: name("your name"),
  email,
  phone: ghanaPhoneOptional,
  subject: z.string().trim().min(3, "Add a subject").max(160, "Keep this under 160 characters"),
  message: message(10, 4000),
  consent,
  website: honeypot,
});


export const FORM_SCHEMAS = {
  school_interest: schoolInterestFormSchema,
  student_application: studentApplicationFormSchema,
  volunteer: volunteerFormSchema,
  partnership: partnershipFormSchema,
  event_registration: eventRegistrationFormSchema,
  contact: contactFormSchema,
} as const satisfies Record<SubmissionType, z.ZodType>;

export type SchoolInterestForm = z.infer<typeof schoolInterestFormSchema>;
export type StudentApplicationForm = z.infer<typeof studentApplicationFormSchema>;
export type VolunteerForm = z.infer<typeof volunteerFormSchema>;
export type PartnershipForm = z.infer<typeof partnershipFormSchema>;
export type EventRegistrationForm = z.infer<typeof eventRegistrationFormSchema>;
export type ContactForm = z.infer<typeof contactFormSchema>;

export type FormPayloadMap = { [K in SubmissionType]: z.infer<(typeof FORM_SCHEMAS)[K]> };
/** What the browser sends (before defaults/normalisation). */
export type FormInputMap = { [K in SubmissionType]: z.input<(typeof FORM_SCHEMAS)[K]> };

/** Human labels for CSV headers and the submissions inbox. */
export const FORM_FIELD_LABELS: Record<string, string> = {
  schoolName: "School name",
  contactName: "Contact name",
  role: "Role",
  email: "Email",
  phone: "Phone",
  region: "Region",
  town: "Town",
  schoolLevel: "School level",
  programmeId: "Programme",
  studentCount: "Number of students",
  message: "Message",
  consent: "Consent given",
  fullName: "Full name",
  ageGroup: "Age group",
  guardianName: "Parent or guardian",
  guardianPhone: "Parent or guardian phone",
  guardianConsent: "Parent or guardian consent",
  motivation: "Why they want to join",
  occupation: "Occupation",
  areasOfInterest: "Areas of interest",
  availability: "Availability",
  skills: "Skills",
  organisationName: "Organisation",
  jobTitle: "Job title",
  organisationUrl: "Organisation website",
  partnershipType: "Partnership type",
  eventId: "Event",
  attendeeType: "Attending as",
  schoolOrOrganisation: "School or organisation",
  name: "Name",
  subject: "Subject",
};
