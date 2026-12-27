"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * A <details> disclosure, so the menu opens without JavaScript. With JS it
 * also closes on navigation, on Escape, and when focus or a click leaves it.
 */
export function MobileMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [pathname]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.open) {
        el.open = false;
        el.querySelector("summary")?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (el.open && !el.contains(e.target as Node)) el.open = false;
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  return (
    <details ref={ref} className="group lg:hidden">
      <summary
        className="flex min-h-11 cursor-pointer list-none items-center gap-2 whitespace-nowrap rounded-control border-2 border-night px-3 font-semibold [&::-webkit-details-marker]:hidden"
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5">
          <g className="group-open:hidden" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="3" y1="7" x2="17" y2="7" />
            <line x1="3" y1="13" x2="17" y2="13" />
          </g>
          <g className="hidden group-open:block" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="5" y1="5" x2="15" y2="15" />
            <line x1="15" y1="5" x2="5" y2="15" />
          </g>
        </svg>
        <span className="group-open:hidden">Menu</span>
        <span className="hidden group-open:inline">Close</span>
      </summary>
      <div className="absolute inset-x-0 top-full z-40 border-y border-night bg-surface shadow-float">
        <nav aria-label="Main" className="mx-auto max-w-(--page-max) px-(--space-page) py-(--space-xs)">
          {children}
        </nav>
      </div>
    </details>
  );
}
