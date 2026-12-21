import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cx } from "./cx";

type Common = {
  /** Visible label. Say what to enter, in the visitor's words. */
  label: ReactNode;
  name: string;
  id?: string;
  hint?: ReactNode;
  /** Error message: what to fix, not that something failed. */
  error?: string | null;
  required?: boolean;
  className?: string;
};

const controlBase =
  "block w-full rounded-control border-[1.5px] border-control bg-surface px-3.5 text-step-0 text-night " +
  "placeholder:text-muted transition-colors duration-(--dur-feedback) " +
  "hover:border-night focus-visible:border-night " +
  "aria-invalid:border-danger aria-invalid:border-2 " +
  "disabled:cursor-not-allowed disabled:bg-mist disabled:opacity-70";

function FieldShell({
  id,
  label,
  hint,
  error,
  required,
  className,
  children,
}: Common & { id: string; children: ReactNode }) {
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="font-semibold leading-snug">
        {label}
        {required ? (
          <span className="font-normal text-muted"> (required)</span>
        ) : null}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-step--1 text-muted">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          className="flex items-start gap-1.5 text-step--1 font-semibold text-danger"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0">
            <circle cx="8" cy="8" r="7" fill="currentColor" />
            <path d="M8 4.5v4.5M8 11.2v.3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

function describedBy(id: string, hint: unknown, error: unknown) {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(
    Boolean,
  );
  return ids.length ? ids.join(" ") : undefined;
}

type InputProps = Common &
  Omit<ComponentPropsWithoutRef<"input">, "name" | "id" | "className">;

export function TextField({
  label,
  name,
  id = name,
  hint,
  error,
  required,
  className,
  type = "text",
  ...props
}: InputProps) {
  return (
    <FieldShell {...{ id, name, label, hint, error, required, className }}>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cx(controlBase, "min-h-12 py-2.5")}
        {...props}
      />
    </FieldShell>
  );
}

type TextareaProps = Common &
  Omit<ComponentPropsWithoutRef<"textarea">, "name" | "id" | "className">;

export function TextareaField({
  label,
  name,
  id = name,
  hint,
  error,
  required,
  className,
  rows = 5,
  ...props
}: TextareaProps) {
  return (
    <FieldShell {...{ id, name, label, hint, error, required, className }}>
      <textarea
        id={id}
        name={name}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cx(controlBase, "py-3 leading-normal")}
        {...props}
      />
    </FieldShell>
  );
}

type SelectProps = Common &
  Omit<ComponentPropsWithoutRef<"select">, "name" | "id" | "className"> & {
    options: ReadonlyArray<{ value: string; label: string }>;
    /** Shown as the first, empty option. */
    placeholder?: string;
  };

export function SelectField({
  label,
  name,
  id = name,
  hint,
  error,
  required,
  className,
  options,
  placeholder = "Choose one",
  ...props
}: SelectProps) {
  return (
    <FieldShell {...{ id, name, label, hint, error, required, className }}>
      <div className="relative">
        <select
          id={id}
          name={name}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          className={cx(controlBase, "min-h-12 appearance-none py-2.5 pr-10")}
          {...props}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2"
        >
          <path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </div>
    </FieldShell>
  );
}
