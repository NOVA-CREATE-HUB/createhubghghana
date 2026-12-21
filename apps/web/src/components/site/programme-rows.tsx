import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";
import { DemoBadge } from "@/components/ui/demo-badge";
import { NodeMark } from "@/components/ui/node-mark";
import { cx } from "@/components/ui/cx";
import type { Item } from "@/lib/public-api";
import { AUDIENCE_LABELS, audienceLabel, isPlanned, shortNameOf } from "./view";

/** The short name morphs into the programme page's title on navigation. */
export function ProgrammeName({ slug, children }: { slug: string; children: ReactNode }) {
  return (
    <ViewTransition name={`programme-${slug}`} share="morph" default="none">
      <span className="inline-block">{children}</span>
    </ViewTransition>
  );
}

export function ProgrammeStatus({ planned, className }: { planned: boolean; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 font-semibold", className)}>
      <NodeMark variant={planned ? "hollow" : "filled"} className={planned ? "text-night" : "text-teal-ink"} />
      {planned ? "Planned" : "Running now"}
    </span>
  );
}

/**
 * Programmes as a typographic index, led by each programme's short name.
 * Not a card grid: the short names are the strongest material we have.
 * `data-aud` / `data-status` let the Programmes page filter rows with CSS.
 */
export function ProgrammeRows({
  items,
  detail,
}: {
  items: Item<"programme">[];
  /** Programmes page: each row can expand to objectives, eligibility and how to take part. */
  detail?: (p: Item<"programme">) => ReactNode;
}) {
  return (
    <ul className="border-b border-line">
      {items.map((p) => {
        const planned = isPlanned(p);
        return (
          <li
            key={p.id}
            data-aud={p.data.audiences.join(" ")}
            data-status={planned ? "planned" : "active"}
            className={cx(
              "group/row relative grid gap-x-(--space-gutter) gap-y-(--space-xs) py-(--space-m) md:grid-cols-12 md:py-(--space-l)",
              planned ? "border-t-2 border-dashed border-night" : "border-t-2 border-night",
            )}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 h-1.5 w-full origin-left scale-x-0 bg-sika transition-transform duration-(--dur-base) ease-(--ease-out) group-hover/row:scale-x-100"
            />
            <div className="flex flex-col gap-1 md:col-span-5 lg:col-span-4">
              <h3 className="font-display text-step-3 leading-none font-extrabold tracking-[-0.02em]">
                <Link
                  href={`/programmes/${p.slug}`}
                  className={cx("decoration-[3px] underline-offset-[0.12em] hover:underline", detail ? "" : "after:absolute after:inset-0")}
                >
                  <ProgrammeName slug={p.slug}>{shortNameOf(p.data)}</ProgrammeName>
                  {p.data.shortName ? <span className="sr-only">: {p.data.title}</span> : null}
                </Link>
              </h3>
              {p.data.shortName ? (
                <p aria-hidden="true" className="text-step--1 text-muted">
                  {p.data.title}
                </p>
              ) : null}
            </div>
            <p className="max-w-(--measure) md:col-span-7 lg:col-span-5">{p.data.summary}</p>
            <dl className="flex flex-wrap items-center gap-x-(--space-m) gap-y-2 text-step--1 md:col-span-7 md:col-start-6 lg:col-span-3 lg:col-start-auto lg:flex-col lg:items-end lg:text-right">
              <div>
                <dt className="sr-only">For</dt>
                <dd className="font-semibold">{audienceLabel(p.data) || p.data.audiences.map((a) => AUDIENCE_LABELS[a]).join(", ")}</dd>
              </div>
              <div>
                <dt className="sr-only">Status</dt>
                <dd className="text-muted">
                  <ProgrammeStatus planned={planned} />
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
            {detail ? <div className="md:col-span-12">{detail(p)}</div> : null}
          </li>
        );
      })}
    </ul>
  );
}
