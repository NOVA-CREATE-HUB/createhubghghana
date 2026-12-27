import Link from "next/link";

export type Pathway = { audience: string; title: string; body: string; link: { label: string; href: string } };

/** The line-and-node glyph: "connect to the network". The line reaches and the node fills on hover. */
export function ConnectGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 56 20" className="h-5 w-14 shrink-0 overflow-visible">
      <line
        x1="0"
        y1="10"
        x2="40"
        y2="10"
        stroke="currentColor"
        strokeWidth="2.5"
        className="origin-left scale-x-75 transition-transform duration-(--dur-quick) ease-(--ease-out) group-hover:scale-x-100 group-focus-visible:scale-x-100"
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

export function Pathways({ items, heading, headingId }: { items: Pathway[]; heading: string; headingId: string }) {
  if (items.length === 0) return null;
  return (
    <nav aria-labelledby={headingId} className="flex flex-col gap-(--space-xs)">
      <h2 id={headingId} className="font-display text-step-1 font-bold">
        {heading}
      </h2>
      <ul className="border-t-2 border-night">
        {items.map((p) => (
          <li key={p.audience + p.link.href} className="border-b border-line">
            <Link
              href={p.link.href}
              className="group relative flex items-center justify-between gap-(--space-m) py-(--space-s) pr-1 pl-0 transition-[padding] duration-(--dur-quick) ease-(--ease-out) hover:pl-(--space-xs)"
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-2 left-0 w-1 origin-center scale-y-0 bg-sika transition-transform duration-(--dur-quick) ease-(--ease-out) group-hover:scale-y-100"
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-display text-step-2 leading-tight font-bold decoration-2 underline-offset-[0.2em] group-hover:underline">
                  {p.title}
                </span>
                {p.body ? <span className="text-muted">{p.body}</span> : null}
                <span className="sr-only">: {p.link.label}</span>
              </span>
              <ConnectGlyph />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
