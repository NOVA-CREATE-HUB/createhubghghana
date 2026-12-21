import Link from "next/link";
import { Container } from "@/components/ui/container";
import { DemoBadge } from "@/components/ui/demo-badge";
import { NodeMark } from "@/components/ui/node-mark";
import type { HomeContent } from "./home-content";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function NewsAndPartners({
  news,
  partners,
}: {
  news: HomeContent["news"];
  partners: HomeContent["partners"];
}) {
  const [lead, ...rest] = news.items;
  const allDemo = news.items.every((p) => p.isDemo);
  return (
    <section className="py-(--space-section)">
      <Container className="grid gap-(--space-2xl) lg:grid-cols-12 lg:gap-(--space-gutter)">
        <div aria-labelledby="news-title" role="region" className="flex flex-col gap-(--space-l) lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-(--space-s)">
            <h2 id="news-title" className="font-display text-step-3 font-bold tracking-[-0.015em]">
              {news.heading}
            </h2>
            {allDemo ? <DemoBadge label="Sample posts" /> : null}
          </div>
          {lead ? (
            <article className="relative flex flex-col gap-(--space-xs) border-t-2 border-night pt-(--space-m)">
              <p className="text-step--1 text-muted">
                <time dateTime={lead.publishedAt}>{formatDate(lead.publishedAt)}</time>
              </p>
              <h3 className="max-w-[24ch] font-display text-step-3 leading-[1.08] font-bold">
                <Link
                  href={`/news/${lead.slug}`}
                  className="decoration-[3px] underline-offset-[0.12em] after:absolute after:inset-0 hover:underline"
                >
                  {lead.title}
                </Link>
              </h3>
              <p className="max-w-(--measure-lead) text-step-1 text-muted">{lead.summary}</p>
              {lead.isDemo && !allDemo ? <DemoBadge className="self-start" /> : null}
            </article>
          ) : (
            <p className="text-muted">No news yet. New posts will appear here.</p>
          )}
          {rest.length ? (
            <ul className="border-t border-line">
              {rest.map((p) => (
                <li
                  key={p.slug}
                  className="relative grid gap-1 border-b border-line py-(--space-s) sm:grid-cols-[8rem_1fr] sm:gap-(--space-m)"
                >
                  <p className="text-step--1 text-muted sm:pt-1">
                    <time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time>
                  </p>
                  <div>
                    <h3 className="font-display text-step-1 leading-snug font-bold">
                      <Link
                        href={`/news/${p.slug}`}
                        className="decoration-2 underline-offset-[0.15em] after:absolute after:inset-0 hover:underline"
                      >
                        {p.title}
                      </Link>
                    </h3>
                    <p className="text-muted">{p.summary}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          <Link href="/news" className="link self-start font-semibold">
            See all news and resources
          </Link>
        </div>

        <div
          aria-labelledby="partners-title"
          role="region"
          className="flex flex-col gap-(--space-l) lg:col-span-4 lg:col-start-9"
        >
          <h2 id="partners-title" className="font-display text-step-3 font-bold tracking-[-0.015em]">
            {partners.heading}
          </h2>
          <p className="text-muted">{partners.intro}</p>
          <div className="flex flex-col gap-1 border-t-2 border-night pt-(--space-s)">
            <p className="font-semibold">Our sponsor</p>
            {partners.sponsor ? (
              <p className="font-display text-step-2 font-bold">{partners.sponsor.title}</p>
            ) : (
              <p className="flex items-center gap-2 text-muted">
                <NodeMark variant="hollow" />
                Sponsoring institution to be confirmed
              </p>
            )}
          </div>
          <ul className="columns-2 gap-x-(--space-m) border-t border-line pt-(--space-s) xs:columns-2 sm:columns-3 lg:columns-2">
            {partners.items.map((p) => (
              <li
                key={p.id}
                className="break-inside-avoid py-1 font-display text-step-1 leading-snug font-semibold"
              >
                {p.title}
              </li>
            ))}
          </ul>
          {partners.items.some((p) => !p.approved) ? (
            <p className="flex items-start gap-2 text-step--1 text-muted">
              <NodeMark variant="hollow" className="mt-[0.4em]" />
              <span>Listed on our current website. Approval to be confirmed with each organisation.</span>
            </p>
          ) : null}
          <Link href="/partners" className="link self-start font-semibold">
            Partner with us
          </Link>
        </div>
      </Container>
    </section>
  );
}
