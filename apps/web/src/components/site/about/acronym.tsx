"use client";

import { useEffect, useRef } from "react";

/**
 * What CREATE stands for, as six calm cards. As each card reaches the middle of the screen its letter
 * takes its colour. A plain IntersectionObserver sets a data attribute; CSS (about-v6.css) does the rest.
 * Without JS, or with reduced motion, `data-armed` is never set and every letter shows in colour.
 */
export function AcronymChapters({
  chapters,
}: {
  chapters: { letter: string; word: string; rest: string; body: string; id: string }[];
}) {
  const ref = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.dataset.armed = "true";
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.on = "true";
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -30% 0px" },
    );
    root.querySelectorAll("[data-chapter]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <ol ref={ref} className="acro">
      {chapters.map((c, i) => (
        <li key={c.id} data-chapter={c.id} aria-labelledby={`chapter-${c.id}`}>
          <span aria-hidden="true" className="acro-letter">
            {c.letter}
          </span>
          <p className="acro-step">
            {i + 1} of {chapters.length}
          </p>
          <h3 id={`chapter-${c.id}`}>
            {c.word}
            {c.rest ? <small>{c.rest}</small> : null}
          </h3>
          <p>{c.body}</p>
        </li>
      ))}
    </ol>
  );
}
