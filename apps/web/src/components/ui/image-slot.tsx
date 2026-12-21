import type { PublicMedia } from "@create/contract";
import { cx } from "./cx";

/** Small deterministic PRNG so a slug always draws the same network. */
function seeded(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function network(seed: string, w: number, h: number) {
  const rand = seeded(seed);
  const count = 5 + Math.floor(rand() * 4);
  const nodes = Array.from({ length: count }, () => ({
    x: Math.round(w * (0.1 + rand() * 0.8)),
    y: Math.round(h * (0.14 + rand() * 0.72)),
  }));
  const edges: [number, number][] = [];
  for (let i = 1; i < nodes.length; i++) {
    let best = 0;
    let bestD = Infinity;
    for (let j = 0; j < i; j++) {
      const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    }
    edges.push([best, i]);
  }
  return { nodes, edges, gold: Math.floor(rand() * count) };
}

/**
 * A CMS image in a framed slot. When there is no image, the slot draws a
 * network generated from the item's slug, so every item gets a distinct,
 * on-brand placeholder instead of stock photography (docs/DESIGN.md §7).
 */
export function ImageSlot({
  media,
  seed,
  label,
  ratio = "4 / 3",
  tone = "mist",
  className,
}: {
  media?: PublicMedia | null;
  /** Usually the item's slug. */
  seed: string;
  /** Short name shown in the placeholder. */
  label?: string;
  ratio?: string;
  tone?: "mist" | "night";
  className?: string;
}) {
  if (media && media.kind === "image") {
    return (
      <figure className={cx("flex flex-col gap-2", className)}>
        {/* CMS media is already resized and re-encoded by the API. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={media.url}
          alt={media.alt}
          width={media.width ?? undefined}
          height={media.height ?? undefined}
          loading="lazy"
          decoding="async"
          className="w-full rounded-frame object-cover"
          style={{ aspectRatio: ratio }}
        />
        {media.caption || media.credit ? (
          <figcaption className="text-step--1 text-muted">
            {media.caption}
            {media.credit ? <span> Credit: {media.credit}</span> : null}
          </figcaption>
        ) : null}
      </figure>
    );
  }
  const W = 400;
  const H = 300;
  const { nodes, edges, gold } = network(seed, W, H);
  const night = tone === "night";
  return (
    <div
      aria-hidden="true"
      className={cx(
        "relative overflow-hidden rounded-frame",
        night ? "bg-night text-paper" : "bg-mist text-night",
        className,
      )}
      style={{ aspectRatio: ratio }}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <g stroke="currentColor" strokeOpacity={night ? 0.5 : 0.35} strokeWidth="2" strokeLinecap="round">
          {edges.map(([a, b]) => (
            <line key={`${a}-${b}`} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} />
          ))}
        </g>
        {nodes.map((n, i) => (
          <circle
            key={`${n.x}-${n.y}`}
            cx={n.x}
            cy={n.y}
            r={i === gold ? 9 : 6}
            fill={i === gold ? "var(--color-sika)" : "currentColor"}
            stroke={i === gold ? "var(--color-night)" : "none"}
            strokeWidth={3}
          />
        ))}
      </svg>
      {label ? (
        <span className="absolute bottom-(--space-s) left-(--space-m) font-display text-step-3 leading-none font-extrabold">
          {label}
        </span>
      ) : null}
    </div>
  );
}
