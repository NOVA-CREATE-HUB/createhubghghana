"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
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
  primary: "border-(--cms-accent) bg-(--cms-accent) text-surface hover:border-(--cms-accent-hover) hover:bg-(--cms-accent-hover)",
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

/* One quiet badge for every state; the text says it, the dot backs it up (teal = live, gold = waiting). */
const STATUS_DOT: Record<ContentStatus, string> = {
  draft: "text-muted",
  published: "text-teal-ink",
  changed: "text-(--cms-gold-ink)",
  archived: "text-muted",
};

const TAG = "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs leading-none font-semibold whitespace-nowrap";

export function StatusPill({ status, className }: { status: ContentStatus; className?: string }) {
  return (
    <span className={cx(TAG, "bg-(--cms-quiet)", status === "archived" ? "text-muted" : "text-night", className)}>
      <Node filled={status === "published" || status === "changed"} className={cx("size-1.5 border", STATUS_DOT[status])} />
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
    good: "bg-(--cms-quiet) text-night",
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
        className="inline-flex size-5 items-center justify-center rounded-node border border-(--cms-border) bg-surface text-xs leading-none font-bold text-muted hover:border-control hover:text-night"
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

/** The tabs that switch between sibling screens (Content types, Site sections…). Set by the CMS shell. */
export type SectionTabsValue = { label: string; items: { href: string; label: string }[] };
export const SectionTabsContext = createContext<SectionTabsValue | null>(null);

/**
 * A row of underline tabs linking the screens of one menu entry. Each tab is
 * a link to the screen's own address; on narrow screens the row scrolls
 * sideways and the current tab is brought into view.
 */
export function SectionTabs({ className }: { className?: string }) {
  const tabs = useContext(SectionTabsContext);
  const pathname = usePathname();
  const row = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = row.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !current || list.scrollWidth <= list.clientWidth) return;
    list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [pathname]);
  if (!tabs) return null;
  return (
    <nav aria-label={tabs.label} className={cx("border-b border-line", className)}>
      <ul ref={row} className="cms-scroll -mb-px flex gap-6 overflow-x-auto [scrollbar-width:none]">
        {tabs.items.map((tab) => {
          const on = tab.href === pathname;
          return (
            <li key={tab.href} className="shrink-0">
              <Link
                href={tab.href}
                aria-current={on ? "page" : undefined}
                className={cx(
                  "relative flex h-12 items-center rounded-t-[6px] text-sm whitespace-nowrap no-underline transition-colors duration-(--dur-feedback)",
                  "after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:rounded-full",
                  on ? "font-semibold text-night after:bg-teal-ink" : "font-medium text-muted hover:text-night hover:after:bg-line",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** "← Back to programmes": a quiet link above a page title. */
export function BackLink({ href, label, className }: { href: string; label: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cx(
        "inline-flex max-w-full items-center gap-2 self-start rounded-[6px] text-sm font-semibold text-teal-ink no-underline hover:underline hover:underline-offset-4",
        className,
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0">
        <path d="M13 8H3.5M7.5 3.5 3 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="truncate">{label}</span>
    </Link>
  );
}

/** The page's one h1, at the top of the content. Use it directly when a screen doesn't use PageHeader. */
export function PageTitle({ children, back }: { children: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-8 flex min-w-0 flex-col gap-3">
      {back ? <BackLink href={back.href} label={back.label} /> : null}
      <h1 className={PAGE_TITLE}>{children}</h1>
    </div>
  );
}

const PAGE_TITLE = "min-w-0 font-display text-2xl leading-tight font-semibold text-night";

/**
 * The top of a screen: the title on the left, a wide search in the middle
 * and the main actions on the right, a one-line lede under the title, then
 * the section's tabs when the screen belongs to a group.
 */
export function PageHeader({
  title,
  description,
  actions,
  back,
  search,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
  /** A search field, centred between the title and the actions on wide screens. */
  search?: ReactNode;
}) {
  return (
    <header className="mb-8">
      {back ? <BackLink href={back.href} label={back.label} className="mb-4" /> : null}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5 max-xl:items-start">
        <div className="min-w-0 flex-1 xl:flex-none">
          <h1 className={PAGE_TITLE}>{title}</h1>
          {description ? <p className="mt-2 max-w-[64ch] text-sm leading-relaxed text-muted xl:hidden">{description}</p> : null}
        </div>
        {search ? <div className="order-last w-full xl:order-none xl:mx-auto xl:w-auto xl:max-w-[30rem] xl:flex-1">{search}</div> : null}
        {actions ? <div className="ml-auto flex shrink-0 flex-wrap items-center gap-3 max-sm:w-full max-sm:gap-2 max-sm:[&_:is(a,button)]:px-4">{actions}</div> : null}
      </div>
      {description ? <p className="mt-2 hidden max-w-[64ch] text-sm leading-relaxed text-muted xl:block">{description}</p> : null}
      <SectionTabs className="mt-7" />
    </header>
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
      className={cx("rounded-panel bg-surface", className)}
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
  const marks = { info: "text-muted", warn: "text-(--cms-gold-ink)", error: "text-danger", success: "text-teal-ink" } as const;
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

/** Page numbers to show: the first, the last, and the current one with its neighbours. */
function pageList(page: number, pages: number): (number | "gap")[] {
  const keep = new Set([1, pages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => keep.add(n));
  if (page >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((n) => keep.add(n));
  const list: (number | "gap")[] = [];
  let last = 0;
  for (let n = 1; n <= pages; n++) {
    if (!keep.has(n)) continue;
    if (n - last > 1) list.push("gap");
    list.push(n);
    last = n;
  }
  return list;
}

const PAGE_BTN =
  "inline-flex size-10 items-center justify-center rounded-full border text-sm font-semibold tabular-nums transition-colors duration-(--dur-feedback) " +
  "disabled:cursor-not-allowed disabled:opacity-40";

/**
 * "1–24 of 109 items", round page numbers in the middle and, when the screen
 * allows it, how many to show per page.
 */
export function Pagination({
  page,
  pageSize,
  total,
  onPage,
  onPageSize,
  pageSizes = [12, 24, 48],
  noun = "items",
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize?: (size: number) => void;
  pageSizes?: number[];
  noun?: string;
}) {
  const sizeId = useId();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0 || (pages <= 1 && (!onPageSize || total <= Math.min(...pageSizes)))) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav aria-label="Pages" className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
      <p className="text-sm text-muted tabular-nums md:flex-1">
        <span className="font-semibold text-night">
          {from}–{to}
        </span>{" "}
        of {total} {noun}
      </p>
      {pages > 1 ? (
        <ul className="flex items-center gap-2 max-md:order-last max-md:w-full">
          <li>
            <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} className={cx(PAGE_BTN, "border-line bg-surface text-night hover:border-night")}>
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
                <path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sr-only">Previous page</span>
            </button>
          </li>
          {pageList(page, pages).map((n, i) =>
            n === "gap" ? (
              <li key={`gap-${i}`} aria-hidden="true" className="w-6 text-center text-muted">
                …
              </li>
            ) : (
              <li key={n} className={n === page ? "" : "max-sm:hidden"}>
                <button
                  type="button"
                  onClick={() => onPage(n)}
                  aria-current={n === page ? "page" : undefined}
                  className={cx(
                    PAGE_BTN,
                    n === page ? "border-night bg-surface font-bold text-night" : "border-transparent text-night hover:bg-surface",
                  )}
                >
                  <span className="sr-only">Page </span>
                  {n}
                </button>
              </li>
            ),
          )}
          <li>
            <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pages} className={cx(PAGE_BTN, "border-line bg-surface text-night hover:border-night")}>
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
                <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sr-only">Next page</span>
            </button>
          </li>
        </ul>
      ) : null}
      {onPageSize ? (
        <div className="flex items-center justify-end gap-2.5 md:flex-1">
          <label htmlFor={sizeId} className="text-sm text-muted">
            Per page
          </label>
          <span className="relative">
            <select
              id={sizeId}
              value={pageSize}
              onChange={(e) => onPageSize(Number(e.target.value))}
              className="h-10 appearance-none rounded-full border border-line bg-surface pr-9 pl-4 text-sm font-semibold text-night hover:border-night"
            >
              {pageSizes.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 right-3.5 size-3.5 -translate-y-1/2 text-muted">
              <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      ) : (
        <span className="hidden md:block md:flex-1" />
      )}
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
