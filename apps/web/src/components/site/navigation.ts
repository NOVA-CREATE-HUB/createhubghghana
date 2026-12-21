/**
 * Site navigation and contact details, hard-coded until the CMS
 * `navigation` and `site_settings` singletons are wired in. Shape mirrors
 * those payloads (label + href links, header CTA).
 */
export type NavLink = { label: string; href: string };

export const primaryNav: NavLink[] = [
  { label: "About", href: "/about" },
  { label: "Programmes", href: "/programmes" },
  { label: "Events", href: "/events" },
  { label: "Impact", href: "/impact" },
  { label: "News", href: "/news" },
  { label: "Partners", href: "/partners" },
  { label: "Contact", href: "/contact" },
];

export const headerCta: NavLink = { label: "Get involved", href: "/get-involved" };

export const footerNav: NavLink[] = [
  ...primaryNav,
  { label: "Get involved", href: "/get-involved" },
];

export const siteSettings = {
  orgName: "CREATE Hub Ghana",
  expansion:
    "Career Readiness through Education, Applications, Technology, and Empowerment",
  description:
    "A youth nonprofit in Bibiani, Western North, preparing young Ghanaians for work and enterprise.",
  email: "info@createhubghana.org",
  phone: "+233 59 484 9077",
  phoneHref: "tel:+233594849077",
  address: ["CREATE Hub Ghana", "Dk Koranye Avenue", "Bibiani, Western North Region", "Ghana"],
  /** Empty until the sponsoring institution's approved branding arrives. */
  sponsor: null as null | { name: string; href: string | null },
  socialLinks: [] as NavLink[],
  demoNoticeHref: "/sample-content",
};
