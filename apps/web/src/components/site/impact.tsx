import { Fragment } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { NodeMark } from "@/components/ui/node-mark";
import { cx } from "@/components/ui/cx";
import type { Item } from "@/lib/public-api";
import { formatDate, formatNumber } from "./format";

type Stat = Item<"impact_stat">;

function separator(i: number, count: number) {
  if (i === 0) return null;
  return i === count - 1 ? " and " : ", ";
}

/** A figure inside running text: dotted underline = pending, solid teal = verified. */
export function Figure({ stat, onNight = false }: { stat: Stat; onNight?: boolean }) {
  const verified = stat.data.verified;
  return (
    <span className="whitespace-nowrap">
      <span
        className={cx(
          "font-extrabold tabular-nums underline decoration-[0.06em] underline-offset-[0.14em]",
          onNight && "text-sika",
          verified ? "decoration-teal" : "decoration-dotted",
        )}
      >
        {formatNumber(stat.data.value)}
        {stat.data.suffix}
      </span>
      <span className="sr-only">{verified ? " (verified)" : " (pending verification)"}</span>
    </span>
  );
}

function lower(label: string) {
  return label.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());
}

/**
 * Impact figures set inside one sentence, on a deep-indigo band, so each
 * number keeps its meaning and its status. Built from the stat list, so
 * editors can add or remove figures without breaking the grammar.
 */
export function ImpactSentence({ heading, intro, stats }: { heading: string; intro?: string; stats: Stat[] }) {
  if (stats.length === 0) return null;
  const pending = stats.filter((s) => !s.data.verified);
  const sources = [...new Set(stats.map((s) => s.data.source).filter(Boolean))];
  return (
    <section aria-labelledby="impact-title" className="on-night bg-night py-(--space-section) text-paper">
      <Container className="grid gap-(--space-l) lg:grid-cols-12 lg:gap-(--space-gutter)">
        <div className="flex flex-col gap-(--space-s) lg:col-span-3">
          <h2 id="impact-title" className="font-display text-step-2 font-bold">
            {heading}
          </h2>
          {intro ? <p className="text-on-night-muted">{intro}</p> : null}
        </div>
        <div className="flex flex-col gap-(--space-l) lg:col-span-9">
          <p className="max-w-[24ch] font-display text-step-4 leading-[1.12] font-medium tracking-[-0.015em] text-balance">
            So far:{" "}
            {stats.map((s, i) => (
              <Fragment key={s.id}>
                {separator(i, stats.length)}
                <Figure stat={s} onNight /> {lower(s.data.title)}
              </Fragment>
            ))}
            .
          </p>
          <div className="flex max-w-(--measure) flex-col gap-2 border-l-2 border-sika pl-(--space-s)">
            {pending.length ? (
              <p className="flex items-center gap-2 font-semibold">
                <NodeMark variant="hollow" className="text-sika" />
                <span>
                  {pending.length === stats.length ? "All figures" : `${pending.length} of ${stats.length} figures`} pending
                  verification{" "}
                  <span className="font-normal text-on-night-muted">
                    (shown with a <span className="underline decoration-dotted decoration-2 underline-offset-4">dotted underline</span>)
                  </span>
                </span>
              </p>
            ) : (
              <p className="flex items-center gap-2 font-semibold">
                <NodeMark className="text-teal" /> Every figure here has been verified
              </p>
            )}
            {sources.length ? <p className="text-step--1 text-on-night-muted">Source: {sources.join("; ")}.</p> : null}
            <p className="text-step--1">
              <Link href="/impact#figures" className="link font-semibold">
                How we check our figures
              </Link>
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}

/**
 * The same data as a scannable table: figure, what it counts, source, status. Styled by the v6 impact page
 * (impact-v6.css, under .v6.iv); on phones each row stacks.
 */
export function StatTable({ stats, caption, programmes }: { stats: Stat[]; caption: string; programmes?: Map<string, string> }) {
  return (
    <table className="iv-table">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Figure</th>
          <th scope="col">What it counts</th>
          <th scope="col">Source</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        {stats.map((s) => (
          <tr key={s.id}>
            <td className="iv-num">
              {formatNumber(s.data.value)}
              {s.data.suffix}
            </td>
            <td className="iv-what">
              <b>{s.data.title}</b>
              {s.data.programmeId && programmes?.get(s.data.programmeId) ? <span>{programmes.get(s.data.programmeId)}</span> : null}
              {s.data.description ? <span>{s.data.description}</span> : null}
            </td>
            <td className="iv-src">
              {s.data.sourceUrl ? (
                <a href={s.data.sourceUrl} rel="noopener">
                  {s.data.source || "Source"}
                </a>
              ) : (
                s.data.source
              )}
            </td>
            <td>
              <StatStatus verified={s.data.verified} verifiedAt={s.data.verifiedAt || null} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function StatStatus({ verified, verifiedAt }: { verified: boolean; verifiedAt: string | null }) {
  if (!verified) return <span className="iv-status pending">Pending verification</span>;
  return <span className="iv-status ok">Verified{verifiedAt ? ` ${formatDate(verifiedAt)}` : ""}</span>;
}
