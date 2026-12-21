"use client";

import { useEffect, useRef, useState } from "react";
import { cx } from "@/components/ui/cx";
import { Spinner } from "../ui";

const DESKTOP_WIDTH = 1280;
const PHONE_WIDTH = 390;

export function previewUrl(path: string, nonce = 0) {
  return `/preview/enable?path=${encodeURIComponent(path)}&v=${nonce}`;
}

/**
 * The public page, rendered with the current draft (Next draft mode), beside
 * the form. It reloads after each autosave and keeps its scroll position.
 * "Desktop" renders a 1280px-wide page scaled to fit; "Phone" a 390px page.
 */
export function PreviewPane({
  path,
  nonce,
  className,
  framed = true,
}: {
  path: string;
  nonce: number;
  className?: string;
  /** False inside the phone dialog, which has its own frame and "Preview" title. */
  framed?: boolean;
}) {
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [bump, setBump] = useState(0);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const src = previewUrl(path, nonce * 1000 + bump);
  const loading = loadedSrc !== src;
  const frameRef = useRef<HTMLIFrameElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setBox({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The page reloads after each save (src changes). Remember how far the
  // editor had scrolled the preview and put it back once the new page loads.
  const onLoad = () => {
    setLoadedSrc(src);
    try {
      const win = frameRef.current?.contentWindow;
      if (!win) return;
      win.scrollTo(0, scrollRef.current);
      win.addEventListener("scroll", () => {
        scrollRef.current = win.scrollY;
      });
    } catch {
      // Not same-origin (e.g. redirected elsewhere): nothing to restore.
    }
  };

  const width = device === "desktop" ? DESKTOP_WIDTH : PHONE_WIDTH;
  const scale = box.width ? Math.min(1, box.width / width) : 1;
  const frameHeight = scale ? box.height / scale : box.height;

  return (
    <section
      aria-label="Preview"
      className={cx("flex min-h-0 flex-col overflow-hidden bg-surface", framed && "rounded-[16px] border border-line", className)}
    >
      <div className={cx("flex flex-wrap items-center justify-between gap-2 py-2", framed ? "border-b border-line pr-2 pl-5" : "pb-2")}>
        <p className="flex items-center gap-2 text-step--1 font-semibold">
          {framed ? "Preview of your draft" : <span className="text-muted">Your draft</span>}
          {loading ? (
            <span className="flex items-center gap-1 font-normal text-muted">
              <Spinner className="size-3" />
              Updating…
            </span>
          ) : null}
        </p>
        <div className="flex items-center gap-1">
          <div role="group" aria-label="Preview width" className="inline-flex rounded-control border border-line bg-paper p-0.5">
            {(["desktop", "phone"] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
                className="h-7 rounded-[6px] px-2.5 text-[0.8125rem] font-semibold text-muted transition-colors duration-(--dur-feedback) hover:text-night aria-pressed:bg-surface aria-pressed:text-night aria-pressed:shadow-[0_1px_2px_rgb(22_17_56/0.12)]"
              >
                {d === "desktop" ? "Desktop" : "Phone"}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Reload"
            title="Reload"
            onClick={() => setBump((b) => b + 1)}
            className="inline-flex size-8 items-center justify-center rounded-[6px] text-muted hover:bg-(--cms-hover) hover:text-night"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
              <path d="M13 8a5 5 0 11-1.5-3.6M13 2.5v2.5h-2.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <a
            href={previewUrl(path, nonce)}
            target="_blank"
            rel="noreferrer"
            aria-label="Open in new tab"
            title="Open in new tab"
            className="inline-flex size-8 items-center justify-center rounded-[6px] text-muted hover:bg-(--cms-hover) hover:text-night"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
              <path d="M9.5 2.5h4v4M13.5 2.5L8 8M6.5 3.5h-3v9h9v-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
      </div>
      <div ref={wrapRef} className={cx("relative min-h-0 flex-1 overflow-hidden bg-mist", !framed && "rounded-control border border-line")}>
        {box.width ? (
          <iframe
            ref={frameRef}
            title="Preview of the public page with your draft changes"
            src={src}
            onLoad={onLoad}
            style={{
              width,
              height: frameHeight,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              left: device === "phone" ? Math.max(0, (box.width - width * scale) / 2) : 0,
            }}
            className="absolute top-0 border-0 bg-paper"
          />
        ) : null}
      </div>
    </section>
  );
}
