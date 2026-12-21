import { markdownToRichText, paragraphs } from "@create/contract";

/** Copy is taken from docs/CONTENT.md and the brief; editors refine it in the CMS. */

const ABOUT_INTRO =
  "CREATE Hub Ghana is a not-for-profit, youth-focused organisation. We empower young people through practical education, technology, innovation, entrepreneurship and economic literacy, and we work to widen access to opportunity.";
const CREATE_EXPANSION = "Career Readiness through Education, Applications, Technology, and Empowerment";
const VISION =
  "To empower every young Ghanaian with the skills, knowledge, and mindset needed to lead in technology, innovation, and social development.";
const MISSION =
  "To deliver world-class education, mentorship, and resources through experiential learning and community-driven initiatives.";

const link = (label: string, href: string) => ({ label, href });
const GET_INVOLVED = "/get-involved";
const PROGRAMMES = "/programmes";
const PARTNERS = "/partners";
const NEWS = "/news";
const GET_INVOLVED_LABEL = "Get involved";
const PARTNER_WITH_US = "Partner with us";

export const SITE = {
  orgName: "CREATE Hub Ghana",
  tagline: CREATE_EXPANSION,
  description: ABOUT_INTRO,
  email: "info@createhubghana.org",
  phone: "+233 59 484 9077",
  address: ["CREATE Hub Ghana, Dk Koranye Avenue", "Bibiani, Western North Region, Ghana"],
};

export function pages(homeStatIds: string[]) {
  return [
    {
      slug: "about",
      draft: {
        title: "About CREATE Hub Ghana",
        summary: ABOUT_INTRO,
        sections: [
          { id: "intro", kind: "rich_text", heading: "Who we are", body: paragraphs(ABOUT_INTRO, `CREATE stands for ${CREATE_EXPANSION}.`) },
          { id: "vision", kind: "rich_text", heading: "Our vision", body: paragraphs(VISION) },
          { id: "mission", kind: "rich_text", heading: "Our mission", body: paragraphs(MISSION) },
          {
            id: "values",
            kind: "rich_text",
            heading: "Our values",
            body: markdownToRichText("- Pan-Africanism\n- Innovation\n- Empowerment\n- Sustainability"),
          },
          { id: "impact", kind: "stats_strip", heading: "Our reach so far", statIds: homeStatIds },
          {
            id: "join",
            kind: "cta",
            heading: "Take part",
            body: "Students, schools, volunteers and partners can all get involved.",
            primary: link(GET_INVOLVED_LABEL, GET_INVOLVED),
            secondary: link("See our programmes", PROGRAMMES),
          },
        ],
      },
    },
    {
      slug: "get-involved",
      draft: {
        title: GET_INVOLVED_LABEL,
        summary: "Ways for students, schools, volunteers and partners to take part in CREATE Hub Ghana's work.",
        sections: [
          {
            id: "ways",
            kind: "rich_text",
            heading: "Choose how you want to take part",
            body: markdownToRichText(
              "### Students\nApply to a programme from its page.\n\n### Schools\nRegister your school's interest in a tour visit or STEM activities.\n\n### Volunteers\nShare your skills as a mentor or helper at events.\n\n### Partners\nSupport a programme, sponsor an event or help build CREATE Labs.",
            ),
          },
          { id: "school", kind: "form", heading: "Register your school's interest", intro: "", formType: "school_interest" },
          { id: "volunteer", kind: "form", heading: "Volunteer with us", intro: "", formType: "volunteer" },
        ],
      },
    },
    {
      slug: "partners",
      draft: {
        title: "Our sponsor and partners",
        summary: "The organisations that support CREATE Hub Ghana's programmes.",
        sections: [
          {
            id: "intro",
            kind: "rich_text",
            heading: "",
            body: paragraphs("These organisations are listed on our current website. We are confirming approval to display each partner's branding."),
          },
          { id: "wall", kind: "partner_wall", heading: "Partners", tier: "all" },
          { id: "enquiry", kind: "form", heading: PARTNER_WITH_US, intro: "Tell us how your organisation would like to work with us.", formType: "partnership" },
        ],
      },
    },
    {
      slug: "contact",
      draft: {
        title: "Contact us",
        summary: "Email, call or write to CREATE Hub Ghana in Bibiani, Western North Region.",
        sections: [
          {
            id: "details",
            kind: "rich_text",
            heading: "Get in touch",
            body: markdownToRichText(
              `Email: [${SITE.email}](mailto:${SITE.email})\n\nPhone: [${SITE.phone}](tel:+233594849077)\n\n${SITE.address.join(", ")}`,
            ),
          },
          { id: "form", kind: "form", heading: "Send us a message", intro: "", formType: "contact" },
        ],
      },
    },
  ];
}


