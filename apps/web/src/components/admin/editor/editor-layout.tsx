"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ZodType } from "zod";
import { cx } from "@/components/ui/cx";
import { Dialog } from "../dialog";
import { describePath, type FieldSpec, type Json } from "../form/spec";
import { Btn, SectionTabs } from "../ui";
import { PreviewPane } from "./preview-pane";
import { HAIRLINE } from "./sections";

export const SITE_HOST = process.env.NEXT_PUBLIC_SITE_HOST ?? "createhubghana.org";

export type Issue = { path: string; label: string; message: string };

/** What the publish schema still wants, with field labels people recognise. */
export function usePublishIssues(schema: ZodType, draft: Json, specs: FieldSpec[]): Issue[] {
  return useMemo(() => {
    const result = schema.safeParse(draft);
    if (result.success) return [];
    const seen = new Set<string>();
    const issues: Issue[] = [];
    for (const issue of result.error.issues) {
      const path = issue.path.map(String).join(".");
      if (seen.has(path)) continue;
      seen.add(path);
      issues.push({ path, label: describePath(specs, path, draft), message: issue.message });
    }
    return issues;
  }, [schema, draft, specs]);
}

const WIDE = "(min-width: 80rem)";
const PREVIEW_KEY = "cms.editor.preview";

function useWide() {
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

/** Whether the side preview is open. Remembered per browser, closed the first time. */
function useSidePreview(): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(() => {
    try {
      return typeof window !== "undefined" && window.localStorage.getItem(PREVIEW_KEY) === "open";
    } catch {
      return false;
    }
  });
  const set = (next: boolean) => {
    setOpen(next);
    try {
      window.localStorage.setItem(PREVIEW_KEY, next ? "open" : "closed");
    } catch {
      // Private mode: just don't remember.
    }
  };
  return [open, set];
}

/**
 * The editor sits edge to edge inside the CMS frame, so its bar can stick to
 * the top across the whole column. Reads the frame's padding (and the phone
 * header's height) instead of hard-coding them.
 */
function useBleed() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const main = el?.closest("main");
    if (!el || !main) return;
    const measure = () => {
      const style = getComputedStyle(main);
      el.style.setProperty("--bleed-l", style.paddingLeft);
      el.style.setProperty("--bleed-r", style.paddingRight);
      el.style.setProperty("--bleed-t", style.paddingTop);
      let top = 0;
      for (let sib = main.previousElementSibling; sib; sib = sib.previousElementSibling) {
        const s = getComputedStyle(sib);
        if (s.position === "sticky" && s.display !== "none") top = Math.max(top, (sib as HTMLElement).offsetHeight);
      }
      el.style.setProperty("--bar-top", `${top}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(main);
    return () => observer.disconnect();
  }, []);
  return ref;
}

/**
 * Editor page frame: a slim sticky bar, the form, a narrow side panel for
 * publishing and page settings, and (on wide screens, when asked for) the
 * live preview beside the form. On smaller screens the preview opens in a
 * dialog. With the preview open, the side panel moves under the form.
 */
export function EditorLayout({
  bar,
  banner,
  children,
  aside,
  previewPath,
  previewNonce,
}: {
  bar: (previewToggle: ReactNode) => ReactNode;
  banner?: ReactNode;
  children: ReactNode;
  aside?: ReactNode;
  previewPath: string | null;
  previewNonce: number;
}) {
  const wide = useWide();
  const [showSide, setShowSide] = useSidePreview();
  const [overlay, setOverlay] = useState(false);
  const bleed = useBleed();
  const sideVisible = Boolean(previewPath) && wide && showSide;

  const toggle = previewPath ? (
    <PreviewToggle wide={wide} open={showSide} onClick={() => (wide ? setShowSide(!showSide) : setOverlay(true))} />
  ) : null;

  const grid = gridClass(sideVisible, Boolean(aside));

  return (
    <div
      ref={bleed}
      className="mt-[calc(var(--bleed-t,1.25rem)*-1)] mr-[calc(var(--bleed-r,1rem)*-1)] ml-[calc(var(--bleed-l,1rem)*-1)]"
    >
      <div
        className={cx(
          "sticky top-[var(--bar-top,0px)] z-20 border-b bg-paper/95 py-3 pr-[var(--bleed-r,1rem)] pl-[var(--bleed-l,1rem)] backdrop-blur-sm lg:py-5",
          HAIRLINE,
        )}
      >
        {bar(toggle)}
      </div>
      <SectionTabs className="mt-2 mr-[var(--bleed-r,1rem)] ml-[var(--bleed-l,1rem)]" />
      <div className={cx("pt-6 pr-[var(--bleed-r,1rem)] pl-[var(--bleed-l,1rem)] lg:pt-8", grid)}>
        <div className={cx("flex min-w-0 flex-col gap-6", !sideVisible && !aside && "max-w-[56rem]")}>
          {banner}
          {children}
          {aside && sideVisible ? <div className="flex flex-col gap-6">{aside}</div> : null}
        </div>
        {aside && !sideVisible ? (
          <aside aria-label="Publishing and page settings" className="mt-6 flex min-w-0 flex-col gap-6 lg:sticky lg:top-[calc(var(--bar-top,0px)+6.75rem)] lg:mt-0 lg:-mx-2 lg:max-h-[calc(100dvh-var(--bar-top,0px)-8rem)] lg:overflow-y-auto lg:px-2 lg:pb-2">
            {aside}
          </aside>
        ) : null}
        {sideVisible && previewPath ? (
          <div className="sticky top-[calc(var(--bar-top,0px)+6.75rem)] h-[calc(100dvh-var(--bar-top,0px)-8.5rem)]">
            <PreviewPane path={previewPath} nonce={previewNonce} className="h-full" />
          </div>
        ) : null}
      </div>
      {previewPath && !wide ? (
        <Dialog open={overlay} onClose={() => setOverlay(false)} title="Preview" size="xl">
          <PreviewPane path={previewPath} nonce={previewNonce} className="h-[70dvh]" framed={false} />
        </Dialog>
      ) : null}
    </div>
  );
}

function gridClass(sideVisible: boolean, hasAside: boolean) {
  if (sideVisible) return "grid grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] items-start gap-6";
  if (hasAside) return "lg:grid lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_21rem] xl:gap-8";
  return "";
}

/** "Preview" opens the side preview on wide screens (a dialog elsewhere); "Hide preview" closes it. Icon-only on phones. */
function PreviewToggle({ wide, open, onClick }: { wide: boolean; open: boolean; onClick: () => void }) {
  return (
    <Btn onClick={onClick} aria-pressed={wide ? open : undefined} className="max-sm:w-11 max-sm:px-0">
      <EyeIcon />
      <span className="max-sm:sr-only">{wide && open ? "Hide preview" : "Preview"}</span>
    </Btn>
  );
}

function EyeIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0">
      <path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8s-2.4 4.5-6.5 4.5S1.5 8 1.5 8z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="8" cy="8" r="2" fill="currentColor" />
    </svg>
  );
}
