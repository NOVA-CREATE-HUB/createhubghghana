"use client";

/**
 * Compact pieces shared by the inbox, media library, users and activity
 * screens: a search box, selects, filter chips with counts, pills, initials
 * avatars and an (i) tip. Sized to match the public site: 44px controls,
 * 36px chips, 15px text.
 */

import { useId, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";

/** Hairline used for panels, rows and dividers on the admin's paper ground. */
export const HAIRLINE = "border-line";

/** A white surface on the paper ground: 16px radius, flat. No border, no shadow: spacing does the grouping. */
export const CARD = "rounded-[16px] bg-surface";

/** Card title row: Hind title (with an optional count) on the left, controls on the right. */
export function CardHeader({
  title,
  id,
  count,
  actions,
  className,
}: {
  title: ReactNode;
  id?: string;
  count?: number;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex flex-wrap items-center justify-between gap-x-6 gap-y-4 px-5 pt-6 pb-5 sm:px-7 sm:pt-7", className)}>
      <h2 id={id} className="flex items-baseline gap-2.5 font-display text-lg leading-tight font-bold text-night">
        {title}
        {count === undefined ? null : <span className="font-body text-sm font-medium text-muted tabular-nums">{count}</span>}
      </h2>
      {actions ? <div className="flex min-w-0 flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  );
}

export type TileTone = "mint" | "gold" | "stone";

const TILE: Record<TileTone, string> = {
  mint: "bg-(--cms-quiet) text-night",
  gold: "bg-(--cms-quiet) text-night",
  stone: "bg-(--cms-quiet) text-muted",
};

/** A round tinted tile holding a small icon, at the start of a table row. Decorative. */
export function IconTile({ tone = "stone", children, badge }: { tone?: TileTone; children: ReactNode; badge?: boolean }) {
  return (
    <span aria-hidden="true" className={cx("relative inline-flex size-10 shrink-0 items-center justify-center rounded-full", TILE[tone])}>
      {children}
      {badge ? <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-sika ring-2 ring-surface" /> : null}
    </span>
  );
}

/** Chevron used on select-style buttons ("Weekly ▾"). */
export function Chevron({ open, className }: { open?: boolean; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={cx("size-4 transition-transform motion-reduce:transition-none", open ? "rotate-180" : "", className)}>
      <path d="M4 6.5 8 10l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const controlBase =
  "h-11 w-full rounded-[10px] border border-(--cms-border) bg-surface text-sm text-night placeholder:text-muted " +
  "transition-colors duration-(--dur-feedback) hover:border-night focus-visible:border-night focus-visible:outline-2 focus-visible:outline-offset-1";

/** Search input with a magnifier. The label is visually hidden: the icon and placeholder carry it. */
export function SearchBox({
  label = "Search",
  value,
  onValue,
  placeholder,
  className,
}: {
  label?: string;
  value: string;
  onValue: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cx("relative min-w-0", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted">
        <circle cx="7" cy="7" r="4.75" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onValue(e.target.value)}
        placeholder={placeholder}
        className={cx(controlBase, "pr-4 pl-11")}
      />
    </div>
  );
}

/**
 * The wide, rounded search field that sits in the middle of a page header.
 * Its label is visually hidden: the icon and placeholder carry it.
 */
export function PageSearch({
  label = "Search",
  value,
  onValue,
  placeholder,
}: {
  label?: string;
  value: string;
  onValue: (value: string) => void;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className="relative min-w-0">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 left-5 size-[1.125rem] -translate-y-1/2 text-muted">
        <circle cx="7" cy="7" r="4.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onValue(e.target.value)}
        placeholder={placeholder}
        className={cx(
          "h-11 w-full rounded-full border border-line bg-surface pr-5 pl-12 text-sm text-night placeholder:text-muted",
          "transition-colors duration-(--dur-feedback) hover:border-(--cms-border-strong) focus-visible:border-night focus-visible:outline-2 focus-visible:outline-offset-1",
        )}
      />
    </div>
  );
}

/** The header row of a list surface: search, facet filters and sorting, then the count. */
export const TOOLBAR = "flex flex-wrap items-center gap-3 px-5 pt-5 pb-5 sm:px-7 sm:pt-6";

/** Selects inside the toolbar: rounded, 40px, quiet until hovered. */
export const toolSelect =
  "h-11 w-full appearance-none truncate rounded-full border border-line bg-surface pr-10 pl-4 text-sm font-semibold text-night " +
  "transition-colors duration-(--dur-feedback) hover:border-night focus-visible:border-night disabled:cursor-not-allowed disabled:bg-(--tint-neutral) disabled:text-muted";

/** A native select in the toolbar style. `label` is read out; pass `showLabel` to show it inline before the control. */
export function MiniSelect({
  label,
  value,
  onValue,
  options,
  emptyLabel,
  className,
  showLabel,
  tool,
  ...props
}: Omit<ComponentPropsWithoutRef<"select">, "value" | "onChange"> & {
  label: string;
  value: string;
  onValue: (value: string) => void;
  options: ReadonlyArray<{ value: string; label: string }>;
  emptyLabel?: string;
  showLabel?: boolean;
  /** Use the rounded toolbar style. */
  tool?: boolean;
}) {
  const id = useId();
  return (
    <div className={cx("flex min-w-0 items-center gap-2", className)}>
      <label htmlFor={id} className={showLabel ? "shrink-0 text-sm font-semibold text-muted" : "sr-only"}>
        {label}
      </label>
      <div className="relative min-w-0 flex-1">
        <select
          id={id}
          value={value}
          onChange={(e) => onValue(e.target.value)}
          className={tool ? toolSelect : cx(controlBase, "appearance-none truncate pr-10 pl-4 disabled:cursor-not-allowed disabled:bg-(--tint-neutral) disabled:text-muted")}
          {...props}
        >
          {emptyLabel === undefined ? null : <option value="">{emptyLabel}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted">
          <path d="M4 6.5 8 10l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}

/** Toggle chips that filter a list; each can carry a count. One is pressed at a time. */
export function FilterChips<T extends string>({
  label,
  value,
  onValue,
  options,
  className,
  scroll,
}: {
  label: string;
  value: T;
  onValue: (value: T) => void;
  options: ReadonlyArray<{ value: T; label: string; count?: number }>;
  className?: string;
  /** Scroll sideways on narrow screens instead of wrapping. */
  scroll?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cx(
        "flex items-center gap-2",
        scroll ? "-mx-4 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" : "flex-wrap",
        className,
      )}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value || "all"}
            type="button"
            aria-pressed={on}
            onClick={() => onValue(o.value)}
            className={cx(
              "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold whitespace-nowrap",
              "transition-colors duration-(--dur-feedback)",
              on ? "border-night bg-night text-surface" : "border-line bg-surface text-night hover:border-night",
            )}
          >
            {o.label}
            {o.count === undefined ? null : (
              <span className={cx("tabular-nums", on ? "text-on-night-muted" : "text-muted")}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export type PillTone = "teal" | "solid" | "quiet" | "muted" | "gold" | "outline";

const PILL: Record<PillTone, string> = {
  teal: "bg-(--cms-quiet) text-night [&>span]:text-teal-ink",
  solid: "bg-teal-ink text-surface",
  quiet: "bg-(--cms-quiet) text-night",
  muted: "bg-(--cms-quiet) text-muted",
  gold: "bg-(--cms-gold-tint) text-night",
  outline: "border border-(--cms-border) bg-surface text-muted",
};

/** Small status/role label. A leading dot only where state matters. */
export function Pill({ tone = "quiet", dot, children, className }: { tone?: PillTone; dot?: boolean; children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs leading-none font-semibold whitespace-nowrap",
        PILL[tone],
        className,
      )}
    >
      {dot ? <span aria-hidden="true" className="size-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** Initials in a circle. Decorative: the name is always written beside it. */
export function Avatar({ name, size = "md", muted }: { name: string; size?: "sm" | "md"; muted?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-wide",
        size === "sm" ? "size-8 text-xs" : "size-10 text-xs",
        muted ? "bg-(--cms-quiet) text-muted" : "bg-(--cms-mint) text-teal-ink",
      )}
    >
      {initialsOf(name)}
    </span>
  );
}

/** An (i) button that shows a short note on hover or keyboard focus. */
export function InfoTip({ label, children, align = "left" }: { label: string; children: ReactNode; align?: "left" | "right" }) {
  const id = useId();
  return (
    <span className="group relative inline-flex align-middle">
      <button
        type="button"
        aria-label={label}
        aria-describedby={id}
        className="inline-flex size-7 items-center justify-center rounded-full text-muted hover:bg-(--cms-hover) hover:text-night"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
          <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 7.2v3.6M8 5.1v.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
      <span
        role="tooltip"
        id={id}
        className={cx(
          "pointer-events-none invisible absolute top-full z-30 mt-2 w-64 rounded-[10px] bg-night px-3.5 py-2.5 text-xs leading-snug font-medium text-surface opacity-0",
          "transition-opacity duration-(--dur-quick) group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 motion-reduce:transition-none",
          align === "left" ? "left-0" : "right-0",
        )}
      >
        {children}
      </span>
    </span>
  );
}

/** "3 min ago", "2 h ago", "Yesterday", "4 days ago", then a date. Client-only. */
export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  const secs = (Date.now() - date.getTime()) / 1000;
  if (secs < 45) return "Just now";
  if (secs < 3600) return `${Math.max(1, Math.round(secs / 60))} min ago`;
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const days = Math.floor((startOfToday - new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()) / 86_400_000);
  if (days <= 0) return `${Math.round(secs / 3600)} h ago`;
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: date.getFullYear() === today.getFullYear() ? undefined : "numeric" });
}
