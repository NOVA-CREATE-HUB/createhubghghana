"use client";

import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";

/** Small controls shared by the form renderer and the pickers: icon buttons for move/remove, and "+ Add …". */

const ICONS = {
  up: "M4 10l4-4 4 4",
  down: "M4 6l4 4 4-4",
  remove: "M4.5 4.5l7 7M11.5 4.5l-7 7",
  plus: "M8 3.5v9M3.5 8h9",
} as const;

export function Icon({ name, className }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={cx("size-4 shrink-0", className)}>
      <path d={ICONS[name]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A small square button for move/remove. The label is its accessible name and tooltip. */
export function IconBtn({
  label,
  icon,
  onClick,
  disabled,
  danger,
}: {
  label: string;
  icon: keyof typeof ICONS;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] text-muted transition-colors duration-(--dur-feedback)",
        "hover:bg-mist hover:text-night disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent",
        danger && "hover:text-danger",
      )}
    >
      <Icon name={icon} />
    </button>
  );
}

/** "+ Add objective": quieter than a full button, so a long form doesn't fill with outlines. */
export function AddButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex min-h-10 items-center gap-2 rounded-full border border-dashed border-control bg-surface px-4 text-step--1 font-semibold text-night transition-colors duration-(--dur-feedback) hover:border-night hover:bg-(--cms-hover) disabled:cursor-not-allowed disabled:opacity-45"
    >
      <Icon name="plus" className="size-3.5" />
      {children}
    </button>
  );
}
