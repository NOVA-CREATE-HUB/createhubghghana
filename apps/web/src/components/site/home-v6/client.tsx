"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const Arrow = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Scales the fixed 760px orbit stage to its box and adds the WCAG 2.2.2 pause control. */
export function OrbitBox({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => el.style.setProperty("--s", (el.clientWidth / 760).toFixed(4));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    const el = box.current;
    // Stop the ring while the hero is off screen.
    const io = new IntersectionObserver(([en]) => el?.classList.toggle("offscreen", !en.isIntersecting));
    if (el) io.observe(el);
    return () => {
      mq.removeEventListener("change", sync);
      io.disconnect();
    };
  }, []);

  return (
    <div ref={box} className={`oh-box${paused ? " paused" : ""}`}>
      {children}
      {reduced ? null : (
        <button className="motion-toggle" type="button" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
          <span className="sr-only">{paused ? "Play hero animation" : "Pause hero animation"}</span>
          <svg className="i-pause" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="4" y="3" width="2.6" height="10" rx="1" />
            <rect x="9.4" y="3" width="2.6" height="10" rx="1" />
          </svg>
          <svg className="i-play" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.4-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5Z" />
          </svg>
        </button>
      )}
    </div>
  );
}

export type Slide = { id: string; name: string; heading: string; text: string; img: string; imgSm?: string; href: string; cta: string; sample: boolean };

/** Featured programmes: manual carousel, no autoplay. Arrow keys and swipe also work. */
export function FeaturedCarousel({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const n = slides.length;
  const x0 = useRef<number | null>(null);
  if (!n) return null;
  const go = (to: number) => setI(((to % n) + n) % n);
  return (
    <section
      className="featured"
      aria-roledescription="carousel"
      aria-labelledby="fs-h"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(i + 1);
        if (e.key === "ArrowLeft") go(i - 1);
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") x0.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (x0.current !== null && Math.abs(e.clientX - x0.current) > 50) go(i + (e.clientX < x0.current ? 1 : -1));
        x0.current = null;
      }}
    >
      <h2 id="fs-h" className="sr-only">
        Featured programmes
      </h2>
      <div className="fs-track">
        {slides.map((s, k) => (
          <article
            key={s.id}
            className={`fs-slide${k === i ? " is-on" : ""}`}
            aria-roledescription="slide"
            aria-label={`${k + 1} of ${n}`}
            hidden={k !== i}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="fs-img"
              src={s.img}
              srcSet={s.imgSm ? `${s.imgSm} 800w, ${s.img} 2000w` : undefined}
              sizes="100vw"
              alt=""
              loading={k === 0 ? "eager" : "lazy"}
            />
            <div className="wrap fs-copy">
              <p className="fs-name">
                {s.name}
                {s.sample ? " · Sample content" : ""}
              </p>
              <h3>{s.heading}</h3>
              <p className="fs-text">{s.text}</p>
              <Link className="btn btn-on-dark" href={s.href}>
                <span className="bi" aria-hidden="true">
                  <Arrow />
                </span>
                <span className="bl">{s.cta}</span>
              </Link>
            </div>
          </article>
        ))}
      </div>
      <div className="wrap fs-top">
        <p className="fs-label">
          Featured programme{" "}
          <span className="fs-count">
            <span>{String(i + 1).padStart(2, "0")}</span> / {String(n).padStart(2, "0")}
          </span>
        </p>
        <div className="fs-arrows">
          <button className="fs-arrow" type="button" aria-label="Previous programme" onClick={() => go(i - 1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M14 8H3M7 3.5 2.5 8 7 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button className="fs-arrow" type="button" aria-label="Next programme" onClick={() => go(i + 1)}>
            <Arrow />
          </button>
        </div>
      </div>
      <div className="wrap fs-progress" aria-hidden="true">
        <span style={{ width: `${((i + 1) / n) * 100}%` }} />
      </div>
    </section>
  );
}
