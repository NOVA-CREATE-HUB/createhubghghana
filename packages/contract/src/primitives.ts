import { z } from "zod";

/**
 * Validation mode. Drafts (autosave) only enforce shape and length limits so
 * editors can save half-finished work; `publish` also enforces required fields.
 */
export type Mode = "draft" | "publish";

/**
 * Plain text, trimmed, with a length cap. In draft mode it defaults to "" so a
 * new item can be created from just a title; `required` only bites on publish.
 */
export function text(mode: Mode, max: number, opts: { required?: boolean } = {}) {
  const base = z.string().trim().max(max, `Keep this under ${max} characters`);
  if (mode === "draft") return base.default("");
  return opts.required ? base.min(1, "This is required") : base.default("");
}

/** Optional plain text that defaults to an empty string. */
export function optionalText(max: number) {
  return z.string().trim().max(max, `Keep this under ${max} characters`).default("");
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Add a URL slug")
  .max(120, "Keep the slug under 120 characters")
  .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens only");

function trimHyphens(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && value[start] === "-") start++;
  while (end > start && value[end - 1] === "-") end--;
  return value.slice(start, end);
}

export function slugify(input: string): string {
  const collapsed = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-");
  return trimHyphens(trimHyphens(collapsed).slice(0, 120));
}

/** A reference to another row by id. */
export const idRef = z.uuid("Not a valid reference");
export const optionalIdRef = idRef.nullable().default(null);
export const idRefList = (max = 50) => z.array(idRef).max(max).default([]);

/** Media references are named `*MediaId` / `*MediaIds` so the server can resolve them generically. */
export const mediaRef = idRef.nullable().default(null);
export const mediaRefList = (max = 50) => z.array(idRef).max(max).default([]);

/**
 * Hrefs editors may enter: site-relative paths, https, mailto and tel.
 * Rejects `javascript:`, protocol-relative `//host` and plain http.
 */
export function isSafeHref(href: string): boolean {
  if (href.startsWith("/")) return !href.startsWith("//") && !href.startsWith("/\\");
  if (href.startsWith("#")) return true;
  return /^(https:\/\/[^\s]+|mailto:[^\s]+|tel:\+?[0-9 ()-]+)$/i.test(href);
}

export const hrefSchema = z
  .string()
  .trim()
  .max(2000)
  .refine(isSafeHref, "Use a link starting with /, https://, mailto: or tel:");

export const externalUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/i.test(v), "Use a full https:// link")
  .default("");

export function linkSchema(mode: Mode) {
  return z.object({
    label: text(mode, 80, { required: true }),
    href: mode === "publish" ? hrefSchema : z.union([z.literal(""), hrefSchema]).default(""),
  });
}
export type Link = z.infer<ReturnType<typeof linkSchema>>;

/** ISO date `YYYY-MM-DD`. */
export const isoDate = z.iso.date("Use a date like 2027-03-14");
/** ISO date-time with offset, e.g. `2027-03-14T09:00:00+00:00`. */
export const isoDateTime = z.iso.datetime({ offset: true, message: "Use a full date and time" });

/** A date that may be blank while drafting; required on publish if `required`. */
export function dateField(mode: Mode, opts: { required?: boolean } = {}) {
  if (mode === "publish" && opts.required) return isoDate;
  return z.union([z.literal(""), isoDate]).default("");
}

export function dateTimeField(mode: Mode, opts: { required?: boolean } = {}) {
  if (mode === "publish" && opts.required) return isoDateTime;
  return z.union([z.literal(""), isoDateTime]).default("");
}

/** Lists of short strings (objectives, eligibility rules, tags…). */
export function stringList(maxItems: number, maxLength: number) {
  return z.array(z.string().trim().min(1).max(maxLength)).max(maxItems).default([]);
}

/** SEO overrides available on every routable content type. */
export const seoSchema = z
  .object({
    title: optionalText(70),
    description: optionalText(200),
    ogImageMediaId: mediaRef,
    noIndex: z.boolean().default(false),
  })
  .default({ title: "", description: "", ogImageMediaId: null, noIndex: false });
export type Seo = z.infer<typeof seoSchema>;

/**
 * Ghana phone numbers: `0XX XXX XXXX` or `+233 XX XXX XXXX`. Spaces, dashes and
 * brackets are ignored. Normalised to `+233XXXXXXXXX`.
 */
export function normaliseGhanaPhone(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "");
  const match = /^(?:\+233|00233|233|0)(\d{9})$/.exec(digits);
  return match ? `+233${match[1]}` : null;
}

export const ghanaPhoneOptional = z
  .string()
  .trim()
  .max(30)
  .default("")
  .transform((v, ctx) => {
    if (v === "") return "";
    const normalised = normaliseGhanaPhone(v);
    if (!normalised) {
      ctx.addIssue({ code: "custom", message: "Use a Ghana number like 024 123 4567 or +233 24 123 4567" });
      return z.NEVER;
    }
    return normalised;
  });

export const ghanaPhoneRequired = z
  .string()
  .trim()
  .min(1, "Add a phone number")
  .max(30)
  .transform((v, ctx) => {
    const normalised = normaliseGhanaPhone(v);
    if (!normalised) {
      ctx.addIssue({ code: "custom", message: "Use a Ghana number like 024 123 4567 or +233 24 123 4567" });
      return z.NEVER;
    }
    return normalised;
  });
