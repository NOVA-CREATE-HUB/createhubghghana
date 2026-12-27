import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicMedia, RichText as RichTextValue } from "@create/contract";
import { DemoBadge } from "@/components/ui/demo-badge";
import { RichText } from "@/components/ui/rich-text";
import "@/components/site/home-v6/home-v6.css";
import "./impact-v6.css";

/*
  Partners, impact and stories pages in the v6 (home page) design: light paper, text left-aligned from the
  container edge, kicker directly above the heading, photos across the full container width under the
  title and description. Rules live under .v6.iv in impact-v6.css.
*/

export const PHOTO = "/v6/photos";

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
export function IvPage({ children }: { children: ReactNode }) {
  return <div className="v6 iv">{children}</div>;
}

/** A page's opening: kicker, h1, lede, then extras such as jump links or a photo row. */
export function IvHead({ kicker, title, lead, children }: { kicker?: string; title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="iv-head">
      <div className="wrap">
        {kicker ? <p className="kicker">{kicker}</p> : null}
        <h1>{title}</h1>
        {lead ? <p className="lede">{lead}</p> : null}
        {children}
      </div>
    </header>
  );
}

/** Three design photos across the full container width (home page .photo-row). */
export function IvPhotos({ photos }: { photos: [file: string, alt: string][] }) {
  return (
    <div className="photo-row page-photos">
      {photos.map(([f, alt]) => (
        <figure key={f}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${PHOTO}/${f}-sm.webp`} alt={alt} loading="lazy" />
        </figure>
      ))}
    </div>
  );
}

/** A labelled fact in a detail page's side column. */
export function IvFact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="iv-fact">
      <h2>{label}</h2>
      <div>{children}</div>
    </div>
  );
}

function IvHero({ photo }: { photo: PublicMedia }) {
  return (
    <figure>
      <div className="iv-hero">
        {/* CMS media is already resized and re-encoded by the API. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt={photo.alt} width={photo.width ?? undefined} height={photo.height ?? undefined} loading="lazy" />
      </div>
      {photo.caption || photo.credit ? (
        <figcaption className="iv-caption">
          {photo.caption}
          {photo.credit ? <span> Credit: {photo.credit}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}

/** Story and report detail pages: back link, badges, title, lede, a full-width image, then body and facts. */
export function IvArticle({
  back,
  kicker,
  title,
  lead,
  meta,
  badges,
  isDemo,
  image,
  fallbackPhotos,
  body,
  aside,
}: {
  back: { href: string; label: string };
  kicker: string;
  title: string;
  lead?: string;
  meta?: ReactNode;
  badges?: ReactNode;
  isDemo: boolean;
  image?: PublicMedia | null;
  fallbackPhotos: [file: string, alt: string][];
  body?: RichTextValue;
  aside?: ReactNode;
}) {
  const photo = image && image.kind === "image" ? image : null;
  return (
    <IvPage>
      <article>
        <header className="iv-head">
          <div className="wrap">
            <Link className="iv-back" href={back.href}>
              <Arrow />
              {back.label}
            </Link>
            {isDemo || badges ? (
              <div className="iv-badges">
                {isDemo ? <DemoBadge /> : null}
                {badges}
              </div>
            ) : null}
            <p className="kicker">{kicker}</p>
            <h1>{title}</h1>
            {meta ? <div className="iv-meta">{meta}</div> : null}
            {lead ? <p className="lede">{lead}</p> : null}
            {photo ? <IvHero photo={photo} /> : <IvPhotos photos={fallbackPhotos} />}
          </div>
        </header>
        <div className={`wrap iv-article${body?.length ? "" : " solo"}`}>
          {body?.length ? (
            <div className="iv-body">
              <RichText value={body} />
            </div>
          ) : null}
          {aside ? <aside className="iv-aside">{aside}</aside> : null}
        </div>
      </article>
    </IvPage>
  );
}
