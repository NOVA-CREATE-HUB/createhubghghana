"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { cx } from "@/components/ui/cx";
import { GHANA_PATH, GHANA_VIEWBOX } from "./ghana-geo";
import { buildEdges, placeStops, type PlacedStop } from "./network";
import type { TourStop } from "./types";
import styles from "./tour-map.module.css";

const STEP_MS = 300;
const { width: W, height: H } = GHANA_VIEWBOX;

type Props = {
  stops: TourStop[];
  /** Accessible description of the map as a whole. */
  label?: string;
  /** Show town labels beside nodes. Defaults to on for 8 stops or fewer. */
  showLabels?: boolean;
  className?: string;
};

function studentsText(s: TourStop) {
  return s.studentsReached == null
    ? "Students reached: not recorded yet"
    : `Students reached: ${s.studentsReached.toLocaleString("en-GB")}`;
}

function visitText(s: TourStop) {
  if (!s.visitDate) return "Visit date: not recorded yet";
  return `Visited ${new Date(s.visitDate).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })}`;
}

type Side = "right" | "left" | "below";

/**
 * Puts a town label on the side with room: right by default, left near the
 * east edge, and below the node when a neighbour would sit under the label.
 */
function labelSide(s: PlacedStop, all: PlacedStop[]): Side {
  const blocked = (side: "right" | "left") =>
    all.some((q) => {
      if (q.id === s.id || Math.abs(q.y - s.y) > 45) return false;
      const dx = side === "right" ? q.x - s.x : s.x - q.x;
      return dx > 0 && dx < 170;
    });
  const preferred: "right" | "left" = s.x / W > 0.62 ? "left" : "right";
  const other = preferred === "right" ? "left" : "right";
  if (!blocked(preferred)) return preferred;
  if (other === "left" && s.x / W > 0.3 && !blocked(other)) return other;
  if (other === "right" && !blocked(other)) return other;
  return "below";
}

/**
 * The CHSSET tour on an accurate map of Ghana. Stops are focusable; the
 * same stops are listed in TourStopList for anyone who prefers a list.
 */
