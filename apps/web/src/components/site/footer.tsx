import Link from "next/link";
import { Container } from "@/components/ui/container";
import { NodeMark } from "@/components/ui/node-mark";
import { SAMPLE_CONTENT_HREF } from "./navigation";
import { getNavigation, getSettings } from "./site-data";

const SOCIAL_LABELS: Record<string, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  x: "X",
  linkedin: "LinkedIn",
  youtube: "YouTube",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
};

/** Always-present pages for the "Insight & resources" column (team Figma footer). */
const INSIGHT_LINKS = [
  { href: "/news", label: "News" },
  { href: "/resources", label: "Resources" },
  { href: "/stories", label: "Impact stories" },
  { href: "/impact", label: "Our impact" },
];

const colHeading = "font-body text-[0.75rem] font-semibold tracking-[0.08em] uppercase text-paper";
const colLink =
  "inline-flex min-h-9 items-center text-on-night-muted underline-offset-[6px] decoration-teal decoration-2 hover:text-paper hover:underline";

/** Footer layout from the team Figma: wordmark + four link columns, office row, then a base bar. Content comes from the CMS. */
export async function Footer() {
  const [s, nav] = await Promise.all([getSettings(), getNavigation()]);
  const sponsorConfirmed = s.sponsor.name && !s.sponsor.isDemo;
  const groups = [...nav.footer, { heading: "Insight & resources", links: INSIGHT_LINKS }, ...(nav.legal.length ? [{ heading: "Legal", links: nav.legal }] : [])];
  return (
    <footer className="on-night bg-night text-[0.9375rem] text-paper">
      <Container className="grid gap-(--space-xl) pt-(--space-section) pb-(--space-xl) lg:grid-cols-12 lg:gap-(--space-gutter)">
        <div className="flex flex-col gap-(--space-s) lg:col-span-3">
          <Link href="/" className="self-start rounded-control">
            <span className="block max-w-[10ch] font-display text-[clamp(2rem,2.6vw,2.5rem)] leading-[1] font-semibold">{s.orgName}</span>
          </Link>
          <p className="max-w-[26ch] text-on-night-muted">{s.tagline}</p>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-2 gap-(--space-l) sm:grid-cols-4 lg:col-span-9">
          {groups.map((group) => (
            <div key={group.heading} className="flex flex-col gap-(--space-2xs)">
              <h2 className={colHeading}>{group.heading}</h2>
              <ul>
                {group.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href} className={colLink}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="grid gap-(--space-l) sm:grid-cols-2 lg:col-span-9 lg:col-start-4 lg:grid-cols-4">
          <div className="flex flex-col gap-(--space-2xs) sm:col-span-1 lg:col-span-2">
            <h2 className={colHeading}>Head office (Ghana)</h2>
            <address className="text-on-night-muted not-italic">
              {s.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <a className={colLink} href={`mailto:${s.email}`}>
              {s.email}
            </a>
            {s.phoneHref ? (
              <a className={`${colLink} -mt-2`} href={s.phoneHref}>
                {s.phone}
              </a>
            ) : null}
          </div>
          <div className="flex flex-col gap-(--space-2xs) lg:col-span-2">
            <h2 className={colHeading}>Supported by</h2>
            {sponsorConfirmed ? (
              <p className="font-semibold">
                {s.sponsor.url ? (
                  <a className={colLink} href={s.sponsor.url} rel="noopener">
                    {s.sponsor.name}
                  </a>
                ) : (
                  s.sponsor.name
                )}
              </p>
            ) : (
              <p className="flex items-start gap-2 text-on-night-muted">
                <NodeMark variant="hollow" className="mt-[0.45em]" />
                <span>Sponsoring institution to be confirmed</span>
              </p>
            )}
          </div>
        </div>
      </Container>

      <Container>
        <div className="flex flex-col gap-(--space-s) border-t border-on-night-muted/25 py-(--space-m) text-step--1 text-on-night-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 {s.orgName}. A not-for-profit youth organisation.</p>
          <Link className="underline underline-offset-4 hover:text-paper" href={SAMPLE_CONTENT_HREF}>
            About the sample content on this site
          </Link>
          {s.social.length ? (
            <ul className="flex gap-2" aria-label="Social media">
              {s.social.map((link) => (
                <li key={link.url}>
                  <a
                    className="grid min-h-10 min-w-10 place-items-center rounded-control bg-paper/10 px-2 text-[0.75rem] font-semibold text-paper hover:bg-teal hover:text-night"
                    href={link.url}
                    rel="noopener"
                  >
                    {SOCIAL_LABELS[link.platform] ?? link.platform}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </footer>
  );
}
