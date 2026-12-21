import type { ReactNode } from "react";
import type { PublicMedia, RichText as RichTextValue } from "@create/contract";
import { Container } from "@/components/ui/container";
import { DemoBadge } from "@/components/ui/demo-badge";
import { cx } from "@/components/ui/cx";
import { RichText } from "@/components/ui/rich-text";
import { BackLink } from "./detail-bits";
import "./news-v6/news-v6.css";

function ArticleHead({
  back,
  title,
  lead,
  meta,
  badges,
  isDemo,
  image,
}: {
  back: { href: string; label: string };
  title: string;
  lead?: string;
  meta?: ReactNode;
  badges?: ReactNode;
  isDemo: boolean;
  image?: PublicMedia | null;
}) {
  const photo = image && image.kind === "image" ? image : null;
  return (
    <header className="nv-article-head">
      <Container className={cx("nv-article-grid", photo && "has-img")}>
        <div className="flex min-w-0 flex-col items-start">
          <BackLink href={back.href}>{back.label}</BackLink>
          {isDemo || badges ? (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {isDemo ? <DemoBadge /> : null}
              {badges}
            </div>
          ) : null}
          {meta ? <div className={cx("nv-kicker", isDemo || badges ? "mt-6" : "mt-8")}>{meta}</div> : null}
          <h1 className={cx("nv-h1 max-w-[24ch]", !meta && "mt-8")}>{title}</h1>
          {lead ? <p className="nv-lede">{lead}</p> : null}
        </div>
        {photo ? (
          <figure className="nv-article-img">
            {/* CMS media is already resized and re-encoded by the API. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt={photo.alt} width={photo.width ?? undefined} height={photo.height ?? undefined} decoding="async" />
          </figure>
        ) : null}
      </Container>
    </header>
  );
}

/**
 * A long-form item (story, post, resource, report) as an editorial page:
 * headline and lead first, then the body in a readable column with a narrow
 * side column for facts and actions.
 */
export function Article({
  back,
  title,
  lead,
  meta,
  badges,
  isDemo,
  image,
  body,
  aside,
  children,
}: {
  back: { href: string; label: string };
  title: string;
  lead?: string;
  meta?: ReactNode;
  badges?: ReactNode;
  isDemo: boolean;
  image?: PublicMedia | null;
  /** Usually the item slug; kept for callers. */
  seed: string;
  body?: RichTextValue;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  const hasMain = Boolean(body?.length) || children != null;
  return (
    <article className="nv-article nv-scope">
      <ArticleHead back={back} title={title} lead={lead} meta={meta} badges={badges} isDemo={isDemo} image={image} />
      <Container className={cx("nv-article-body", !aside && "no-aside", !hasMain && "no-body")}>
        {hasMain ? (
          <div className="flex min-w-0 flex-col gap-(--space-l)">
            {body?.length ? <RichText value={body} className="text-[1.125rem] leading-[1.65] text-[#3D3A57]" /> : null}
            {children}
          </div>
        ) : null}
        {aside ? <aside className="nv-aside">{aside}</aside> : null}
      </Container>
    </article>
  );
}
