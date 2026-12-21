"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { ZodType } from "zod";
import { cx } from "@/components/ui/cx";
import { Dialog } from "../dialog";
import { describePath, type FieldSpec, type Json } from "../form/spec";
import { Btn } from "../ui";
import { PreviewPane } from "./preview-pane";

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

function useWide() {
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 80rem)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 80rem)");
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

/**
 * Editor page frame: a sticky action bar, the form, and (on wide screens) the
 * live preview beside it. On smaller screens the preview opens full-screen.
 */
export function EditorLayout({
  bar,
  banner,
  children,
  previewPath,
  previewNonce,
}: {
  bar: (previewToggle: ReactNode) => ReactNode;
  banner?: ReactNode;
  children: ReactNode;
  previewPath: string | null;
  previewNonce: number;
}) {
  const wide = useWide();
  const [showSide, setShowSide] = useState(true);
  const [overlay, setOverlay] = useState(false);
  const sideVisible = Boolean(previewPath) && wide && showSide;

  const toggle = previewPath ? (
    <Btn
      onClick={() => (wide ? setShowSide((s) => !s) : setOverlay(true))}
      aria-pressed={wide ? showSide : undefined}
    >
      {wide && showSide ? "Hide preview" : "Preview"}
    </Btn>
  ) : null;

  return (
    <div className="-mx-4 sm:-mx-6 lg:-mx-8 lg:-mt-7 -mt-5">
      <div className="sticky top-[3.6rem] z-20 border-b border-line bg-paper px-4 py-3 sm:px-6 lg:top-0 lg:px-8">
        {bar(toggle)}
      </div>
      <div className={cx("px-4 pt-5 sm:px-6 lg:px-8", sideVisible ? "grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6" : "")}>
        <div className={cx("min-w-0", sideVisible ? "" : "max-w-4xl")}>
          {banner}
          {children}
        </div>
        {sideVisible && previewPath ? (
          <div className="sticky top-[5.5rem] h-[calc(100dvh-7rem)]">
            <PreviewPane path={previewPath} nonce={previewNonce} className="h-full" />
          </div>
        ) : null}
      </div>
      {previewPath && !wide ? (
        <Dialog open={overlay} onClose={() => setOverlay(false)} title="Preview" size="xl">
          <PreviewPane path={previewPath} nonce={previewNonce} className="h-[70dvh]" />
        </Dialog>
      ) : null}
    </div>
  );
}
