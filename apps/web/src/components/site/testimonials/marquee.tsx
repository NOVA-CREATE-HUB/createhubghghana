"use client";

import { useState, type ReactNode } from "react";

export type TestimonialCard = {
  id: string;
  quote: string;
  who: string;
  programme: string | null;
  photo: string | null;
  sample: boolean;
};

function Card({ c, pad = false }: { c: TestimonialCard; pad?: boolean }) {
  return (
    <li className={pad ? "tm-card tm-pad" : "tm-card"} aria-hidden={pad || undefined} inert={pad || undefined}>
      {c.sample ? <span className="tm-sample">Sample content</span> : null}
      <blockquote className="tm-quote">
        <p>{c.quote}</p>
      </blockquote>
      <div className="tm-foot">
        <span className="tm-avatar" aria-hidden="true">
          {c.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.photo} alt="" />
          ) : (
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="9" r="4" />
              <path d="M4 21c1.2-4.2 4.3-6.3 8-6.3s6.8 2.1 8 6.3" />
            </svg>
          )}
        </span>
        <p className="tm-who">{c.who}</p>
        {c.programme ? <span className="tm-prog">{c.programme}</span> : null}
      </div>
    </li>
  );
}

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
