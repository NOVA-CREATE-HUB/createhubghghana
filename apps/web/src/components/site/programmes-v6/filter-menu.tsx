"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** "Filters" button that opens a panel of options; closes on choice, Escape or a click outside. */
export function FilterMenu({ children, summary }: { children: ReactNode; summary: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const close = () => {
      if (el.open) el.open = false;
    };
    const onDoc = (e: MouseEvent) => {
      if (!el.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.open) {
        close();
        el.querySelector("summary")?.focus();
      }
    };
    const onChange = () => close();
    document.addEventListener("click", onDoc);
    document.addEventListener("keydown", onKey);
    el.addEventListener("change", onChange);
    return () => {
      document.removeEventListener("click", onDoc);
      document.removeEventListener("keydown", onKey);
      el.removeEventListener("change", onChange);
    };
  }, []);
  return (
    <details ref={ref} className="pc-filters">
      {summary}
      {children}
    </details>
  );
}
