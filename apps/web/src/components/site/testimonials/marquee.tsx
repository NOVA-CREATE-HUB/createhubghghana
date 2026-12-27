"use client";

import { useState, type ReactNode } from "react";
import { TestimonialItem as Card, type TestimonialCard } from "./card";

export type { TestimonialCard };

/**
 * The moving row: the list runs twice so the loop is seamless; the copy is hidden from
 * assistive tech. It pauses on hover, on keyboard focus and with the Pause button (WCAG 2.2.2),
 * and stands still as a scrollable row under reduced motion.
 */
export function Marquee({
  cards,
  head,
}: {
  cards: TestimonialCard[];
  head: ReactNode;
}) {
  const [paused, setPaused] = useState(false);
  // Keep the row wider than any screen, so short lists still loop without a gap.
  const set = cards.length < 4 ? [...cards, ...cards, ...cards] : cards;
  const seconds = Math.max(30, set.length * 9);
  return (
    <>
      <div className="tm-wrap tm-head">
        {head}
        <button
          type="button"
          className="tm-pause"
          aria-pressed={paused}
          onClick={() => setPaused((p) => !p)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            {paused ? (
              <path d="M5 3.5v9l7.5-4.5z" />
            ) : (
              <path d="M5 3.5v9M11 3.5v9" />
            )}
          </svg>
          {paused ? "Play testimonials" : "Pause testimonials"}
        </button>
      </div>
      <div className={`tm-marquee${paused ? " is-paused" : ""}`}>
        <div className="tm-track" style={{ animationDuration: `${seconds}s` }}>
          <ul className="tm-list">
            {set.map((c, i) => (
              <Card key={`${c.id}-${i}`} c={c} pad={i >= cards.length} />
            ))}
          </ul>
          <ul className="tm-list tm-copy" aria-hidden="true" inert>
            {set.map((c, i) => (
              <Card key={`copy-${c.id}-${i}`} c={c} />
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
