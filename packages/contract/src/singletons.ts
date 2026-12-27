import { z } from "zod";
import { AUDIENCES, SOCIAL_PLATFORMS, type SingletonKey } from "./enums";
import { externalUrlSchema, idRefList, linkSchema, mediaRef, optionalText, text, type Mode } from "./primitives";

/** Homepage blocks an editor can reorder, hide and retitle. */
export const HOMEPAGE_SECTION_KEYS = [
  "pathways",
  "programmes",
  "impact",
  "tour_map",
  "events",
  "stories",
  "partners",
  "news",
] as const;
export type HomepageSectionKey = (typeof HOMEPAGE_SECTION_KEYS)[number];

export function homepageSchema(mode: Mode) {
  return z.object({
    announcement: z
      .object({
        enabled: z.boolean().default(false),
        text: optionalText(200),
        link: linkSchema(mode).nullable().default(null),
      })
      .default({ enabled: false, text: "", link: null }),
    hero: z.object({
      eyebrow: optionalText(80),
      heading: text(mode, 160, { required: true }),
      subheading: optionalText(400),
      primaryCta: linkSchema(mode),
      secondaryCta: linkSchema(mode).nullable().default(null),
      imageMediaId: mediaRef,
    }),
    /** "I am a student / school / volunteer / partner" routes. */
    pathways: z
      .array(
        z.object({
          audience: z.enum(AUDIENCES),
          title: text(mode, 80, { required: true }),
          body: optionalText(300),
          link: linkSchema(mode),
        }),
      )
      .max(4)
      .default([]),
    featuredProgrammeIds: idRefList(6),
    featuredStoryIds: idRefList(6),
    featuredEventIds: idRefList(6),
    /** Headline statistics, in order. */
    impactStatIds: idRefList(8),
    /** Order, visibility and copy for each homepage block. */
    sections: z
      .array(
        z.object({
          key: z.enum(HOMEPAGE_SECTION_KEYS),
          enabled: z.boolean().default(true),
          heading: optionalText(160),
          intro: optionalText(400),
        }),
      )
      .max(HOMEPAGE_SECTION_KEYS.length)
      .refine((s) => new Set(s.map((x) => x.key)).size === s.length, "Each homepage section can appear once")
      .default([]),
    seo: z
      .object({ title: optionalText(70), description: optionalText(200), ogImageMediaId: mediaRef })
      .default({ title: "", description: "", ogImageMediaId: null }),
  });
}
export type HomepagePayload = z.infer<ReturnType<typeof homepageSchema>>;

/** A menu link editors can hide without deleting. The public API drops hidden links. */
export function navLinkSchema(mode: Mode) {
  return linkSchema(mode).extend({ hidden: z.boolean().default(false) });
}

export function navigationSchema(mode: Mode) {
  const item = navLinkSchema(mode).extend({
    children: z.array(navLinkSchema(mode)).max(12).default([]),
  });
  return z.object({
    header: z.array(item).max(10).default([]),
    headerCta: linkSchema(mode).nullable().default(null),
    footer: z
      .array(z.object({ heading: text(mode, 60, { required: true }), links: z.array(navLinkSchema(mode)).max(12).default([]) }))
      .max(6)
      .default([]),
    legal: z.array(navLinkSchema(mode)).max(6).default([]),
  });
}
export type NavigationPayload = z.infer<ReturnType<typeof navigationSchema>>;

export function siteSettingsSchema(mode: Mode) {
  return z.object({
    orgName: text(mode, 120, { required: true }),
    tagline: optionalText(200),
    description: optionalText(600),
    contact: z.object({
      email: mode === "publish" ? z.email("Use a valid email address") : z.union([z.literal(""), z.email()]).default(""),
      phone: optionalText(40),
      addressLines: z.array(z.string().trim().min(1).max(120)).max(5).default([]),
      mapUrl: externalUrlSchema,
    }),
    social: z
      .array(z.object({ platform: z.enum(SOCIAL_PLATFORMS), url: externalUrlSchema }))
      .max(SOCIAL_PLATFORMS.length)
      .default([]),
    branding: z.object({
      logoMediaId: mediaRef,
      logoAlt: optionalText(200),
      faviconMediaId: mediaRef,
      /** The sponsoring institution's approved logo slot. */
      sponsor: z
        .object({
          name: optionalText(120),
          url: externalUrlSchema,
          logoMediaId: mediaRef,
          isDemo: z.boolean().default(true),
        })
        .default({ name: "", url: "", logoMediaId: null, isDemo: true }),
    }),
    seo: z.object({
      /** `%s` is replaced with the page title, e.g. "%s · CREATE Hub Ghana". */
      titleTemplate: text(mode, 80, { required: true }).refine(
        (v) => v === "" || v.includes("%s"),
        "Include %s where the page title goes",
      ),
      defaultTitle: text(mode, 70, { required: true }),
      description: text(mode, 200, { required: true }),
      ogImageMediaId: mediaRef,
    }),
  });
}
export type SiteSettingsPayload = z.infer<ReturnType<typeof siteSettingsSchema>>;

export const SINGLETON_SCHEMAS = {
  homepage: homepageSchema,
  navigation: navigationSchema,
  site_settings: siteSettingsSchema,
} as const satisfies Record<SingletonKey, (mode: Mode) => z.ZodType>;

export type SingletonPayloadMap = {
  homepage: HomepagePayload;
  navigation: NavigationPayload;
  site_settings: SiteSettingsPayload;
};

export function singletonSchema<K extends SingletonKey>(key: K, mode: Mode) {
  return SINGLETON_SCHEMAS[key](mode) as ReturnType<(typeof SINGLETON_SCHEMAS)[K]>;
}
