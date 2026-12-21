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
import { buildEdges, placeStops, type Edge, type PlacedStop } from "./network";
import type { TourStop } from "./types";
import styles from "./tour-map.module.css";

const STEP_MS = 300;
/** Gap between one pulse leaving a stop and the next pulse leaving the next stop. */
const PULSE_STEP_S = 0.9;
const { width: W, height: H } = GHANA_VIEWBOX;

type Props = {
  stops: TourStop[];
  /** Accessible description of the map as a whole. */
  label?: string;
  /** Show town labels beside nodes. Defaults to on for 8 stops or fewer. */
  showLabels?: boolean;
  /** Turn off the travelling pulses (small inset maps). */
  quiet?: boolean;
  className?: string;
};

type CssVars = CSSProperties & Record<`--${string}`, string>;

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

function statusText(s: TourStop): string | null {
  if (s.isDemo) return "Sample stop, not a real visit";
  if (!s.verified) return "Pending verification";
  return null;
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

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;

function labelPosition(side: Side, s: PlacedStop): CSSProperties {
  if (side === "below") return { top: `calc(${pct(s.y, H)} + 14px)`, left: pct(s.x, W) };
  if (side === "left") return { top: pct(s.y, H), right: `calc(${pct(W - s.x, W)} + 16px)` };
  return { top: pct(s.y, H), left: `calc(${pct(s.x, W)} + 16px)` };
}

function touches(e: Edge, id: string | null) {
  return id !== null && (e.from.id === id || e.to.id === id);
}

/**
 * The CHSSET tour on an accurate map of Ghana: the site's signature.
 *
 * Motion, all CSS-driven and skipped for reduced motion:
 *  1. once, when the map enters view, the tour draws itself stop by stop;
 *  2. after that, a small gold signal travels each route in tour order and
 *     rests, so the network reads as live; it pauses off-screen;
 *  3. pointing at (or focusing) a stop lights the lines that join it.
 * Without JS the map renders complete and still.
 */
export function TourMap({
  stops,
  label = "Map of Ghana showing CHSSET tour stops",
  showLabels,
  quiet = false,
  className,
}: Props) {
  const uid = useId().replace(/:/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(null);

  const placed = useMemo(() => placeStops(stops), [stops]);
  const edges = useMemo(() => buildEdges(placed), [placed]);
  const routes = edges.filter((e) => e.kind === "route");
  const labels = showLabels ?? placed.length <= 8;
  const routeCount = routes.length;
  const pulseCycle = `${Math.max(routeCount, 1) * PULSE_STEP_S + 3.2}s`;

  // Play the draw once, when at least 35% of the map is visible. The state
  // lives on the DOM (data-state / data-visible) because only CSS reads it.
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
    let drawn = false;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        el.dataset.visible = visible ? "true" : "false";
        if (!visible || drawn) return;
        drawn = true;
        set("drawing");
        timer = window.setTimeout(() => set("drawn"), (routeCount + 1) * STEP_MS + 700);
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

  return (
    <div
      ref={ref}
      data-state="idle"
      data-active={active ? "true" : undefined}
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
        <path d={GHANA_PATH} fill="var(--color-night)" />

        <g fill="none" strokeLinecap="round">
          {edges.map((e) => (
            <line
              key={`${e.from.id}-${e.to.id}`}
              x1={e.from.x}
              y1={e.from.y}
              x2={e.to.x}
              y2={e.to.y}
              pathLength={1}
              data-lit={touches(e, active) ? "true" : undefined}
              className={cx(e.kind === "route" ? styles.route : styles.link, styles.edge)}
              stroke="var(--color-paper)"
              strokeWidth={e.kind === "route" ? 3.5 : 2}
              style={
                {
                  "--delay":
                    e.kind === "route"
                      ? `${e.from.order * STEP_MS + 60}ms`
                      : `${routeCount * STEP_MS + 200}ms`,
                  "--rest-opacity": e.kind === "route" ? "0.95" : "0.55",
                } as CssVars
              }
            />
          ))}
        </g>

        {quiet ? null : (
          <g fill="none" strokeLinecap="round">
            {routes.map((e) => (
              <line
                key={`pulse-${e.from.id}-${e.to.id}`}
                x1={e.from.x}
                y1={e.from.y}
                x2={e.to.x}
                y2={e.to.y}
                pathLength={1}
                className={styles.pulse}
                stroke="var(--color-sika)"
                strokeWidth={6}
                style={
                  {
                    "--pulse-delay": `${e.from.order * PULSE_STEP_S}s`,
                    "--pulse-cycle": pulseCycle,
                  } as CssVars
                }
              />
            ))}
          </g>
        )}
      </svg>

      {placed.map((s) => {
        const side = labelSide(s, placed);
        const tooltipId = `${uid}-tip-${s.id}`;
        const isActive = active === s.id;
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
              style={{ left: pct(s.x, W), top: pct(s.y, H), "--delay": delayFor(s) } as CssVars}
              aria-describedby={isActive ? tooltipId : undefined}
              aria-expanded={isActive}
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
                  styles.dot,
                  "block size-4.5 rounded-node border-[3px] border-night bg-sika ring-2 ring-paper transition-transform duration-(--dur-quick) ease-(--ease-out)",
                  "group-hover:scale-135 group-focus-visible:scale-135",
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
                  isActive && "bg-sika",
                )}
                style={{ ...labelPosition(side, s), "--delay": delayFor(s) } as CssVars}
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
          {statusText(activeStop) ? (
            <p className="mt-1.5 font-semibold">{statusText(activeStop)}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
