import Link from "next/link";
import { Container } from "@/components/ui/container";
import { DemoBadge } from "@/components/ui/demo-badge";
import { NodeMark } from "@/components/ui/node-mark";
import { SectionHeading } from "@/components/ui/section-heading";
import { cx } from "@/components/ui/cx";
import type { HomeContent } from "./home-content";

/**
 * Programmes as a typographic index, led by each programme's short name.
 * Not a card grid: the short names are the strongest material we have.
 */
export function ProgrammeIndex({ data }: { data: HomeContent["programmes"] }) {
  return (
    <section aria-labelledby="programmes-title" className="py-(--space-section)">
      <Container className="flex flex-col gap-(--space-xl)">
        <SectionHeading
          id="programmes-title"
          title={data.heading}
          intro={data.intro}
          action={
            <Link href="/programmes" className="link font-semibold">
              See all programmes
            </Link>
          }
        />
        <ul className="border-b border-line">
          {data.items.map((p) => {
            const planned = p.programmeStatus === "planned";
            return (
              <li
                key={p.slug}
                className={cx(
                  "relative grid gap-x-(--space-gutter) gap-y-(--space-xs) py-(--space-m) md:grid-cols-12 md:py-(--space-l)",
                  planned
                    ? "border-t-2 border-dashed border-night"
                    : "border-t-2 border-night",
                )}
              >
                <div className="flex flex-col gap-1 md:col-span-5 lg:col-span-4">
                  <h3 className="font-display text-step-3 leading-none font-extrabold tracking-[-0.02em]">
                    <Link
                      href={`/programmes/${p.slug}`}
                      className="decoration-[3px] underline-offset-[0.12em] after:absolute after:inset-0 hover:underline"
                    >
                      {p.shortName}
                      <span className="sr-only">: {p.title}</span>
                    </Link>
                  </h3>
                  <p aria-hidden="true" className="text-step--1 text-muted">
                    {p.title}
                  </p>
                </div>
                <p className="max-w-(--measure) md:col-span-7 lg:col-span-5">
                  {p.summary}
                </p>
                <dl className="flex flex-wrap items-center gap-x-(--space-m) gap-y-2 text-step--1 md:col-span-7 md:col-start-6 lg:col-span-3 lg:col-start-auto lg:flex-col lg:items-end lg:text-right">
                  <div className="flex gap-1.5">
                    <dt className="sr-only">For</dt>
                    <dd className="font-semibold">{p.audienceLabel}</dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <dt className="sr-only">Status</dt>
                    <dd className="flex items-center gap-1.5 text-muted">
                      <NodeMark
                        variant={planned ? "hollow" : "filled"}
                        className={planned ? "text-night" : "text-teal-ink"}
                      />
                      {planned ? "Planned" : "Running now"}
                    </dd>
                  </div>
                  {p.isDemo ? (
                    <div className="relative z-10">
                      <dt className="sr-only">Content status</dt>
                      <dd>
                        <DemoBadge />
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
