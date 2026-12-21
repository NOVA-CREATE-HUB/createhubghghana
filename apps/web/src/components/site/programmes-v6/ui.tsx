import Link from "next/link";
import type { ReactNode } from "react";
import type { Item } from "@/lib/public-api";
import { VISUALS } from "@/components/site/home-v6/art";
import "@/components/site/home-v6/home-v6.css";
import "./programmes-v6.css";

/* Small building blocks for the Programmes pages, in the home page's v6 language. */

export function Arrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Arrow-block button, as on the home page. */
export function Btn({ href, children, gold, onDark }: { href: string; children: ReactNode; gold?: boolean; onDark?: boolean }) {
  return (
    <Link className={`btn${gold ? " btn-gold" : ""}${onDark ? " btn-on-dark" : ""}`} href={href}>
      <span className="bi" aria-hidden="true">
        <Arrow />
      </span>
      <span className="bl">{children}</span>
    </Link>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className="text-link" href={href}>
      {children}
      <Arrow />
    </Link>
  );
}

/** Running / planned, as a small tag. */
export function StatusTag({ planned }: { planned: boolean }) {
  return (
    <span className={`tag${planned ? " tag-planned" : ""}`}>
      <span className={planned ? "pv-dot pv-dot-hollow" : "pv-dot"} aria-hidden="true" />
      {planned ? "Planned" : "Running now"}
    </span>
  );
}

/** Marks demo items, as the brief requires. */
export function SampleTag({ label = "Sample content" }: { label?: string }) {
  return <span className="tag tag-sample">{label}</span>;
}

/** Page wrapper: the v6 paper page plus this group's own scope. */
export function PageV6({ children }: { children: ReactNode }) {
  return <div className="v6 pv6">{children}</div>;
}

export function Crumbs({ trail }: { trail: { href?: string; label: string }[] }) {
  return (
    <nav className="pv-crumbs" aria-label="Breadcrumb">
      <ol>
        {trail.map((c) => (
          <li key={c.label}>{c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</li>
        ))}
      </ol>
    </nav>
  );
}

export function PhotoStrip({ photos, eager }: { photos: { src: string; alt: string }[]; eager?: boolean }) {
  return (
    <div className="photo-row page-photos">
      {photos.map((ph) => (
        <figure key={ph.src}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ph.src} alt={ph.alt} loading={eager ? "eager" : "lazy"} />
        </figure>
      ))}
    </div>
  );
}

const VISUAL: Record<string, string> = { chsset: "chsset", stemeep: "stemeep", "rau-pam": "raupam", "ghana-investment-tour": "invest", "create-labs": "labs" };

/** Decorative dot-grid art per programme (design asset). */
export function DotVisual({ p }: { p: Item<"programme"> }) {
  const v = VISUALS[VISUAL[p.slug] ?? ""];
  if (!v) return null;
  return (
    <div className="card-visual" aria-hidden="true">
      {/* Static, trusted design markup from art.ts. */}
      <svg className="dot-visual" viewBox={v.viewBox} dangerouslySetInnerHTML={{ __html: v.inner }} />
    </div>
  );
}
