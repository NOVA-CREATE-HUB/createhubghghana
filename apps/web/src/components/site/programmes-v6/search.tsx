"use client";

import { useEffect, useRef, useState } from "react";

/** Search box for the programme cards. Hides cards whose text doesn't match and keeps a live count (works with the CSS filter). */
export function ProgrammeSearch({ total }: { total: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(total);

  useEffect(() => {
    const scope = box.current?.closest("[data-pc-scope]");
    if (!scope) return;
    const recount = () =>
      requestAnimationFrame(() => setShown([...scope.querySelectorAll<HTMLElement>(".pc-item")].filter((el) => el.offsetParent !== null).length));
    const term = q.trim().toLowerCase();
    scope.querySelectorAll<HTMLElement>(".pc-item").forEach((el) => {
      el.hidden = term !== "" && !(el.dataset.search ?? "").includes(term);
    });
    recount();
    scope.addEventListener("change", recount);
    return () => scope.removeEventListener("change", recount);
  }, [q]);

  return (
    <div ref={box} className="pc-search-wrap">
      <label className="pc-search">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <span className="sr-only">Search programmes</span>
        <input type="search" placeholder="Search programmes" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      </label>
      <p className="pc-count" aria-live="polite">
        Showing {shown} of {total} programme{total === 1 ? "" : "s"}
        {shown === 0 ? ". Try another word or clear the filter." : ""}
      </p>
    </div>
  );
}
