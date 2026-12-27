import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { cx } from "@/components/ui/cx";
import { CalmNotice } from "./calm-notice";

/** "← All programmes": the way back from a detail page. */
export function BackLink({ href, children, onNight = false }: { href: string; children: ReactNode; onNight?: boolean }) {
  return (
    <Link
      href={href}
      className={cx(
        "group inline-flex min-h-11 items-center gap-2 self-start font-semibold underline-offset-[0.2em] hover:underline",
        onNight ? "text-paper" : "text-teal-ink",
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 24 12" className="h-3 w-6 transition-transform duration-(--dur-quick) group-hover:-translate-x-1">
        <line x1="6" y1="6" x2="24" y2="6" stroke="currentColor" strokeWidth="2" />
        <circle cx="5" cy="6" r="4" fill="currentColor" />
      </svg>
      {children}
    </Link>
  );
}

/** What a detail route shows while its content streams in. */
export function DetailFallback({ label }: { label: string }) {
  return (
    <Container className="flex min-h-[50vh] flex-col gap-(--space-m) py-(--space-2xl)" aria-busy="true">
      <p className="text-muted">{label}</p>
      <div className="h-14 w-2/3 max-w-xl rounded-control bg-mist" />
      <div className="h-6 w-full max-w-2xl rounded-control bg-mist" />
      <div className="h-6 w-5/6 max-w-xl rounded-control bg-mist" />
    </Container>
  );
}

/** A labelled block in a detail page's side panel. */
export function Fact({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cx("flex flex-col gap-1.5 border-t border-line pt-(--space-s)", className)}>
      <h2 className="text-step--1 font-semibold text-muted">{label}</h2>
      <div>{children}</div>
    </div>
  );
}

/** When the API is down and there's no earlier copy of this item. */
export function DetailUnavailable({ title, what }: { title: string; what: string }) {
  return (
    <Container className="flex flex-col gap-(--space-m) py-(--space-2xl)">
      <h1 className="font-display text-step-4 font-extrabold">{title}</h1>
      <CalmNotice what={what} />
    </Container>
  );
}
