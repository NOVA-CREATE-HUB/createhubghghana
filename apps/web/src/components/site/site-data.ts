import "server-only";
import type { Metadata } from "next";
import type { Seo } from "@create/contract";
import { getSingleton, mediaOf, type Media } from "@/lib/public-api";
import { fallbackNav, fallbackSettings, type NavItem, type NavLink } from "./navigation";

/**
 * Site-wide data (settings + navigation) normalised for the chrome, with the
 * facts from docs/CONTENT.md as a fallback so the header, footer and contact
 * details survive an API outage.
 */

export type SiteSettings = {
  orgName: string;
  tagline: string;
  description: string;
  email: string;
  phone: string;
  phoneHref: string | null;
  addressLines: string[];
  mapUrl: string;
  social: { platform: string; url: string }[];
  sponsor: { name: string; url: string; isDemo: boolean; logo: Media | null };
  logo: Media | null;
  seo: { titleTemplate: string; defaultTitle: string; description: string; ogImage: Media | null };
};

export function telHref(phone: string): string | null {
  const digits = phone.replace(/[^\d+]/g, "");
  return digits.length >= 9 ? `tel:${digits}` : null;
}

export async function getSettings(): Promise<SiteSettings> {
  const { data, media } = await getSingleton("site_settings");
  const f = fallbackSettings;
  if (!data) return f;
  const phone = data.contact.phone || f.phone;
  return {
    orgName: data.orgName || f.orgName,
    tagline: data.tagline || f.tagline,
    description: data.description || f.description,
    email: data.contact.email || f.email,
    phone,
    phoneHref: telHref(phone),
    addressLines: data.contact.addressLines.length ? data.contact.addressLines : f.addressLines,
    mapUrl: data.contact.mapUrl,
    social: data.social.filter((s) => s.url),
    sponsor: {
      name: data.branding.sponsor.name,
      url: data.branding.sponsor.url,
      isDemo: data.branding.sponsor.isDemo,
      logo: mediaOf(media, data.branding.sponsor.logoMediaId),
    },
    logo: mediaOf(media, data.branding.logoMediaId),
    seo: {
      titleTemplate: data.seo.titleTemplate.includes("%s") ? data.seo.titleTemplate : f.seo.titleTemplate,
      defaultTitle: data.seo.defaultTitle || f.seo.defaultTitle,
      description: data.seo.description || f.seo.description,
      ogImage: mediaOf(media, data.seo.ogImageMediaId),
    },
  };
}

export type SiteNav = {
  header: NavItem[];
  cta: NavLink;
  footer: { heading: string; links: NavLink[] }[];
  legal: NavLink[];
};

type RawLink = { label: string; href: string; hidden?: boolean };
/** Drops hidden and half-filled links (previews can include both). */
const visible = (links: RawLink[]): NavLink[] =>
  links.filter((l) => !l.hidden && l.href && l.label).map(({ label, href }) => ({ label, href }));

export async function getNavigation(): Promise<SiteNav> {
  const { data } = await getSingleton("navigation");
  const header: NavItem[] = (data?.header ?? [])
    .filter((l) => !l.hidden && l.href && l.label)
    .map((l) => ({ label: l.label, href: l.href, children: visible(l.children) }));
  if (!data || header.length === 0) return fallbackNav;
  const footer = data.footer.map((g) => ({ heading: g.heading, links: visible(g.links) })).filter((g) => g.links.length);
  return {
    header,
    cta: data.headerCta?.href ? { label: data.headerCta.label, href: data.headerCta.href } : fallbackNav.cta,
    footer: footer.length ? footer : fallbackNav.footer,
    legal: visible(data.legal),
  };
}

/** Absolute site origin for canonical URLs, OG images and the sitemap. */
export const SITE_URL = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

type PageMetaInput = {
  /** The page's own title (the template adds the organisation name). */
  title: string;
  description?: string;
  path: string;
  seo?: Partial<Seo> | null;
  media?: Record<string, Media>;
  /** Image to share when the item has no SEO image of its own. */
  image?: Media | null;
};

/**
 * Metadata from CMS SEO fields, falling back to the item's own title and
 * summary, then to the site defaults (set in the (site) layout).
 */
export function pageMetadata({ title, description, path, seo, media = {}, image }: PageMetaInput): Metadata {
  const metaTitle = seo?.title || title;
  const metaDescription = seo?.description || description || undefined;
  const og = mediaOf(media, seo?.ogImageMediaId) ?? image ?? null;
  return {
    title: metaTitle,
    description: metaDescription,
    alternates: { canonical: path },
    robots: seo?.noIndex ? { index: false, follow: true } : undefined,
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      url: path,
      type: "website",
      ...(og ? { images: [{ url: og.url, alt: og.alt, width: og.width ?? undefined, height: og.height ?? undefined }] } : {}),
    },
  };
}
