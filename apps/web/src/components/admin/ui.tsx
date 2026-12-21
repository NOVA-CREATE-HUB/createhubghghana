"use client";

import Link from "next/link";
import { createContext, useContext, useId, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cx } from "@/components/ui/cx";
import { CONTENT_STATUSES, type ContentStatus } from "@create/contract";

export type BtnVariant = "primary" | "secondary" | "quiet" | "danger" | "join";
/** `icon` and `icon-sm` are square, for a button whose only content is an icon (give it an aria-label). */
export type BtnSize = "sm" | "md" | "icon" | "icon-sm";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full border font-semibold leading-none no-underline select-none whitespace-nowrap " +
  "transition-[background-color,color,border-color] duration-(--dur-feedback) ease-(--ease-out) " +
  "disabled:cursor-not-allowed disabled:opacity-45 aria-disabled:cursor-not-allowed aria-disabled:opacity-45";

const VARIANTS: Record<BtnVariant, string> = {
  primary: "border-night bg-night text-surface hover:border-night-hover hover:bg-night-hover",
  join: "border-sika bg-sika text-night hover:border-sika-hover hover:bg-sika-hover",
  secondary: "border-night/25 bg-surface text-night hover:border-night hover:bg-surface",
  quiet: "border-transparent px-3! text-teal-ink hover:bg-(--cms-mint)",
  danger: "border-danger/35 bg-surface text-danger hover:border-danger hover:bg-danger hover:text-surface",
};

const SIZES: Record<BtnSize, string> = {
  sm: "min-h-9 px-4 py-1.5 text-step--1",
  md: "min-h-11 px-5 py-2 text-step-0",
  icon: "size-11 min-h-11 shrink-0 p-0 text-step-0",
  "icon-sm": "size-9 min-h-9 shrink-0 p-0 text-step--1",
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
        "inline-block size-2 shrink-0 rounded-node border-[1.5px]",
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

/* Same tones as the inbox's submission pills: mint = live/new, gold = waiting, quiet = not live. */
const STATUS_STYLE: Record<ContentStatus, string> = {
  draft: "bg-(--cms-quiet) text-night",
  published: "bg-(--cms-mint) text-teal-ink",
  changed: "bg-(--cms-gold-tint) text-night",
  archived: "bg-(--cms-quiet) text-muted",
};

const TAG = "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] leading-none font-semibold whitespace-nowrap";

export function StatusPill({ status, className }: { status: ContentStatus; className?: string }) {
  return (
    <span className={cx(TAG, STATUS_STYLE[status], className)}>
      <Node filled={status === "published" || status === "changed"} className="size-1.5 border" />
      {STATUS_TEXT[status]}
    </span>
  );
}

export const STATUS_OPTIONS = CONTENT_STATUSES.map((s) => ({ value: s, label: STATUS_TEXT[s] }));

export function SampleChip({ className }: { className?: string }) {
  return (
    <span className={cx(TAG, "border border-dashed border-control bg-surface font-medium text-muted", className)}>
      <Node filled={false} className="size-1.5 border" />
      Sample content
    </span>
  );
}

export function Chip({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "good" | "warn" }) {
  const tones = {
    plain: "bg-(--cms-quiet) text-night",
    good: "bg-(--cms-mint) text-teal-ink",
    warn: "bg-(--cms-gold-tint) text-night",
  } as const;
  return <span className={cx(TAG, "gap-1", tones[tone])}>{children}</span>;
}

/**
 * A small "?" that discloses a short explanation on demand, so help text
 * doesn't sit on screen all the time. Escape or moving focus away closes it.
 */
export function InfoTip({ children, label = "More information", className }: { children: ReactNode; label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className={cx("relative inline-flex align-middle", className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) {
            e.stopPropagation();
            setOpen(false);
          }
        }}
        className="inline-flex size-5 items-center justify-center rounded-node border border-(--cms-border) bg-surface text-[0.75rem] leading-none font-bold text-muted hover:border-control hover:text-night"
      >
        ?<span className="sr-only">{label}</span>
      </button>
      <span
        id={id}
        role="note"
        hidden={!open}
        className="absolute top-full left-1/2 z-40 mt-2 w-72 -translate-x-1/2 rounded-control border border-line bg-surface px-4 py-3 text-left text-step--1 font-normal text-night shadow-float"
      >
        {children}
      </span>
    </span>
  );
}