export function homepage(ids: { programmes: string[]; stats: string[]; events: string[]; heroMediaId: string | null }) {
  return {
    announcement: { enabled: false, text: "", link: null },
    hero: {
      eyebrow: CREATE_EXPANSION,
      heading: "Practical tech, enterprise and leadership skills for young Ghanaians",
      subheading: VISION,
      primaryCta: link("Find a programme", PROGRAMMES),
      secondaryCta: link(GET_INVOLVED_LABEL, GET_INVOLVED),
      imageMediaId: ids.heroMediaId,
    },
    pathways: [
      { audience: "students", title: "I'm a student", body: "Find a programme and apply.", link: link("Student programmes", PROGRAMMES) },
      { audience: "schools", title: "I represent a school", body: "Bring a tour or STEM activities to your school.", link: link("Register your school", GET_INVOLVED) },
      { audience: "volunteers", title: "I want to volunteer", body: "Mentor students or help at events.", link: link("Volunteer", GET_INVOLVED) },
      { audience: "partners", title: "I represent an organisation", body: "Support a programme or sponsor an event.", link: link(PARTNER_WITH_US, PARTNERS) },
    ],
    featuredProgrammeIds: ids.programmes,
    featuredStoryIds: [],
    featuredEventIds: ids.events,
    impactStatIds: ids.stats,
    sections: [
      { key: "pathways", enabled: true, heading: "Find your way in", intro: "" },
      { key: "programmes", enabled: true, heading: "Our programmes", intro: "" },
      { key: "impact", enabled: true, heading: "Our reach so far", intro: "" },
      { key: "tour_map", enabled: true, heading: "Where the tour has been", intro: "" },
      { key: "events", enabled: true, heading: "Upcoming events", intro: "" },
      { key: "stories", enabled: true, heading: "Stories", intro: "" },
      { key: "partners", enabled: true, heading: "Our sponsor and partners", intro: "" },
      { key: "news", enabled: true, heading: "News and resources", intro: "" },
    ],
    seo: { title: "", description: "", ogImageMediaId: null },
  };
}

export const NAVIGATION = {
  header: [
    { ...link("About", "/about"), children: [] },
    { ...link("Programmes", PROGRAMMES), children: [] },
    { ...link("Events", "/events"), children: [] },
    { ...link("Impact", "/impact"), children: [link("Impact stories", "/stories"), link("Partners", PARTNERS)] },
    { ...link("News and resources", NEWS), children: [link("News", NEWS), link("Resources", "/resources")] },
    { ...link("Contact", "/contact"), children: [] },
  ],
  headerCta: link(GET_INVOLVED_LABEL, GET_INVOLVED),
  footer: [
    { heading: "Programmes", links: [link("All programmes", PROGRAMMES), link("Events", "/events")] },
    { heading: "Take part", links: [link(GET_INVOLVED_LABEL, GET_INVOLVED), link(PARTNER_WITH_US, PARTNERS)] },
    { heading: "About", links: [link("About us", "/about"), link("Contact us", "/contact")] },
  ],
  legal: [],
};

export function siteSettings(logoMediaId: string | null) {
  return {
    orgName: SITE.orgName,
    tagline: SITE.tagline,
    description: SITE.description,
    contact: { email: SITE.email, phone: SITE.phone, addressLines: SITE.address, mapUrl: "" },
    social: [],
    branding: {
      logoMediaId,
      logoAlt: "CREATE Hub Ghana logo: a map of Ghana shaded from indigo to teal, overlaid with a network of nodes",
      faviconMediaId: null,
      sponsor: { name: "Sponsoring institution (logo to be confirmed)", url: "", logoMediaId: null, isDemo: true },
    },
    seo: {
      titleTemplate: "%s · CREATE Hub Ghana",
      defaultTitle: "CREATE Hub Ghana",
      description: "Programmes, events and resources that give young people in Ghana practical skills in STEM, technology, enterprise and leadership.",
      ogImageMediaId: logoMediaId,
    },
  };
}
