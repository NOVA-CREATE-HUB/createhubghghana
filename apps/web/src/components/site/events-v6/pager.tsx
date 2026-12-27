"use client";

import { Children, useState, type ReactNode } from "react";

/** Shows a long list a few cards at a time, with Prev / 1 of N / Next underneath. */
export function Pager({ children, size = 5, label }: { children: ReactNode; size?: number; label: string }) {
  const items = Children.toArray(children);
  const pages = Math.max(1, Math.ceil(items.length / size));
  const [page, setPage] = useState(0);
  const go = (to: number) => {
    setPage(to);
    document.getElementById(`${label}-top`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <>
      <span id={`${label}-top`} className="ev-anchor" />
      <ul className="ev-list">{items.slice(page * size, page * size + size)}</ul>
      {pages > 1 ? (
        <nav className="ev-pager" aria-label={`${label} pages`}>
          <button type="button" onClick={() => go(page - 1)} disabled={page === 0}>
            Prev
          </button>
          <span aria-live="polite">
            {page + 1} / {pages}
          </span>
          <button type="button" onClick={() => go(page + 1)} disabled={page === pages - 1}>
            Next
          </button>
        </nav>
      ) : null}
    </>
  );
}
