"use client";

import { useEffect, useRef, useState } from "react";
import { cx } from "@/components/ui/cx";
import { Btn } from "../ui";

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
export function PreviewPane({ path, nonce, className }: { path: string; nonce: number; className?: string }) {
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
    <section aria-label="Preview" className={cx("flex min-h-0 flex-col border border-line bg-surface", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <p className="flex items-center gap-2 text-step--1 font-semibold">
          Preview of your draft
          {loading ? <span className="font-normal text-muted">Updating…</span> : null}
        </p>
        <div className="flex flex-wrap items-center gap-1">
          <div role="group" aria-label="Preview width" className="flex gap-1">
            <Btn size="sm" variant={device === "desktop" ? "primary" : "secondary"} aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}>
              Desktop
            </Btn>
            <Btn size="sm" variant={device === "phone" ? "primary" : "secondary"} aria-pressed={device === "phone"} onClick={() => setDevice("phone")}>
              Phone
            </Btn>
          </div>
          <Btn size="sm" variant="quiet" onClick={() => setBump((b) => b + 1)}>
            Reload
          </Btn>
          <a href={previewUrl(path, nonce)} target="_blank" rel="noreferrer" className="px-1 text-step--1 font-semibold text-teal-ink underline underline-offset-2">
            Open in new tab
          </a>
        </div>
      </div>
      <div ref={wrapRef} className="relative min-h-0 flex-1 overflow-hidden bg-mist">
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
