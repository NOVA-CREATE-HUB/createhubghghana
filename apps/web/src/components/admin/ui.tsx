"use client";

import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { CONTENT_STATUSES, type ContentStatus } from "@create/contract";

export type BtnVariant = "primary" | "secondary" | "quiet" | "danger" | "join";
export type BtnSize = "sm" | "md";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-control font-semibold leading-tight no-underline select-none whitespace-nowrap " +
  "transition-[background-color,color,border-color] duration-(--dur-feedback) ease-(--ease-out) active:translate-y-px " +
  "disabled:cursor-not-allowed disabled:opacity-45 disabled:active:translate-y-0 " +
  "aria-disabled:cursor-not-allowed aria-disabled:opacity-45 aria-disabled:active:translate-y-0";

const VARIANTS: Record<BtnVariant, string> = {
  primary: "bg-night text-paper hover:bg-night-hover border-2 border-night hover:border-night-hover",
  join: "bg-sika text-night hover:bg-sika-hover border-2 border-sika hover:border-sika-hover",
  secondary: "border-2 border-night bg-surface text-night hover:bg-night hover:text-paper",
  quiet: "text-teal-ink underline decoration-1 underline-offset-[0.2em] hover:decoration-2 px-1!",
  danger: "border-2 border-danger bg-surface text-danger hover:bg-danger hover:text-surface",
};

const SIZES: Record<BtnSize, string> = {
  sm: "min-h-9 px-3 py-1.5 text-step--1",
  md: "min-h-11 px-4 py-2 text-step-0",
};

export function btn(variant: BtnVariant = "secondary", size: BtnSize = "md", className?: string) {
  return cx(BASE, VARIANTS[variant], SIZES[size], className);
}

type BtnProps = ComponentPropsWithoutRef<"button"> & {
  variant?: BtnVariant;
  size?: BtnSize;
  loading?: boolean;
};

export function Btn({ variant, size, loading, className, children, disabled, type = "button", ...props }: BtnProps) {
  return (
    <button
      type={type}
      className={btn(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner /> : null}
      {children}
    </button>
  );
}

export function BtnLink({
  variant,
  size,
  className,
  ...props
}: ComponentPropsWithoutRef<typeof Link> & { variant?: BtnVariant; size?: BtnSize }) {
  return <Link className={btn(variant, size, className)} {...props} />;
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={cx("size-4 animate-spin motion-reduce:animate-none", className)}>
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2" />
      <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** A node from the brand's network: filled = confirmed/live, hollow = not yet. */
export function Node({ filled = true, className }: { filled?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-block size-2.5 shrink-0 rounded-node border-2",
        filled ? "border-current bg-current" : "border-current bg-transparent",
        className,
      )}
    />
  );
}

export const STATUS_TEXT: Record<ContentStatus, string> = {
  draft: "Draft",
  published: "Published",
  changed: "Changes not published",
  archived: "Archived",
};

const STATUS_STYLE: Record<ContentStatus, string> = {
  draft: "border-dashed border-night bg-surface text-night",
  published: "border-teal-ink bg-lagoon text-night",
  changed: "border-night bg-sika text-night",
  archived: "border-control bg-mist text-muted",
};

export function StatusPill({ status, className }: { status: ContentStatus; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-mark border px-2 py-0.5 text-step--1 font-semibold whitespace-nowrap",
        STATUS_STYLE[status],
        className,
      )}
    >
      <Node filled={status === "published" || status === "changed"} className="size-2" />
      {STATUS_TEXT[status]}
    </span>
  );
}

export const STATUS_OPTIONS = CONTENT_STATUSES.map((s) => ({ value: s, label: STATUS_TEXT[s] }));

export function SampleChip({ className }: { className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-mark border border-dashed border-night bg-surface px-1.5 py-0.5 text-step--1 whitespace-nowrap text-night",
        className,
      )}
    >
      <Node filled={false} className="size-2" />
      Sample content
    </span>
  );
}

export function Chip({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "good" | "warn" }) {
  const tones = {
    plain: "border-control bg-surface text-night",
    good: "border-teal-ink bg-lagoon text-night",
    warn: "border-night bg-sika text-night",
  } as const;
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-mark border px-1.5 py-0.5 text-step--1 whitespace-nowrap", tones[tone])}>
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 border-b border-line pb-5 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {back ? (
          <Link href={back.href} className="mb-1 inline-block text-step--1 text-teal-ink underline underline-offset-2">
            {back.label}
          </Link>
        ) : null}
        <h1 className="font-display text-[clamp(1.6rem,1.3rem+1vw,2.2rem)] leading-tight font-bold">{title}</h1>
        {description ? <p className="mt-1 max-w-[66ch] text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 border border-dashed border-control bg-surface px-5 py-8">
      <p className="flex items-center gap-2 font-semibold">
        <Node filled={false} />
        {title}
      </p>
      {children ? <div className="max-w-[60ch] text-muted">{children}</div> : null}
      {action}
    </div>
  );
}

export function Panel({
  title,
  description,
  children,
  className,
  actions,
  id,
}: {
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className={cx("border border-line bg-surface", className)} aria-labelledby={id && title ? `${id}-title` : undefined}>
      {title ? (
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
          <div>
            <h2 id={id ? `${id}-title` : undefined} className="font-body text-step-0 font-bold">
              {title}
            </h2>
            {description ? <p className="text-step--1 text-muted">{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      <div className="px-4 py-4 sm:px-5">{children}</div>
    </section>
  );
}

export function Notice({
  tone = "info",
  children,
  className,
}: {
  tone?: "info" | "warn" | "error" | "success";
  children: ReactNode;
  className?: string;
}) {
  const tones = {
    info: "border-control bg-surface",
    warn: "border-sika bg-surface",
    error: "border-danger bg-surface",
    success: "border-teal-ink bg-lagoon",
  } as const;
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cx("flex items-start gap-2.5 border-l-4 px-4 py-3 text-step--1", tones[tone], className)}
    >
      <Node filled={tone !== "info"} className={cx("mt-1.5", tone === "error" ? "text-danger" : "text-night")} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-2 py-10 text-muted">
      <Spinner />
      {label}
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Notice tone="error" className="my-4">
      <p className="font-semibold">{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="mt-1 text-teal-ink underline underline-offset-2">
          Try again
        </button>
      ) : null}
    </Notice>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3 text-step--1">
      <Btn size="sm" onClick={() => onPage(page - 1)} disabled={page <= 1}>
        Previous
      </Btn>
      <span>
        Page {page} of {pages}
      </span>
      <Btn size="sm" onClick={() => onPage(page + 1)} disabled={page >= pages}>
        Next
      </Btn>
    </nav>
  );
}

/** "3 min ago", "Yesterday 14:05", "12 Mar 2026". Client-only (uses the current time). */
export function formatWhen(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  const diff = (Date.now() - date.getTime()) / 1000;
  if (diff < 45) return "Just now";
  if (diff < 3600) return `${Math.round(diff / 60)} min ago`;
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  if (diff < 86400 && new Date().getDate() === date.getDate()) return `Today ${time}`;
  if (diff < 172800) return `Yesterday ${time}`;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
