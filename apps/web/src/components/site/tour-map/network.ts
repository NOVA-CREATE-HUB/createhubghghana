import { project } from "./ghana-geo";
import type { TourStop } from "./types";

export type PlacedStop = TourStop & { x: number; y: number; order: number };
export type Edge = {
  from: PlacedStop;
  to: PlacedStop;
  /** Route edges follow the tour in visit order; links join near neighbours. */
  kind: "route" | "link";
};

/**
 * Orders stops by visit date (undated stops keep their CMS order, after
 * dated ones) and projects them into map units.
 */
export function placeStops(stops: TourStop[]): PlacedStop[] {
  return stops
    .map((s, i) => ({ s, i }))
    .sort((a, b) => {
      const da = a.s.visitDate || "9999";
      const db = b.s.visitDate || "9999";
      if (da === db) return a.i - b.i;
      return da < db ? -1 : 1;
    })
    .map(({ s }, order) => {
      // Round so server and browser maths produce identical markup.
      const { x, y } = project(s.lat, s.lng);
      return { ...s, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, order };
    });
}

/**
 * The tour route (stop to stop, in order) plus each stop's nearest
 * neighbour that is not already joined, so the drawing reads as a network
 * rather than a single line.
 */
export function buildEdges(placed: PlacedStop[]): Edge[] {
  const key = (a: PlacedStop, b: PlacedStop) =>
    [a.id, b.id].sort().join("|");
  const seen = new Set<string>();
  const edges: Edge[] = [];

  for (let i = 1; i < placed.length; i++) {
    const from = placed[i - 1];
    const to = placed[i];
    seen.add(key(from, to));
    edges.push({ from, to, kind: "route" });
  }

  for (const a of placed) {
    const nearest = placed
      .filter((b) => b.id !== a.id && !seen.has(key(a, b)))
      .sort(
        (p, q) =>
          Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y),
      )[0];
    if (nearest) {
      seen.add(key(a, nearest));
      edges.push({ from: a, to: nearest, kind: "link" });
    }
  }
  return edges;
}
