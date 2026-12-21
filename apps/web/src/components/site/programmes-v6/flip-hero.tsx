"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/* Programmes hero: one large photo viewer that flips through the programmes.
   The next photo grows out of the corner slot into the viewer while the current one
   shrinks back, then the caption swaps. Autoplay ring around the pause button (WCAG 2.2.2),
   pauses off-screen, on hover/focus, and never autoplays under reduced motion. */

export type FlipSlide = {
  slug: string;
  name: string;
  title: string;
  summary: string;
  who: string;
  src: string;
  planned: boolean;
  sample: boolean;
};

const DWELL = 6500;
const EASE = "cubic-bezier(.65,0,.35,1)";

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const RM = "(prefers-reduced-motion: reduce)";
function subscribeRM(cb: () => void) {
  const mq = window.matchMedia(RM);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function Chevron({ dir }: { dir: "prev" | "next" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={dir === "next" ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
    </svg>
  );
}

export function FlipHero({ slides, heading }: { slides: FlipSlide[]; heading: string }) {
  const [index, setIndex] = useState(0);
  const [userPaused, setPaused] = useState<boolean | null>(null);
  const reduced = useSyncExternalStore(subscribeRM, () => window.matchMedia(RM).matches, () => false);
  const paused = userPaused ?? reduced;
  const [held, setHeld] = useState(false); // hover, focus or off-screen
  const [cycle, setCycle] = useState(0); // restarts the ring
  const viewer = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLImageElement | null)[]>([]);
  const busy = useRef(false);
  const count = slides.length;

  useEffect(() => {
    const el = viewer.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHeld((h) => (e.isIntersecting ? h && el.matches(":hover, :focus-within") : true)), {
      threshold: 0.2,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const go = useCallback(
    (to: number, dir: 1 | -1) => {
      if (busy.current || to === index) return;
      const next = (to + count) % count;
      const inImg = layers.current[next];
      const outImg = layers.current[index];
      const box = viewer.current?.getBoundingClientRect();
      setCycle((c) => c + 1);
      if (!inImg || !outImg || !box || reducedMotion()) {
        setIndex(next);
        return;
      }
      busy.current = true;
      // The slot the incoming photo grows from: a small card in the lower corner.
      const w = Math.min(220, box.width * 0.34);
      const h = w * 0.68;
      const m = 20;
      const top = box.height - h - m;
      const side = box.width - w - m;
      const from = dir === 1 ? `inset(${top}px ${m}px ${m}px ${side}px round 12px)` : `inset(${top}px ${side}px ${m}px ${m}px round 12px)`;
      inImg.style.zIndex = "2";
      outImg.style.zIndex = "1";
      inImg.style.opacity = "1";
      const grow = inImg.animate(
        [
          { clipPath: from, transform: "scale(1.08)" },
          { clipPath: "inset(0px 0px 0px 0px round 0px)", transform: "scale(1)" },
        ],
        { duration: 950, easing: EASE },
      );
      outImg.animate([{ transform: "scale(1)" }, { transform: "scale(.94)" }], { duration: 950, easing: EASE });
      setIndex(next);
      grow.onfinish = () => {
        layers.current.forEach((img, i) => {
          if (!img) return;
          img.style.zIndex = i === next ? "1" : "0";
          img.style.opacity = i === next ? "1" : "0";
        });
        busy.current = false;
      };
    },
    [count, index],
  );

  const running = !paused && !held && count > 1;
  const s = slides[index];
  if (!s) return null;

  return (
    <section className="fh" aria-roledescription="carousel" aria-label="Our programmes">
      <div
        ref={viewer}
        className="fh-viewer"
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setHeld(false);
        }}>
        {slides.map((sl, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={sl.slug}
            ref={(el) => {
              layers.current[i] = el;
            }}
            src={sl.src}
            alt=""
            className="fh-img"
            loading={i === 0 ? "eager" : "lazy"}
            fetchPriority={i === 0 ? "high" : undefined}
            style={{ opacity: i === 0 ? 1 : 0, zIndex: i === 0 ? 1 : 0 }}
          />
        ))}
        <div className="fh-shade" aria-hidden="true" />
        <h1 className="fh-h1">{heading}</h1>

        <div className="fh-copy" key={s.slug} aria-live={running ? "off" : "polite"} role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${count}`}>
          <p className="fh-kicker">
            <span className="fh-status">
              <span className={s.planned ? "fh-dot fh-dot-hollow" : "fh-dot"} aria-hidden="true" />
              {s.planned ? "Planned" : "Running now"}
            </span>
            <span className="fh-sep" aria-hidden="true" />
            <span>{s.who}</span>
            {s.sample ? <span className="fh-sample">Sample content</span> : null}
          </p>
          <h2 className="fh-name">{s.name}</h2>
          {s.title !== s.name ? <p className="fh-full">{s.title}</p> : null}
          <p className="fh-summary">{s.summary}</p>
          <Link className="btn btn-gold btn-on-dark" href={`/programmes/${s.slug}`}>
            <span className="bl">View {s.name}</span>
            <span className="bi" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </Link>
        </div>

        {count > 1 ? (
          <div className="fh-controls">
            <span className="fh-count" aria-hidden="true">
              <b>{String(index + 1).padStart(2, "0")}</b> / {String(count).padStart(2, "0")}
            </span>
            <button type="button" className="fh-ctl" onClick={() => go(index - 1, -1)} aria-label="Previous programme">
              <Chevron dir="prev" />
            </button>
            <button
              type="button"
              className="fh-ctl fh-ring"
              onClick={() => setPaused(!paused)}
              aria-label={paused ? "Play programme slideshow" : "Pause programme slideshow"}
              aria-pressed={!paused}>
              <svg className="fh-ring-svg" viewBox="0 0 48 48" aria-hidden="true">
                <circle cx="24" cy="24" r="22" className="fh-ring-track" />
                <circle
                  key={`${index}-${cycle}`}
                  cx="24"
                  cy="24"
                  r="22"
                  className="fh-ring-bar"
                  style={{ animationDuration: `${DWELL}ms`, animationPlayState: running ? "running" : "paused" }}
                  onAnimationEnd={() => go(index + 1, 1)}
                />
              </svg>
              {paused ? (
                <svg className="fh-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none" />
                </svg>
              ) : (
                <svg className="fh-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 6v12M15 6v12" />
                </svg>
              )}
            </button>
            <button type="button" className="fh-ctl" onClick={() => go(index + 1, 1)} aria-label="Next programme">
              <Chevron dir="next" />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
