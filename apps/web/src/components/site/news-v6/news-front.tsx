"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandMark } from "@/components/site/brand-mark";

export type NewsCard = {
  slug: string;
  title: string;
  summary: string;
  category: string;
  categoryLabel: string;
  author: string;
  date: string;
  iso: string;
  img: { src: string; alt: string };
  sample: boolean;
};

export type ResourceLink = { href: string; title: string; kind: string };

const ORG = "CREATE Hub Ghana";

const TABS = [
  { key: "all", label: "All news" },
  { key: "news", label: "News" },
  { key: "event_highlight", label: "Event highlights" },
  { key: "announcement", label: "Announcements" },
];

/** The author's initials, or the CREATE Hub mark colours when the organisation wrote it. */
function Byline({ c }: { c: NewsCard }) {
  const initials = c.author
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <div className="nf-meta">
      <span className="nf-by">
        {c.author === ORG ? (
          <span className="nf-av nf-av-org" aria-hidden="true">
            <BrandMark className="h-5" />
          </span>
        ) : (
          <span className="nf-av" aria-hidden="true">
            {initials}
          </span>
        )}
        {c.author}
      </span>
      <span className="nf-cat">{c.categoryLabel}</span>
      <time dateTime={c.iso} className="nf-date">
        {c.date}
      </time>
    </div>
  );
}

function Sample({ c }: { c: NewsCard }) {
  return c.sample ? <span className="nf-sample">Sample content</span> : null;
}

/**
 * News front (after a modern news-site layout): filter tabs, a lead story with a large photo,
 * the next three as thumbnail rows, then a short "explore" list of resources. Filtering is
 * in the browser; every story is a real link, so it all works without JavaScript too.
 */
export function NewsFront({ posts, resources }: { posts: NewsCard[]; resources: ResourceLink[] }) {
  const [tab, setTab] = useState("all");
  const counts = Object.fromEntries(TABS.map((t) => [t.key, t.key === "all" ? posts.length : posts.filter((p) => p.category === t.key).length]));
  const shown = tab === "all" ? posts : posts.filter((p) => p.category === tab);
  const [lead, ...rest] = shown;
  const side = rest.slice(0, 3);
  const more = rest.slice(3);

  return (
    <>
      <nav className="nf-tabs" aria-label="Filter news">
        <ul>
          {TABS.filter((t) => t.key === "all" || counts[t.key]).map((t) => (
            <li key={t.key}>
              <button type="button" aria-pressed={tab === t.key} onClick={() => setTab(t.key)}>
                {t.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {lead ? (
        <div className="nf-grid">
          <article className="nf-lead">
            <Link href={`/news/${lead.slug}`} className="nf-lead-img" tabIndex={-1} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={lead.img.src} alt="" />
            </Link>
            <Byline c={lead} />
            <h2 className="nf-lead-h">
              <Link href={`/news/${lead.slug}`}>{lead.title}</Link>
            </h2>
            <p className="nf-lead-p">{lead.summary}</p>
            <div className="nf-lead-foot">
              <Link href={`/news/${lead.slug}`} className="nf-more">
                Read more<span className="sr-only">: {lead.title}</span>
              </Link>
              <Sample c={lead} />
            </div>
          </article>

          <div className="nf-side">
            {side.length ? (
              <ul className="nf-list">
                {side.map((c) => (
                  <li key={c.slug} className="nf-item">
                    <div className="nf-item-top">
                      <Link href={`/news/${c.slug}`} className="nf-thumb" tabIndex={-1} aria-hidden="true">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={c.img.src} alt="" />
                      </Link>
                      <div>
                        <h3 className="nf-item-h">
                          <Link href={`/news/${c.slug}`}>{c.title}</Link>
                        </h3>
                        <Sample c={c} />
                      </div>
                    </div>
                    <Byline c={c} />
                  </li>
                ))}
              </ul>
            ) : null}

            {resources.length ? (
              <section className="nf-explore" aria-labelledby="nf-explore-h">
                <h2 id="nf-explore-h" className="nf-explore-h">
                  Learn and download
                </h2>
                <ul>
                  {resources.map((r) => (
                    <li key={r.href}>
                      <Link href={r.href}>
                        <span className="nf-res-icon" aria-hidden="true">
                          <svg viewBox="0 0 16 16">
                            <path d="M4 1.75h5.5L12.5 4.75v9.5h-8.5zM9.25 1.75v3.25h3.25" />
                          </svg>
                        </span>
                        <span className="nf-res-text">
                          <span className="nf-res-title">{r.title}</span>
                          <span className="nf-res-kind">{r.kind}</span>
                        </span>
                        <svg className="nf-res-arrow" viewBox="0 0 16 16" aria-hidden="true">
                          <path d="M5 11 11 5M6 5h5v5" />
                        </svg>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        </div>
      ) : (
        <p className="nf-empty">No posts in this category yet.</p>
      )}

      {more.length ? (
        <section className="nf-older" aria-labelledby="nf-older-h">
          <h2 id="nf-older-h" className="nf-older-h">
            Earlier posts
          </h2>
          <ul>
            {more.map((c) => (
              <li key={c.slug}>
                <Link href={`/news/${c.slug}`} className="nf-thumb" tabIndex={-1} aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.img.src} alt="" />
                </Link>
                <h3 className="nf-item-h">
                  <Link href={`/news/${c.slug}`}>{c.title}</Link>
                </h3>
                <Byline c={c} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
