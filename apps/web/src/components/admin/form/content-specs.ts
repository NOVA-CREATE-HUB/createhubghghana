import {
  AUDIENCES,
  CONTENT_ROUTES,
  CORE_AREA_LABELS,
  CORE_AREAS,
  GHANA_REGIONS,
  SUBMISSION_TYPE_LABELS,
  SUBMISSION_TYPES,
  type ContentType,
} from "@create/contract";
import type { FieldSpec, Json, Opt } from "./spec";

// ---------- shared pieces ----------

const AUDIENCE_LABELS: Record<(typeof AUDIENCES)[number], string> = {
  students: "Students",
  schools: "Schools",
  volunteers: "Volunteers",
  partners: "Partners and sponsors",
};

export const audienceOptions: Opt[] = AUDIENCES.map((a) => ({ value: a, label: AUDIENCE_LABELS[a] }));
const coreAreaOptions: Opt[] = CORE_AREAS.map((a) => ({ value: a, label: CORE_AREA_LABELS[a] }));
export const regionOptions: Opt[] = GHANA_REGIONS.map((r) => ({ value: r, label: r }));
const formTypeOptions: Opt[] = SUBMISSION_TYPES.map((t) => ({ value: t, label: SUBMISSION_TYPE_LABELS[t] }));

const HREF_HELP = "A page on this site, like /programmes, or a full address starting with https://";
const SUMMARY_HELP = "One or two sentences. Shown in lists, on cards and in search results.";
const IMAGE_HELP = "Shown at the top of the page and when the link is shared.";
const CHOOSE_REGION = "Choose a region";
const PROGRAMME_LABEL = "Programme";
const HEADING_OPTIONAL = "Heading (optional)";

export function linkFields(labelLabel = "Link text"): FieldSpec[] {
  return [
    { kind: "text", key: "label", label: labelLabel, max: 80, required: true, half: true },
    { kind: "text", key: "href", label: "Link address", help: HREF_HELP, half: true, placeholder: "/get-involved" },
  ];
}

const newLink = (): Json => ({ label: "", href: "" });

export function seoGroup(withNoIndex = true): FieldSpec {
  const fields: FieldSpec[] = [
    {
      kind: "text",
      key: "title",
      label: "Title in search results and shares",
      help: "Leave blank to use the title above. Around 50–60 characters reads best.",
      max: 70,
    },
    {
      kind: "textarea",
      key: "description",
      label: "Description in search results and shares",
      help: "Leave blank to use the summary. One or two sentences.",
      max: 200,
      rows: 2,
    },
    {
      kind: "media",
      key: "ogImageMediaId",
      label: "Image when the link is shared",
      help: "Shown on WhatsApp, X and Facebook. Leave empty to use the main image or the site's default.",
      accept: "image",
    },
  ];
  if (withNoIndex) {
    fields.push({
      kind: "boolean",
      key: "noIndex",
      label: "Hide from search engines",
      help: "The page stays on the site but Google and others won't list it.",
    });
  }
  return { kind: "group", key: "seo", label: "Search and sharing", help: "Optional. How this appears on Google and in shared links.", fields };
}

const heroImage: FieldSpec = { kind: "media", key: "heroMediaId", label: "Main image", help: IMAGE_HELP, accept: "image" };
const programmeRef: FieldSpec = { kind: "ref", key: "programmeId", label: PROGRAMME_LABEL, help: "Links this to a programme page.", refType: "programme", emptyLabel: "Not linked to a programme" };
const summary: FieldSpec = { kind: "textarea", key: "summary", label: "Summary", help: SUMMARY_HELP, max: 400, required: true, rows: 3 };

// ---------- page sections ----------

const sid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().slice(0, 8) : String(Date.now()));

