import { HOMEPAGE_SECTION_KEYS, SOCIAL_PLATFORMS, type HomepageSectionKey, type SocialPlatform } from "@create/contract";
import { audienceOptions, linkFields } from "./content-specs";
import type { FieldSpec, Json } from "./spec";

const newLink = (): Json => ({ label: "", href: "" });
const linkLabel = (item: Json) => String(item.label ?? "");

export const HOMEPAGE_SECTION_LABELS: Record<HomepageSectionKey, string> = {
  pathways: "Pathways (“I am a student / school / volunteer / partner”)",
  programmes: "Programmes",
  impact: "Impact figures",
  tour_map: "CHSSET tour map",
  events: "Upcoming events",
  stories: "Stories",
  partners: "Sponsor and partners",
  news: "Latest news",
};

/** Blocks the home page no longer shows (news, stories and pathways have their own pages or the testimonials band). */
const RETIRED_SECTIONS = new Set<string>(["pathways", "stories", "news"]);

/** Every homepage block the page shows, once, in the saved order, missing ones appended; retired blocks are dropped. */
export function normaliseHomepage(draft: Json): Json {
  const saved = Array.isArray(draft.sections) ? (draft.sections as Json[]) : [];
  const sections = saved.filter((s) => !RETIRED_SECTIONS.has(String(s.key)));
  const present = new Set(sections.map((s) => s.key));
  const missing = HOMEPAGE_SECTION_KEYS.filter((k) => !present.has(k) && !RETIRED_SECTIONS.has(k)).map((key) => ({ key, enabled: true, heading: "", intro: "" }));
  return missing.length || sections.length !== saved.length ? { ...draft, sections: [...sections, ...missing] } : draft;
}

export const HOMEPAGE_FIELDS: FieldSpec[] = [
  {
    kind: "group",
    key: "hero",
    label: "Top of the homepage",
    help: "The first thing visitors see.",
    fields: [
      { kind: "text", key: "eyebrow", label: "Small line above the heading", max: 80 },
      { kind: "text", key: "heading", label: "Main heading", max: 160, required: true },
      { kind: "textarea", key: "subheading", label: "Text under the heading", max: 400, rows: 3 },
      { kind: "group", key: "primaryCta", label: "Main button", fields: linkFields("Button text") },
      {
        kind: "group",
        key: "secondaryCta",
        label: "Second button",
        fields: linkFields("Button text"),
        nullable: { addLabel: "Add a second button", removeLabel: "Remove second button", create: newLink },
      },
      { kind: "media", key: "imageMediaId", label: "Image", help: "Optional. Without one, the tour map shows.", accept: "image" },
    ],
  },
  {
    kind: "group",
    key: "announcement",
    label: "Announcement bar",
    help: "A one-line notice across the top of every page.",
    fields: [
      { kind: "boolean", key: "enabled", label: "Show the announcement bar" },
      { kind: "text", key: "text", label: "Announcement", max: 200 },
      {
        kind: "group",
        key: "link",
        label: "Link",
        fields: linkFields(),
        nullable: { addLabel: "Add a link", removeLabel: "Remove link", create: newLink },
      },
    ],
  },
  {
    kind: "list",
    key: "pathways",
    label: "Pathways",
    help: "Routes for each audience. Up to four.",
    itemLabel: "Pathway",
    max: 4,
    create: () => ({ audience: "students", title: "", body: "", link: newLink() }),
    titleOf: (item) => String(item.title ?? ""),
    fields: [
      { kind: "select", key: "audience", label: "Audience", options: audienceOptions, half: true },
      { kind: "text", key: "title", label: "Title", max: 80, required: true, half: true },
      { kind: "textarea", key: "body", label: "Text", max: 300, rows: 2 },
      { kind: "group", key: "link", label: "Link", fields: linkFields() },
    ],
  },
  {
    kind: "divider",
    key: "featured",
    label: "Featured items",
    help: "Only published items show.",
  },
  { kind: "refList", key: "featuredProgrammeIds", label: "Featured programmes", refType: "programme", max: 6 },
  { kind: "refList", key: "impactStatIds", label: "Headline figures", refType: "impact_stat", max: 8 },
  { kind: "refList", key: "featuredEventIds", label: "Featured events", refType: "event", max: 6 },
  { kind: "refList", key: "featuredStoryIds", label: "Featured stories", refType: "story", max: 6 },
  {
    kind: "list",
    key: "sections",
    label: "Homepage sections",
    help: "Reorder, hide or rename the homepage blocks.",
    itemLabel: "Section",
    fixed: true,
    titleOf: (item) => {
      const name = HOMEPAGE_SECTION_LABELS[item.key as HomepageSectionKey] ?? String(item.key);
      return item.enabled === false ? `${name} (hidden)` : name;
    },
    fields: [
      { kind: "boolean", key: "enabled", label: "Show this section" },
      { kind: "text", key: "heading", label: "Heading", help: "Blank uses the standard heading.", max: 160 },
      { kind: "textarea", key: "intro", label: "Introduction", max: 400, rows: 2 },
    ],
  },
  {
    kind: "group",
    key: "seo",
    label: "Search and sharing",
    fields: [
      { kind: "text", key: "title", label: "Title in search results", help: "Blank uses the site's default.", max: 70 },
      { kind: "textarea", key: "description", label: "Description in search results", max: 200, rows: 2 },
      { kind: "media", key: "ogImageMediaId", label: "Image when shared", accept: "image" },
    ],
  },
];

