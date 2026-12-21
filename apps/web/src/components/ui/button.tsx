import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cx } from "./cx";

export type ButtonVariant = "primary" | "join" | "secondary" | "quiet";
export type ButtonSize = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-control font-body font-semibold leading-tight no-underline select-none " +
  "transition-[background-color,color,border-color,transform] duration-(--dur-feedback) ease-(--ease-out) " +
  "active:translate-y-px " +
  "disabled:cursor-not-allowed disabled:opacity-45 disabled:active:translate-y-0 " +
  "aria-disabled:cursor-not-allowed aria-disabled:opacity-45";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-night text-paper hover:bg-night-hover",
  join: "bg-sika text-night hover:bg-sika-hover",
  secondary:
    "border-2 border-night text-night hover:bg-night hover:text-paper",
  quiet:
    "text-teal-ink underline decoration-1 underline-offset-[0.2em] hover:decoration-2 !px-1",
};

const sizes: Record<ButtonSize, string> = {
  md: "min-h-11 px-4 py-2 text-step-0",
  lg: "min-h-13 px-6 py-3 text-step-1",
};

const FLOW: Record<Exclude<ButtonVariant, "quiet">, string> = { primary: "btn btn-solid", join: "btn btn-gold", secondary: "btn" };

/** Arrow for the flow button; the label goes in .bl, the arrow in .bi (see globals.css). */
export function FlowInner({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="bl">{children}</span>
      <span className="bi" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
    </>
  );
}

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  if (variant !== "quiet") return cx(FLOW[variant], size === "lg" ? "btn-lg" : "", className);
  return cx(base, variants[variant], sizes[size], className);
}

function Spinner() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4 animate-spin motion-reduce:animate-none"
    >
      <circle
        cx="8"
        cy="8"
        r="6"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.3"
        strokeWidth="2"
      />
      <path
        d="M14 8a6 6 0 0 0-6-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

type ButtonProps = ComponentPropsWithoutRef<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Keeps the label, adds a spinner, and blocks repeat presses. */
  loading?: boolean;
};

export function Button({
  variant,
  size,
  loading = false,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {variant === "quiet" ? (
        <>
          {loading ? <Spinner /> : null}
          {children}
        </>
      ) : (
        <FlowInner>
          {loading ? <Spinner /> : null}
          {children}
        </FlowInner>
      )}
    </button>
  );
}

type ButtonLinkProps = Omit<ComponentPropsWithoutRef<typeof Link>, "href"> & {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
};

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={buttonClasses({ variant, size, className })} {...props}>
      {variant === "quiet" ? props.children : <FlowInner>{props.children}</FlowInner>}
    </Link>
  );
}
