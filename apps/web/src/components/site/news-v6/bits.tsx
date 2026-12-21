import Link from "next/link";
import type { ReactNode } from "react";
import "./news-v6.css";

/** The arrow used on v6 buttons and rows. */
export function NvArrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function NvDownArrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 2v10M3.5 8 8 12.5 12.5 8M3 14.5h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Arrow-block button (the home page's button), as a link. */
export function NvButton({ href, children, download, external }: { href: string; children: ReactNode; download?: boolean; external?: boolean }) {
  const inner = (
    <>
      <span className="bi" aria-hidden="true">
        {download ? <NvDownArrow /> : <NvArrow />}
      </span>
      <span className="bl">{children}</span>
    </>
  );
  if (download || external)
    return (
      <a className={download ? "btn nv-down" : "btn"} href={href} download={download || undefined} rel={external ? "noopener" : undefined}>
        {inner}
      </a>
    );
  return (
    <Link className="btn" href={href}>
      {inner}
    </Link>
  );
}

/** Page top for the events, news and resources pages: kicker, h1, lede, extras. */
export function NvIntro({ kicker, title, lead, children }: { kicker: string; title: string; lead?: string; children?: ReactNode }) {
  return (
    <header className="nv-intro">
      <div className="nv-intro-in mx-auto w-full max-w-(--page-max) px-(--space-page)">
        <p className="nv-kicker">{kicker}</p>
        <h1 className="nv-h1">{title}</h1>
        {lead ? <p className="nv-lede">{lead}</p> : null}
        {children}
      </div>
    </header>
  );
}

/** Jump links under an intro, with an optional count. */
export function NvJumps({ label, links }: { label: string; links: { href: string; text: string; count?: number }[] }) {
  return (
    <nav aria-label={label}>
      <ul className="nv-jumps">
        {links.map((l) => (
          <li key={l.href}>
            <a className="nv-chip" href={l.href}>
              {l.text}
              {l.count == null ? null : <span className="nv-count">{l.count}</span>}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const PHOTOS = [
  "chsset-auditorium-sm",
  "classroom-laptop-sm",
  "stemeep-circuit-sm",
  "strip-students-sm",
  "raupam-students-sm",
  "impact-girls-sm",
  "labs-drone-sm",
  "invest-laptop-sm",
];

/** Every decorative photo, for callers that must avoid repeats on one page. */
export const FALLBACK_PHOTOS = PHOTOS.map((name) => `/v6/photos/${name}.webp`);

/** A stable decorative photo for an item that has no CMS image. */
export function fallbackPhoto(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `/v6/photos/${PHOTOS[h % PHOTOS.length]}.webp`;
}
