import Link from "next/link";
import type { Pathway } from "./home-content";

/** The line-and-node glyph: "connect to the network". Fills sika on hover. */
function ConnectGlyph() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 56 20"
      className="h-5 w-14 shrink-0 overflow-visible"
    >
      <line
        x1="0"
        y1="10"
        x2="40"
        y2="10"
        stroke="currentColor"
        strokeWidth="2.5"
        className="origin-left transition-transform duration-(--dur-quick) ease-(--ease-out) group-hover:scale-x-110"
      />
      <circle
        cx="47"
        cy="10"
        r="7"
        stroke="currentColor"
        strokeWidth="2.5"
        className="fill-paper transition-colors duration-(--dur-feedback) group-hover:fill-sika group-focus-visible:fill-sika"
      />
    </svg>
  );
}

export function Pathways({
  items,
  headingId,
}: {
  items: Pathway[];
  headingId: string;
}) {
  return (
    <nav aria-labelledby={headingId} className="flex flex-col gap-(--space-xs)">
      <h2 id={headingId} className="font-display text-step-1 font-bold">
        How you can take part
      </h2>
      <ul className="border-t-2 border-night">
        {items.map((p) => (
          <li key={p.link.href} className="border-b border-line">
            <Link
              href={p.link.href}
              className="group flex items-center justify-between gap-(--space-m) py-(--space-s) pr-1"
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-display text-step-2 leading-tight font-bold decoration-2 underline-offset-[0.2em] group-hover:underline">
                  {p.title}
                </span>
                <span className="text-muted">{p.body}</span>
              </span>
              <ConnectGlyph />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
