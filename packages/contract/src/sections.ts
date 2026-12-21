import { z } from "zod";
import { PARTNER_TIERS, SUBMISSION_TYPES } from "./enums";
import { idRefList, linkSchema, mediaRef, optionalText, text, type Mode } from "./primitives";
import { richTextSchema } from "./rich-text";

/**
 * Page sections: a fixed set of kinds an editor can stack and reorder.
 * Each section has a client-generated `id` (stable React key, any short string).
 */

const sectionId = z.string().trim().min(1).max(64);

export const SECTION_KINDS = [
  "rich_text",
  "callout",
  "stats_strip",
  "programme_list",
  "cta",
  "faq",
  "image",
  "downloads",
  "partner_wall",
  "form",
] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

export const SECTION_LABELS: Record<SectionKind, string> = {
  rich_text: "Text",
  callout: "Callout",
  stats_strip: "Impact statistics",
  programme_list: "Programme list",
  cta: "Call to action",
  faq: "Questions and answers",
  image: "Image with caption",
  downloads: "Downloads",
  partner_wall: "Partner logos",
  form: "Form",
};

export function sectionSchema(mode: Mode) {
  return z.discriminatedUnion("kind", [
    z.object({
      id: sectionId,
      kind: z.literal("rich_text"),
      heading: optionalText(160),
      body: richTextSchema,
    }),
    z.object({
      id: sectionId,
      kind: z.literal("callout"),
      tone: z.enum(["info", "highlight", "notice"]).default("info"),
      title: text(mode, 160, { required: true }),
      body: richTextSchema,
      link: linkSchema(mode).nullable().default(null),
    }),
    z.object({
      id: sectionId,
      kind: z.literal("stats_strip"),
      heading: optionalText(160),
      /** impact_stat ids, in display order. */
      statIds: idRefList(12),
    }),
    z.object({
      id: sectionId,
      kind: z.literal("programme_list"),
      heading: optionalText(160),
      intro: optionalText(600),
      /** Empty = all published programmes in their manual order. */
      programmeIds: idRefList(20),
      includePlanned: z.boolean().default(true),
    }),
    z.object({
      id: sectionId,
      kind: z.literal("cta"),
      heading: text(mode, 160, { required: true }),
      body: optionalText(600),
      primary: linkSchema(mode),
      secondary: linkSchema(mode).nullable().default(null),
    }),
    z.object({
      id: sectionId,
      kind: z.literal("faq"),
      heading: optionalText(160),
      items: z
        .array(z.object({ question: text(mode, 240, { required: true }), answer: richTextSchema }))
        .max(40)
        .default([]),
    }),
    z.object({
      id: sectionId,
      kind: z.literal("image"),
      imageMediaId: mode === "publish" ? mediaRef.refine((v) => v !== null, "Choose an image") : mediaRef,
      caption: optionalText(300),
      layout: z.enum(["wide", "inset"]).default("inset"),
    }),
    z.object({
      id: sectionId,
      kind: z.literal("downloads"),
      heading: optionalText(160),
      /** resource or report ids. */
      resourceIds: idRefList(30),
      reportIds: idRefList(30),
    }),
    z.object({
      id: sectionId,
      kind: z.literal("partner_wall"),
      heading: optionalText(160),
      tier: z.enum(["all", ...PARTNER_TIERS]).default("all"),
    }),
    z.object({
      id: sectionId,
      kind: z.literal("form"),
      heading: optionalText(160),
      intro: optionalText(600),
      formType: z.enum(SUBMISSION_TYPES),
    }),
  ]);
}
export type Section = z.infer<ReturnType<typeof sectionSchema>>;
export type SectionOf<K extends SectionKind> = Extract<Section, { kind: K }>;
