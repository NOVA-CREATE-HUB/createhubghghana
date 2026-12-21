import { Fragment } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { NodeMark } from "@/components/ui/node-mark";
import type { HomeContent, ImpactStat } from "./home-content";

function Figure({ stat }: { stat: ImpactStat }) {
  // Pending figures carry a dotted underline (unconfirmed); verified ones a
  // solid teal-ink underline. The legend under the sentence explains it.
  return (
    <span className="whitespace-nowrap">
      <span
        className={
          "font-extrabold tabular-nums underline decoration-[0.06em] underline-offset-[0.14em] " +
          (stat.verified ? "decoration-teal-ink" : "decoration-dotted")
        }
      >
        {stat.value.toLocaleString("en-GB")}
        {stat.suffix}
      </span>
      <span className="sr-only">
        {stat.verified ? " (verified)" : " (pending verification)"}
      </span>
    </span>
  );
}

/**
 * Impact figures set inside one sentence, so each number keeps its meaning
 * and its status. Built from the stat list, so editors can add or remove
 * figures without breaking the grammar.
 */
export function ImpactSentence({ data }: { data: HomeContent["impact"] }) {
  const stats = data.stats;
  const allPending = stats.every((s) => !s.verified);
  return (
    <section aria-labelledby="impact-title" className="bg-mist py-(--space-section)">
      <Container className="grid gap-(--space-l) lg:grid-cols-12 lg:gap-(--space-gutter)">
        <h2
          id="impact-title"
          className="font-display text-step-2 font-bold lg:col-span-3"
        >
          {data.heading}
        </h2>
        <div className="flex flex-col gap-(--space-l) lg:col-span-9">
          <p className="max-w-[24ch] font-display text-step-4 leading-[1.12] font-medium tracking-[-0.015em] text-balance">
            {stats.map((s, i) => (
              <Fragment key={s.id}>
                {i > 0 ? (i === stats.length - 1 ? " and " : ", ") : null}
                <Figure stat={s} /> {s.title}
              </Fragment>
            ))}
            .
          </p>
          <div className="flex max-w-(--measure) flex-col gap-2 border-l-2 border-night pl-(--space-s)">
            {allPending ? (
              <p className="flex items-center gap-2 font-semibold">
                <NodeMark variant="hollow" />
                <span>
                  Figures pending verification{" "}
                  <span className="font-normal text-muted">
                    (shown with a{" "}
                    <span className="underline decoration-dotted decoration-2 underline-offset-4">
                      dotted underline
                    </span>
                    )
                  </span>
                </span>
              </p>
            ) : null}
            <p className="text-muted">{data.sourceNote}</p>
            <p className="text-step--1 text-muted">
              Source: {stats[0]?.source}.{" "}
              <Link href="/impact" className="link font-semibold">
                How we check our figures
              </Link>
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