export const SECTION_VARIANTS: Extract<FieldSpec, { kind: "union" }>["variants"] = {
  rich_text: {
    label: "Text",
    fields: [
      { kind: "text", key: "heading", label: HEADING_OPTIONAL, max: 160 },
      { kind: "richtext", key: "body", label: "Text" },
    ],
    create: () => ({ id: sid(), kind: "rich_text", heading: "", body: [] }),
  },
  callout: {
    label: "Callout box",
    help: "A highlighted box for something visitors shouldn't miss.",
    fields: [
      {
        kind: "select",
        key: "tone",
        label: "Style",
        options: [
          { value: "info", label: "Information" },
          { value: "highlight", label: "Highlight" },
          { value: "notice", label: "Important notice" },
        ],
        half: true,
      },
      { kind: "text", key: "title", label: "Title", max: 160, required: true, half: true },
      { kind: "richtext", key: "body", label: "Text", minRows: 3 },
      { kind: "group", key: "link", label: "Link", fields: linkFields(), nullable: { addLabel: "Add a link", removeLabel: "Remove link", create: newLink } },
    ],
    create: () => ({ id: sid(), kind: "callout", tone: "info", title: "", body: [], link: null }),
  },
  stats_strip: {
    label: "Impact statistics",
    fields: [
      { kind: "text", key: "heading", label: HEADING_OPTIONAL, max: 160 },
      { kind: "refList", key: "statIds", label: "Statistics, in order", refType: "impact_stat", max: 12 },
    ],
    create: () => ({ id: sid(), kind: "stats_strip", heading: "", statIds: [] }),
  },
  programme_list: {
    label: "Programme list",
    fields: [
      { kind: "text", key: "heading", label: HEADING_OPTIONAL, max: 160 },
      { kind: "textarea", key: "intro", label: "Introduction", max: 600 },
      { kind: "refList", key: "programmeIds", label: "Programmes", help: "Leave empty to show every published programme in the usual order.", refType: "programme", max: 20 },
      { kind: "boolean", key: "includePlanned", label: "Include planned programmes" },
    ],
    create: () => ({ id: sid(), kind: "programme_list", heading: "", intro: "", programmeIds: [], includePlanned: true }),
  },
  cta: {
    label: "Call to action",
    help: "A short message with one or two buttons.",
    fields: [
      { kind: "text", key: "heading", label: "Heading", max: 160, required: true },
      { kind: "textarea", key: "body", label: "Text", max: 600 },
      { kind: "group", key: "primary", label: "Main button", fields: linkFields("Button text") },
      { kind: "group", key: "secondary", label: "Second button", fields: linkFields("Button text"), nullable: { addLabel: "Add a second button", removeLabel: "Remove second button", create: newLink } },
    ],
    create: () => ({ id: sid(), kind: "cta", heading: "", body: "", primary: newLink(), secondary: null }),
  },
  faq: {
    label: "Questions and answers",
    fields: [
      { kind: "text", key: "heading", label: HEADING_OPTIONAL, max: 160 },
      {
        kind: "list",
        key: "items",
        label: "Questions",
        itemLabel: "Question",
        max: 40,
        create: () => ({ question: "", answer: [] }),
        titleOf: (item) => String(item.question ?? ""),
        fields: [
          { kind: "text", key: "question", label: "Question", max: 240, required: true },
          { kind: "richtext", key: "answer", label: "Answer", minRows: 3 },
        ],
      },
    ],
    create: () => ({ id: sid(), kind: "faq", heading: "", items: [] }),
  },
  image: {
    label: "Image with caption",
    fields: [
      { kind: "media", key: "imageMediaId", label: "Image", accept: "image", required: true },
      { kind: "text", key: "caption", label: "Caption", max: 300 },
      { kind: "select", key: "layout", label: "Size", options: [{ value: "inset", label: "Inside the text column" }, { value: "wide", label: "Full width" }] },
    ],
    create: () => ({ id: sid(), kind: "image", imageMediaId: null, caption: "", layout: "inset" }),
  },
  downloads: {
    label: "Downloads",
    fields: [
      { kind: "text", key: "heading", label: HEADING_OPTIONAL, max: 160 },
      { kind: "refList", key: "resourceIds", label: "Resources", refType: "resource", max: 30 },
      { kind: "refList", key: "reportIds", label: "Reports", refType: "report", max: 30 },
    ],
    create: () => ({ id: sid(), kind: "downloads", heading: "", resourceIds: [], reportIds: [] }),
  },
  partner_wall: {
    label: "Partner logos",
    fields: [
      { kind: "text", key: "heading", label: HEADING_OPTIONAL, max: 160 },
      { kind: "select", key: "tier", label: "Which partners", options: [{ value: "all", label: "All approved partners and sponsors" }, { value: "sponsor", label: "Sponsors only" }, { value: "partner", label: "Partners only" }] },
    ],
    create: () => ({ id: sid(), kind: "partner_wall", heading: "", tier: "all" }),
  },
  form: {
    label: "Form",
    help: "Embeds one of the site's forms. Answers arrive in the Forms inbox.",
    fields: [
      { kind: "text", key: "heading", label: HEADING_OPTIONAL, max: 160 },
      { kind: "textarea", key: "intro", label: "Introduction", max: 600 },
      { kind: "select", key: "formType", label: "Which form", options: formTypeOptions },
    ],
    create: () => ({ id: sid(), kind: "form", heading: "", intro: "", formType: "contact" }),
  },
};

