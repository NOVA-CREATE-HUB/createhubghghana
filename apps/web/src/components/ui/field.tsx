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
      {error ? <ErrorText id={`${id}-error`} message={error} /> : null}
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

type CheckboxProps = Omit<Common, "required"> &
  Omit<ComponentPropsWithoutRef<"input">, "name" | "id" | "className" | "type"> & {
    required?: boolean;
  };

/** A single checkbox with its label beside it (consent, yes/no). */
export function CheckboxField({ label, name, id = name, hint, error, required, className, ...props }: CheckboxProps) {
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <div className="flex items-start gap-3">
        <input
          id={id}
          name={name}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          aria-required={required || undefined}
          className="mt-0.5 size-6 shrink-0 cursor-pointer rounded-mark border-[1.5px] border-control accent-night aria-invalid:outline-2 aria-invalid:outline-danger"
          {...props}
        />
        <label htmlFor={id} className="cursor-pointer leading-snug font-semibold">
          {label}
          {required ? <span className="font-normal text-muted"> (required)</span> : null}
        </label>
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="pl-9 text-step--1 text-muted">
          {hint}
        </p>
      ) : null}
      {error ? <ErrorText id={`${id}-error`} message={error} className="pl-9" /> : null}
    </div>
  );
}

type ChoiceGroupProps = Omit<Common, "label"> & {
  legend: ReactNode;
  type?: "radio" | "checkbox";
  options: ReadonlyArray<{ value: string; label: string; hint?: string }>;
  defaultValue?: string | string[];
  /** Lay options out in columns from `sm` up. */
  columns?: 1 | 2 | 3;
};

/** Radios or checkboxes in a fieldset with a legend. */
export function ChoiceGroup({
  legend,
  name,
  id = name,
  hint,
  error,
  required,
  className,
  type = "radio",
  options,
  defaultValue,
  columns = 1,
}: ChoiceGroupProps) {
  const defaults = Array.isArray(defaultValue) ? defaultValue : [defaultValue];
  const cols = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" }[columns];
  return (
    <fieldset
      id={id}
      tabIndex={-1}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy(id, hint, error)}
      className={cx("flex flex-col gap-2 focus:outline-none", className)}
    >
      <legend className="mb-1.5 leading-snug font-semibold">
        {legend}
        {required ? <span className="font-normal text-muted"> (required)</span> : null}
      </legend>
      {hint ? (
        <p id={`${id}-hint`} className="-mt-1 text-step--1 text-muted">
          {hint}
        </p>
      ) : null}
      <div className={cx("grid gap-x-(--space-m) gap-y-1", cols)}>
        {options.map((o) => {
          const optionId = `${id}-${o.value}`;
          return (
            <div key={o.value} className="flex min-h-11 items-start gap-3 py-1">
              <input
                id={optionId}
                name={name}
                type={type}
                value={o.value}
                defaultChecked={defaults.includes(o.value)}
                className="mt-0.5 size-6 shrink-0 cursor-pointer accent-night"
              />
              <label htmlFor={optionId} className="cursor-pointer leading-snug">
                {o.label}
                {o.hint ? <span className="block text-step--1 text-muted">{o.hint}</span> : null}
              </label>
            </div>
          );
        })}
      </div>
      {error ? <ErrorText id={`${id}-error`} message={error} /> : null}
    </fieldset>
  );
}

function ErrorText({ id, message, className }: { id: string; message: string; className?: string }) {
  return (
    <p id={id} className={cx("flex items-start gap-1.5 text-step--1 font-semibold text-danger", className)}>
      <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0">
        <circle cx="8" cy="8" r="7" fill="currentColor" />
        <path d="M8 4.5v4.5M8 11.2v.3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span>{message}</span>
    </p>
  );
}
