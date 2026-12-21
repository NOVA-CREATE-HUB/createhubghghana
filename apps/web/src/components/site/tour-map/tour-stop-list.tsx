import { DemoBadge } from "@/components/ui/demo-badge";
import { PendingVerification } from "@/components/ui/pending-verification";
import { placeStops } from "./network";
import type { TourStop } from "./types";

function StopStatus({ stop, allDemo }: { stop: TourStop; allDemo: boolean }) {
  if (!stop.isDemo) return <PendingVerification verified={stop.verified} />;
  return allDemo ? null : <DemoBadge />;
}

/**
 * The same stops as the map, as an ordered list (visit order). This is the
 * keyboard- and screen-reader-friendly view of the tour, and it is useful to
 * everyone, so it is always visible.
 */
export function TourStopList({
  stops,
  headingId,
}: {
  stops: TourStop[];
  /** id of the heading that labels this list. */
  headingId?: string;
}) {
  const placed = placeStops(stops);
  const allDemo = placed.every((s) => s.isDemo);

  if (placed.length === 0) {
    return (
      <p className="text-muted">
        No tour stops have been published yet. Schools can ask for a visit on
        the Get involved page.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-(--space-s)">
      {allDemo ? (
        <DemoBadge label="Sample stops: not real visits" className="self-start" />
      ) : null}
      <ol aria-labelledby={headingId} className="border-t border-line">
        {placed.map((s) => (
          <li
            key={s.id}
            className="grid grid-cols-[2.25rem_1fr] items-baseline gap-x-(--space-s) gap-y-1 border-b border-line py-(--space-s) sm:grid-cols-[2.25rem_1fr_auto]"
          >
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center self-center rounded-node border-[3px] border-night bg-sika font-display text-step--1 font-bold tabular-nums"
            >
              {s.order + 1}
            </span>
            <div className="min-w-0">
              <p className="font-display text-step-1 leading-tight font-bold">
                <span className="sr-only">Stop {s.order + 1}: </span>
                {s.town}
                {s.region ? (
                  <span className="font-body text-step-0 font-normal text-muted">
                    , {s.region}
                  </span>
                ) : null}
              </p>
              <p className="text-step--1 text-muted">
                {s.title}.{" "}
                {s.studentsReached == null
                  ? "Students reached not recorded yet."
                  : `${s.studentsReached.toLocaleString("en-GB")} students reached.`}
              </p>
            </div>
            <div className="col-start-2 sm:col-start-3 sm:justify-self-end">
              <StopStatus stop={s} allDemo={allDemo} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