// ---------- content types ----------

export type ContentConfig = {
  fields: FieldSpec[];
  /** What the title field is called for this type. */
  titleLabel: string;
  /** One line under the list heading. */
  description: string;
  /** Where to preview it; types without their own page preview where they appear. */
  previewPath: (slug: string) => string;
  /** Whether it has its own web address (shows the web address field). */
  routable: boolean;
};

const routeOf = (type: ContentType, fallback: string) => (slug: string) => CONTENT_ROUTES[type]?.(slug) ?? fallback;

function title(label: string, max = 160): FieldSpec {
  return { kind: "text", key: "title", label, max, required: true };
}

export const CONTENT_CONFIG: Record<ContentType, ContentConfig> = {
  programme: {
    titleLabel: "Programme name",
    description: "CHSSET, STEMeep and the other programmes, each with its own page.",
    previewPath: routeOf("programme", "/programmes"),
    routable: true,
    fields: [
      title("Programme name"),
      { kind: "text", key: "shortName", label: "Short name or acronym", help: "Set large on the programmes page, e.g. CHSSET.", max: 40, half: true },
      {
        kind: "select",
        key: "programmeStatus",
        label: "Running now or planned?",
        options: [
          { value: "active", label: "Running now" },
          { value: "planned", label: "Planned (not started yet)" },
        ],
        half: true,
      },
      summary,
      { kind: "richtext", key: "description", label: "About the programme" },
      { kind: "checkboxes", key: "audiences", label: "Who it's for", options: audienceOptions },
      { kind: "checkboxes", key: "coreAreas", label: "Core areas", options: coreAreaOptions },
      { kind: "stringList", key: "objectives", label: "Objectives", itemLabel: "Objective", max: 20, maxLength: 300 },
      { kind: "stringList", key: "beneficiaries", label: "Who benefits", itemLabel: "Group", max: 20, maxLength: 300 },
      { kind: "stringList", key: "eligibility", label: "Who can take part (eligibility)", itemLabel: "Rule", max: 20, maxLength: 300 },
      { kind: "richtext", key: "howToParticipate", label: "How to take part", minRows: 4 },
      {
        kind: "group",
        key: "applicationForm",
        label: "Applications",
        help: "Let students, schools or volunteers apply from this programme's page.",
        fields: [
          { kind: "boolean", key: "enabled", label: "Accept applications on the site" },
          {
            kind: "select",
            key: "formType",
            label: "Who applies",
            options: [
              { value: "student_application", label: "Students (student application form)" },
              { value: "school_interest", label: "Schools (school interest form)" },
              { value: "volunteer", label: "Volunteers (volunteer form)" },
            ],
          },
          { kind: "textarea", key: "closedMessage", label: "Message when applications are closed", max: 300, rows: 2 },
        ],
      },
      { kind: "refList", key: "impactStatIds", label: "Impact statistics to show", refType: "impact_stat", max: 12 },
      heroImage,
      { kind: "mediaList", key: "galleryMediaIds", label: "Gallery", accept: "image", max: 24 },
      seoGroup(),
    ],
  },
  event: {
    titleLabel: "Event name",
    description: "Summits, tours, workshops and other dates people can attend.",
    previewPath: routeOf("event", "/events"),
    routable: true,
    fields: [
      title("Event name"),
      summary,
      { kind: "datetime", key: "startsAt", label: "Starts", required: true, half: true },
      { kind: "datetime", key: "endsAt", label: "Ends", help: "Optional.", half: true },
      { kind: "text", key: "venue", label: "Venue", max: 160, half: true },
      { kind: "text", key: "town", label: "Town", max: 80, half: true },
      { kind: "select", key: "region", label: "Region", options: regionOptions, emptyLabel: CHOOSE_REGION, half: true },
      { ...programmeRef, half: true },
      { kind: "richtext", key: "description", label: "About the event" },
      { kind: "boolean", key: "registrationOpen", label: "Registration open", help: "Shows the registration form on the event page." },
      { kind: "number", key: "capacity", label: "Places available", help: "Leave empty for no limit.", nullable: true, half: true },
      { kind: "text", key: "externalRegistrationUrl", label: "Register on another website instead", help: "Only if registration happens elsewhere. Must start with https://", half: true },
      heroImage,
      seoGroup(),
    ],
  },
  story: {
    titleLabel: "Headline",
    description: "Real stories from students, teachers and schools, published with consent.",
    previewPath: routeOf("story", "/stories"),
    routable: true,
    fields: [
      title("Headline"),
      summary,
      { kind: "text", key: "subjectDescription", label: "How the person is described", help: "For example “SHS 2 student, Bibiani”. Avoid the full names of under-18s.", max: 160 },
      { kind: "richtext", key: "body", label: "Story" },
      {
        kind: "boolean",
        key: "consentObtained",
        label: "Consent recorded",
        help: "The person (or a parent or guardian for under-18s) agreed to this story and any photos being published. Needed before publishing.",
      },
      { kind: "textarea", key: "consentNote", label: "Consent notes", help: "Who agreed, when and how. Not shown on the site.", max: 400, rows: 2 },
      programmeRef,
      heroImage,
      seoGroup(),
    ],
  },
  post: {
    titleLabel: "Headline",
    description: "News, announcements and event highlights.",
    previewPath: routeOf("post", "/news"),
    routable: true,
    fields: [
      title("Headline"),
      summary,
      {
        kind: "select",
        key: "category",
        label: "Kind of post",
        options: [
          { value: "news", label: "News" },
          { value: "event_highlight", label: "Event highlight" },
          { value: "announcement", label: "Announcement" },
        ],
        half: true,
      },
      { kind: "text", key: "author", label: "Written by", max: 120, half: true },
      { kind: "richtext", key: "body", label: "Article" },
      { kind: "stringList", key: "tags", label: "Tags", itemLabel: "Tag", max: 10, maxLength: 40 },
      heroImage,
      seoGroup(),
    ],
  },
  resource: {
    titleLabel: "Resource title",
    description: "Learning materials, guides and downloads.",
    previewPath: routeOf("resource", "/resources"),
    routable: true,
    fields: [
      title("Resource title"),
      summary,
      {
        kind: "select",
        key: "resourceType",
        label: "Kind of resource",
        options: [
          { value: "download", label: "Download" },
          { value: "course", label: "Course" },
          { value: "guide", label: "Guide" },
          { value: "video", label: "Video" },
          { value: "link", label: "Link to another website" },
        ],
        half: true,
      },
      { ...programmeRef, half: true },
      { kind: "richtext", key: "description", label: "Description" },
      { kind: "media", key: "fileMediaId", label: "File to download", help: "A PDF or video from the media library." },
      { kind: "text", key: "externalUrl", label: "Or a link to it", help: "If the resource lives on another website. Must start with https://" },
      { kind: "checkboxes", key: "audiences", label: "Who it's for", options: audienceOptions },
      { kind: "checkboxes", key: "coreAreas", label: "Core areas", options: coreAreaOptions },
      { kind: "media", key: "coverMediaId", label: "Cover image", accept: "image" },
      seoGroup(),
    ],
  },
  report: {
    titleLabel: "Report title",
    description: "Project and impact reports, as PDFs.",
    previewPath: routeOf("report", "/impact"),
    routable: true,
    fields: [
      title("Report title"),
      summary,
      { kind: "text", key: "period", label: "Period covered", help: "For example “2025/26 academic year”.", max: 80, half: true },
      { kind: "number", key: "year", label: "Year", nullable: true, half: true, placeholder: "2026" },
      { kind: "media", key: "fileMediaId", label: "Report PDF", accept: "document", required: true },
      { kind: "media", key: "coverMediaId", label: "Cover image", accept: "image" },
      programmeRef,
      seoGroup(),
    ],
  },
  partner: {
    titleLabel: "Organisation name",
    description: "Sponsors and partners. Logos show only once a partner has approved it.",
    previewPath: () => "/partners",
    routable: false,
    fields: [
      title("Organisation name"),
      {
        kind: "select",
        key: "tier",
        label: "Relationship",
        options: [
          { value: "sponsor", label: "Sponsor" },
          { value: "partner", label: "Partner" },
        ],
        half: true,
      },
      { kind: "text", key: "url", label: "Website", help: "Starts with https://", half: true },
      {
        kind: "boolean",
        key: "approved",
        label: "Approved to show their name and logo",
        help: "Turn on only once the partner has agreed in writing. Until then the site says approval is to be confirmed.",
      },
      { kind: "textarea", key: "description", label: "About the partnership", max: 400 },
      { kind: "media", key: "logoMediaId", label: "Logo", accept: "image" },
    ],
  },
  impact_stat: {
    titleLabel: "What it counts",
    description: "The figures on the homepage and impact page. Each needs a source.",
    previewPath: () => "/impact",
    routable: false,
    fields: [
      { kind: "text", key: "title", label: "What it counts", help: "For example “Students reached”.", max: 120, required: true },
      { kind: "number", key: "value", label: "Figure", half: true },
      { kind: "text", key: "suffix", label: "After the number", help: "For example + or %.", max: 8, half: true },
      { kind: "textarea", key: "description", label: "More detail", max: 300, rows: 2 },
      { kind: "textarea", key: "source", label: "Source", help: "Where the figure comes from: a report, a register, a survey. Shown on the impact page.", max: 300, required: true, rows: 2 },
      { kind: "text", key: "sourceUrl", label: "Link to the source", help: "Optional. Starts with https://" },
      {
        kind: "boolean",
        key: "verified",
        label: "Verified",
        help: "Turn on only once someone has checked the figure against the source. Until then the site shows “Figure pending verification”.",
      },
      { kind: "date", key: "verifiedAt", label: "Date verified", help: "Filled in for you when you mark it verified.", half: true },
      { ...programmeRef, half: true },
    ],
  },
  tour_stop: {
    titleLabel: "School name",
    description: "Schools on the CHSSET tour map.",
    previewPath: () => "/",
    routable: false,
    fields: [
      title("School name"),
      { kind: "text", key: "town", label: "Town", max: 80, required: true, half: true },
      { kind: "select", key: "region", label: "Region", options: regionOptions, emptyLabel: CHOOSE_REGION, half: true },
      { kind: "latlng", key: "location", label: "Location on the map" },
      { kind: "date", key: "visitDate", label: "Visit date", half: true },
      { kind: "number", key: "studentsReached", label: "Students reached", nullable: true, half: true },
      { kind: "boolean", key: "verified", label: "Verified", help: "The visit and figures have been checked. Unverified stops show as pending." },
      { kind: "textarea", key: "notes", label: "Notes", max: 400, rows: 2 },
      programmeRef,
      { kind: "mediaList", key: "mediaIds", label: "Photos", accept: "image", max: 12 },
    ],
  },
  team_member: {
    titleLabel: "Full name",
    description: "People shown on the About page.",
    previewPath: () => "/about",
    routable: false,
    fields: [
      { kind: "text", key: "title", label: "Full name", max: 120, required: true, half: true },
      { kind: "text", key: "role", label: "Role", max: 120, required: true, half: true },
      { kind: "textarea", key: "bio", label: "Short biography", max: 800, rows: 4 },
      { kind: "media", key: "photoMediaId", label: "Photo", accept: "image" },
      {
        kind: "list",
        key: "links",
        label: "Links",
        itemLabel: "Link",
        max: 5,
        create: newLink,
        titleOf: (item) => String(item.label ?? ""),
        fields: linkFields(),
      },
    ],
  },
  page: {
    titleLabel: "Page title",
    description: "About, Get involved, Contact and other pages built from blocks.",
    previewPath: (slug) => `/${slug}`,
    routable: true,
    fields: [
      title("Page title"),
      { kind: "textarea", key: "summary", label: "Introduction", help: "Shown under the title and in search results.", max: 400 },
      heroImage,
      {
        kind: "union",
        key: "sections",
        label: "Page blocks",
        help: "The page is built from these blocks, top to bottom. Open a block to edit it.",
        itemLabel: "Block",
        discriminator: "kind",
        variants: SECTION_VARIANTS,
        max: 40,
      },
      seoGroup(),
    ],
  },
};

/** Lists sorted for the sidebar: the most-used first. */
export const CONTENT_NAV_ORDER: ContentType[] = [
  "programme",
  "event",
  "post",
  "story",
  "page",
  "resource",
  "report",
  "partner",
  "impact_stat",
  "tour_stop",
  "team_member",
];
