import Link from "next/link";
import type { ReactNode } from "react";
import { DemoBadge } from "@/components/ui/demo-badge";
import "@/components/site/home-v6/home-v6.css";
import "./about-v6.css";

/*
  Inner-page pieces in the v6 (home page) design: left-aligned from the container edge, kicker directly
  above the heading, photos across the full container width directly under the title and description.
  Every rule lives under .v6 .av6, so nothing leaks into other pages.
*/

export function Arrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The arrow-block button from the home page. */
export function ArrowButton({ href, children, gold }: { href: string; children: ReactNode; gold?: boolean }) {
  return (
    <Link className={`btn${gold ? " btn-gold" : ""}`} href={href}>
      <span className="bi" aria-hidden="true">
        <Arrow />
      </span>
      <span className="bl">{children}</span>
    </Link>
  );
}

/** Wraps a page so the v6 classes apply. */
export function V6Page({ children }: { children: ReactNode }) {
  return <div className="v6 av6">{children}</div>;
}

/** A page's opening: kicker, h1, lede, then optional extras such as a photo row. */
export function V6PageHead({
  kicker,
  title,
  lead,
  isDemo = false,
  children,
}: {
  kicker?: string;
  title: ReactNode;
  lead?: ReactNode;
  isDemo?: boolean;
  children?: ReactNode;
}) {
  return (
    <header className="av6-head">
      <div className="wrap">
        {isDemo ? <DemoBadge className="av6-badge" /> : null}
        {kicker ? <p className="kicker">{kicker}</p> : null}
        <h1>{title}</h1>
        {lead ? <p className="lede">{lead}</p> : null}
        {children}
      </div>
    </header>
  );
}

/** Three photos across the full container width (home page .photo-row). */
export function V6PhotoRow({ photos }: { photos: { src: string; alt: string }[] }) {
  return (
    <div className="photo-row page-photos">
      {photos.map((ph) => (
        <figure key={ph.src}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ph.src} alt={ph.alt} loading="lazy" />
        </figure>
      ))}
    </div>
  );
}