/**
 * Where the page title goes. The CMS shell provides the top bar's title slot;
 * `undefined` means "not inside the shell" (the title renders in place), and
 * `null` means the shell hasn't mounted the slot yet.
 */
export const TitleSlotContext = createContext<HTMLElement | null | undefined>(undefined);

/**
 * The page's one h1, shown in the CMS top bar (with an optional back link
 * above it). Use it directly when a screen doesn't use PageHeader.
 */
export function PageTitle({ children, back }: { children: ReactNode; back?: { href: string; label: string } }) {
  const slot = useContext(TitleSlotContext);
  const title = (
    <span className="flex min-w-0 flex-col justify-center">
      {back ? (
        <Link
          href={back.href}
          className="inline-flex max-w-full items-center gap-1 self-start rounded-mark text-[0.8125rem] leading-tight font-medium text-muted no-underline hover:text-teal-ink"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 shrink-0">
            <path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="truncate">{back.label}</span>
        </Link>
      ) : null}
      <h1 className="truncate font-display text-[1.25rem] leading-tight font-bold tracking-[-0.01em] text-night sm:text-[1.5rem] lg:text-[1.875rem]">
        {children}
      </h1>
    </span>
  );
  if (slot === undefined) return title;
  return slot ? createPortal(title, slot) : null;
}

/**
 * Page title (in the top bar, see PageTitle), then a one-line lede and the
 * page's actions at the top of the content.
 */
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
    <>
      <PageTitle back={back}>{title}</PageTitle>
      {description || actions ? (
        <header className="mb-8 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between xl:gap-8">
          {description ? <p className="max-w-[64ch] min-w-0 text-[1rem] leading-relaxed text-muted">{description}</p> : <span />}
          {actions ? <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div> : null}
        </header>
      ) : null}
    </>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 rounded-panel border border-dashed border-(--cms-border) bg-surface px-6 py-6">
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-semibold">
          <Node filled={false} className="text-muted" />
          {title}
        </p>
        {children ? <div className="mt-1 max-w-[60ch] pl-4 text-step--1 text-muted">{children}</div> : null}
      </div>
      {action}
    </div>
  );
}

function panelBody(titled: boolean, flush: boolean): string {
  if (flush) return titled ? "pt-4 pb-3" : "pb-3";
  return cx("px-6 pb-6 sm:px-7 sm:pb-7", titled ? "pt-5" : "pt-6 sm:pt-7");
}

export function Panel({
  title,
  description,
  children,
  className,
  actions,
  id,
  flush,
}: {
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
  id?: string;
  /** Drop the body padding, for lists and tables that run edge to edge. */
  flush?: boolean;
}) {
  return (
    <section
      id={id}
      className={cx("rounded-panel border border-line bg-surface shadow-[0_1px_3px_rgb(22_17_56/0.04)]", className)}
      aria-labelledby={id && title ? `${id}-title` : undefined}
    >
      {title ? (
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-6 pt-6 sm:px-7">
          <div className="min-w-0">
            <h2 id={id ? `${id}-title` : undefined} className="font-display text-step-1 font-bold">
              {title}
            </h2>
            {description ? <p className="mt-1 text-step--1 text-muted">{description}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2 pt-0.5">{actions}</div> : null}
        </div>
      ) : null}
      <div className={panelBody(Boolean(title), Boolean(flush))}>{children}</div>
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
    info: "border-line bg-surface",
    warn: "border-sika/60 bg-(--cms-gold-tint)",
    error: "border-danger/40 bg-(--cms-danger-tint)",
    success: "border-teal-ink/30 bg-(--cms-mint)",
  } as const;
  const marks = { info: "text-muted", warn: "text-[#9a6a00]", error: "text-danger", success: "text-teal-ink" } as const;
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cx("flex items-start gap-3 rounded-panel border px-4 py-3 text-step--1", tones[tone], className)}
    >
      <Node filled={tone !== "info"} className={cx("mt-[0.45rem]", marks[tone])} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-2.5 py-12 text-step-0 text-muted">
      <Spinner />
      {label}
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Notice tone="error" className="my-4">
      <p className="font-semibold text-night">{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="mt-0.5 font-semibold text-teal-ink underline underline-offset-2">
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
    <nav aria-label="Pages" className="mt-6 flex items-center justify-end gap-3 text-step--1">
      <span className="mr-auto text-muted tabular-nums">
        Page {page} of {pages}
      </span>
      <Btn size="sm" onClick={() => onPage(page - 1)} disabled={page <= 1}>
        Previous
      </Btn>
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