export function TourMap({
  stops,
  label = "Map of Ghana showing CHSSET tour stops",
  showLabels,
  className,
}: Props) {
  const uid = useId().replace(/:/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(null);

  const placed = useMemo(() => placeStops(stops), [stops]);
  const edges = useMemo(() => buildEdges(placed), [placed]);
  const labels = showLabels ?? placed.length <= 8;
  const routeCount = Math.max(placed.length - 1, 0);

  // Play the draw once, when at least 35% of the map is visible. The draw
  // state lives on the DOM (data-state) because only CSS reads it; React
  // renders "idle" once and never changes that attribute afterwards.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = (s: "armed" | "drawing" | "drawn") => {
      el.dataset.state = s;
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches || !("IntersectionObserver" in window)) {
      set("drawn");
      return;
    }
    set("armed");
    let timer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        set("drawing");
        timer = window.setTimeout(
          () => set("drawn"),
          (routeCount + 1) * STEP_MS + 700,
        );
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [routeCount]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  const delayFor = (stop: PlacedStop) => `${stop.order * STEP_MS}ms`;
  const activeStop = placed.find((s) => s.id === active) ?? null;
  const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;

  return (
    <div
      ref={ref}
      data-state="idle"
      className={cx(styles.map, "relative", className)}
      style={{ aspectRatio: `${W} / ${H}` }}
      role="group"
      aria-label={label}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="absolute inset-0 size-full overflow-visible"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          {/* The logo's own north-to-south fade: the only gradient on the site. */}
          <linearGradient id={`${uid}-fade`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.28" stopColor="var(--color-night)" />
            <stop offset="0.86" stopColor="var(--color-teal)" />
          </linearGradient>
        </defs>

        <path d={GHANA_PATH} fill={`url(#${uid}-fade)`} />

        <g fill="none" strokeLinecap="round">
          {edges.map((e) => (
            <line
              key={`${e.from.id}-${e.to.id}`}
              x1={e.from.x}
              y1={e.from.y}
              x2={e.to.x}
              y2={e.to.y}
              pathLength={1}
              className={e.kind === "route" ? styles.route : styles.link}
              stroke="var(--color-paper)"
              strokeOpacity={e.kind === "route" ? 0.95 : 0.55}
              strokeWidth={e.kind === "route" ? 3.5 : 2}
              style={
                {
                  "--delay":
                    e.kind === "route"
                      ? `${e.from.order * STEP_MS + 60}ms`
                      : `${routeCount * STEP_MS + 200}ms`,
                } as unknown as CSSProperties
              }
            />
          ))}
        </g>
      </svg>

      {placed.map((s) => {
        const side = labelSide(s, placed);
        const tooltipId = `${uid}-tip-${s.id}`;
        return (
          <div key={s.id}>
            <button
              type="button"
              className={cx(
                styles.node,
                "group absolute grid size-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-node",
                // Two-tone ring: paper next to the node, night outside, so focus shows
                // on both the indigo north and the teal south (night on teal 6.63:1).
                "focus-visible:outline-none focus-visible:[box-shadow:0_0_0_3px_var(--color-paper),0_0_0_6px_var(--color-night)]",
              )}
              style={
                {
                  left: pct(s.x, W),
                  top: pct(s.y, H),
                  "--delay": delayFor(s),
                } as unknown as CSSProperties
              }
              aria-describedby={active === s.id ? tooltipId : undefined}
              onMouseEnter={() => setActive(s.id)}
              onMouseLeave={() => setActive((a) => (a === s.id ? null : a))}
              onFocus={() => setActive(s.id)}
              onBlur={() => setActive((a) => (a === s.id ? null : a))}
              onClick={() => setActive(s.id)}
            >
              <span className="sr-only">
                {s.title}, {s.town}
              </span>
              <span
                aria-hidden="true"
                className={cx(
                  "block size-4.5 rounded-node border-[3px] border-night bg-sika ring-2 ring-paper transition-transform duration-(--dur-feedback)",
                  "group-hover:scale-125 group-focus-visible:scale-125",
                )}
              />
            </button>
            {labels ? (
              <span
                aria-hidden="true"
                className={cx(
                  styles.label,
                  "pointer-events-none absolute rounded-mark bg-paper px-1.5 py-px text-step--1 leading-snug font-semibold whitespace-nowrap text-night",
                  side === "below" ? "-translate-x-1/2" : "-translate-y-1/2",
                )}
                style={
                  {
                    ...(side === "below"
                      ? { top: `calc(${pct(s.y, H)} + 14px)`, left: pct(s.x, W) }
                      : side === "left"
                        ? {
                            top: pct(s.y, H),
                            right: `calc(${pct(W - s.x, W)} + 16px)`,
                          }
                        : {
                            top: pct(s.y, H),
                            left: `calc(${pct(s.x, W)} + 16px)`,
                          }),
                    "--delay": delayFor(s),
                  } as unknown as CSSProperties
                }
              >
                {s.town}
              </span>
            ) : null}
          </div>
        );
      })}

      {activeStop ? (
        <div
          id={`${uid}-tip-${activeStop.id}`}
          role="tooltip"
          className={cx(
            "pointer-events-none absolute z-10 w-max max-w-64 rounded-panel border border-night bg-surface p-3 text-step--1 leading-snug text-night shadow-float",
            activeStop.y / H > 0.55 ? "-translate-y-[calc(100%+28px)]" : "translate-y-7",
            activeStop.x / W > 0.5 ? "-translate-x-[85%]" : "-translate-x-[15%]",
          )}
          style={{ left: pct(activeStop.x, W), top: pct(activeStop.y, H) }}
        >
          <p className="font-bold">{activeStop.title}</p>
          <p>
            {activeStop.town}
            {activeStop.region ? `, ${activeStop.region}` : ""}
          </p>
          <p className="mt-1 text-muted">{studentsText(activeStop)}</p>
          <p className="text-muted">{visitText(activeStop)}</p>
          {activeStop.isDemo ? (
            <p className="mt-1.5 font-semibold">Sample stop, not a real visit</p>
          ) : !activeStop.verified ? (
            <p className="mt-1.5 font-semibold">Pending verification</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