const navLinkFields: FieldSpec[] = [
  ...linkFields(),
  {
    kind: "boolean",
    key: "hidden",
    label: "Hide this link",
    help: "Kept here, not shown on the site.",
  },
];

export const NAVIGATION_FIELDS: FieldSpec[] = [
  {
    kind: "list",
    key: "header",
    label: "Header menu",
    help: "Links across the top of every page, left to right.",
    itemLabel: "Menu link",
    max: 10,
    create: () => ({ label: "", href: "", children: [] }),
    titleOf: linkLabel,
    fields: [
      ...navLinkFields,
      {
        kind: "list",
        key: "children",
        label: "Drop-down links",
        help: "Optional links grouped under this one.",
        itemLabel: "Link",
        max: 12,
        create: newLink,
        titleOf: linkLabel,
        fields: navLinkFields,
      },
    ],
  },
  {
    kind: "group",
    key: "headerCta",
    label: "Header button",
    help: "The highlighted button on the right, e.g. “Get involved”.",
    fields: linkFields("Button text"),
    nullable: { addLabel: "Add a header button", removeLabel: "Remove header button", create: newLink },
  },
  {
    kind: "list",
    key: "footer",
    label: "Footer columns",
    itemLabel: "Column",
    max: 6,
    create: () => ({ heading: "", links: [] }),
    titleOf: (item) => String(item.heading ?? ""),
    fields: [
      { kind: "text", key: "heading", label: "Column heading", max: 60, required: true },
      { kind: "list", key: "links", label: "Links", itemLabel: "Link", max: 12, create: newLink, titleOf: linkLabel, fields: navLinkFields },
    ],
  },
  {
    kind: "list",
    key: "legal",
    label: "Small print links",
    help: "Privacy, accessibility and similar links at the very bottom.",
    itemLabel: "Link",
    max: 6,
    create: newLink,
    titleOf: linkLabel,
    fields: navLinkFields,
  },
];

const SOCIAL_LABELS: Record<SocialPlatform, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  x: "X (Twitter)",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
};

export const SETTINGS_FIELDS: FieldSpec[] = [
  { kind: "text", key: "orgName", label: "Organisation name", max: 120, required: true },
  { kind: "text", key: "tagline", label: "Tagline", max: 200 },
  { kind: "textarea", key: "description", label: "Short description", help: "Shown in the footer.", max: 600 },
  {
    kind: "group",
    key: "contact",
    label: "Contact details",
    help: "Shown in the footer and on the Contact page.",
    fields: [
      { kind: "text", key: "email", label: "Email address", inputType: "email", required: true, half: true },
      { kind: "text", key: "phone", label: "Phone number", inputType: "tel", max: 40, half: true, placeholder: "+233 24 123 4567" },
      { kind: "stringList", key: "addressLines", label: "Postal address", itemLabel: "Address line", max: 5, maxLength: 120 },
      { kind: "text", key: "mapUrl", label: "Map link", help: "A Google Maps link to the office." },
    ],
  },
  {
    kind: "list",
    key: "social",
    label: "Social media links",
    itemLabel: "Social link",
    max: SOCIAL_PLATFORMS.length,
    create: () => ({ platform: "facebook", url: "" }),
    titleOf: (item) => SOCIAL_LABELS[item.platform as SocialPlatform] ?? "Social link",
    fields: [
      { kind: "select", key: "platform", label: "Platform", options: SOCIAL_PLATFORMS.map((p) => ({ value: p, label: SOCIAL_LABELS[p] })), half: true },
      { kind: "text", key: "url", label: "Profile address", help: "Starts with https://", half: true },
    ],
  },
  {
    kind: "group",
    key: "branding",
    label: "Logo and branding",
    fields: [
      { kind: "media", key: "logoMediaId", label: "Logo", accept: "image" },
      { kind: "text", key: "logoAlt", label: "Logo description", help: "Read aloud by screen readers, e.g. “CREATE Hub Ghana”.", max: 200 },
      { kind: "media", key: "faviconMediaId", label: "Browser tab icon", help: "A small square image.", accept: "image" },
      {
        kind: "group",
        key: "sponsor",
        label: "Sponsoring institution",
        help: "Shown as “Supported by” in the footer.",
        fields: [
          { kind: "text", key: "name", label: "Name", max: 120, half: true },
          { kind: "text", key: "url", label: "Website", help: "Starts with https://", half: true },
          { kind: "media", key: "logoMediaId", label: "Approved logo", accept: "image" },
          { kind: "boolean", key: "isDemo", label: "These details are placeholders", help: "Shows a “Sample content” marker until the real sponsor details are confirmed." },
        ],
      },
    ],
  },
  {
    kind: "group",
    key: "seo",
    label: "Search and sharing defaults",
    help: "Used for every page that doesn't set its own.",
    fields: [
      { kind: "text", key: "titleTemplate", label: "Page title pattern", help: "Put %s where each page's title goes, e.g. “%s · CREATE Hub Ghana”.", max: 80, required: true },
      { kind: "text", key: "defaultTitle", label: "Homepage and default title", max: 70, required: true },
      { kind: "textarea", key: "description", label: "Default description", max: 200, required: true, rows: 2 },
      { kind: "media", key: "ogImageMediaId", label: "Default image when shared", help: "1200 × 630 pixels works best.", accept: "image" },
    ],
  },
];
