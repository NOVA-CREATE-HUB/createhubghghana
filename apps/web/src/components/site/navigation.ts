/**
 * Fallback navigation and contact details, used only when the API cannot be
 * reached. The live values come from the CMS `navigation` and
 * `site_settings` singletons (see site-data.ts). Facts from docs/CONTENT.md.
 */
export type NavLink = { label: string; href: string };
export type NavItem = NavLink & { children: NavLink[] };

const ORG = "CREATE Hub Ghana";

export const fallbackNav = {
  header: [
    { label: "About", href: "/about", children: [] },
    { label: "Programmes", href: "/programmes", children: [] },
    { label: "Events", href: "/events", children: [] },
    { label: "Impact", href: "/impact", children: [] },
    { label: "News", href: "/news", children: [] },
    { label: "Partners", href: "/partners", children: [] },
    { label: "Contact", href: "/contact", children: [] },
  ] as NavItem[],
  cta: { label: "Get involved", href: "/get-involved" },
  footer: [
    {
      heading: "Take part",
      links: [
        { label: "Get involved", href: "/get-involved" },
        { label: "Programmes", href: "/programmes" },
        { label: "Events", href: "/events" },
      ],
    },
    {
      heading: "About",
      links: [
        { label: "About us", href: "/about" },
        { label: "Contact us", href: "/contact" },
      ],
    },
  ],
  legal: [] as NavLink[],
};

export const fallbackSettings = {
  orgName: ORG,
  tagline: "Career Readiness through Education, Applications, Technology, and Empowerment",
  description:
    "A not-for-profit, youth-focused organisation in Bibiani, Western North, preparing young Ghanaians for work and enterprise.",
  email: "info@createhubghana.org",
  phone: "+233 59 484 9077",
  phoneHref: "tel:+233594849077",
  addressLines: ["CREATE Hub Ghana, Dk Koranye Avenue", "Bibiani, Western North Region, Ghana"],
  mapUrl: "",
  social: [] as { platform: string; url: string }[],
  sponsor: { name: "", url: "", isDemo: true, logo: null },
  logo: null,
  seo: {
    titleTemplate: `%s · ${ORG}`,
    defaultTitle: ORG,
    description:
      "Programmes, events and resources that give young people in Ghana practical skills in STEM, technology, enterprise and leadership.",
    ogImage: null,
  },
};

/** Always-available routes that are not in the CMS menus. */
export const SAMPLE_CONTENT_HREF = "/sample-content";
