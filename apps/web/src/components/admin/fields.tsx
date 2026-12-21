"use client";

import { useId, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export const controlClass =
  "block w-full rounded-control border border-control/85 bg-surface px-3.5 text-step-0 text-night shadow-[inset_0_1px_1px_rgb(22_17_56/0.04)] " +
  "placeholder:text-muted/80 transition-colors duration-(--dur-feedback) hover:border-control focus-visible:border-teal-ink " +
  "aria-invalid:border-danger aria-invalid:bg-(--cms-danger-tint)/40 disabled:cursor-not-allowed disabled:bg-paper disabled:text-muted [&:is(input,textarea):read-only]:bg-paper";

export type FieldChrome = {
  label: ReactNode;
  help?: ReactNode;
  error?: string | null;
  required?: boolean;
  className?: string;
  /** Shown at the right of the label, e.g. a character count. */
  aside?: ReactNode;
};

/** Label above, the control, then a short muted help line and the error. Wires ids for assistive tech. */
export function FieldShell({
  id,
  label,
  help,
  error,
  required,
  className,
  aside,
  children,
  as = "div",
}: FieldChrome & { id: string; children: ReactNode; as?: "div" | "fieldset" }) {
  // A <legend> must be the fieldset's first child to name it, and here it sits
  // beside the counter, so the group is named with aria-labelledby instead.
  const group = as === "fieldset";
  const Label = group ? "span" : "label";
  const Tag = as;
  const groupProps = group
    ? { "aria-labelledby": `${id}-label`, "aria-describedby": help ? `${id}-help` : undefined }
    : {};
  return (
    <Tag className={cx("flex min-w-0 flex-col gap-2", className)} data-field-id={id} {...groupProps}>
      <div className="flex items-baseline justify-between gap-3">
        <Label
          id={group ? `${id}-label` : undefined}
          {...(group ? {} : { htmlFor: id })}
          className="text-step--1 leading-snug font-semibold text-night"
        >
          {label}
          {required ? <span className="text-[0.8125rem] font-normal text-muted"> (required to publish)</span> : null}
        </Label>
        {aside}
      </div>
      {children}
      {help ? (
        <p id={`${id}-help`} className="-mt-0.5 text-[0.8125rem] leading-snug text-muted">
          {help}
        </p>
      ) : null}
      {error ? <FieldError id={`${id}-error`} message={error} /> : null}
    </Tag>
  );
}

export function FieldError({ id, message }: { id?: string; message: string }) {
  return (
    <p id={id} className="flex items-start gap-1.5 text-[0.8125rem] leading-snug font-semibold text-danger">
      <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-px size-4 shrink-0">
        <circle cx="8" cy="8" r="7" fill="currentColor" />
        <path d="M8 4.5v4.5M8 11.2v.3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <span>{message}</span>
    </p>
  );
}

export function describedBy(id: string, help: unknown, error: unknown): string | undefined {
  const ids = [help ? `${id}-help` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

function Counter({ length, max }: { length: number; max?: number }) {
  if (!max) return null;
  const near = length > max * 0.85;
  return (
    <span className={cx("text-[0.8125rem] tabular-nums", length > max ? "font-semibold text-danger" : "text-muted")} aria-live={near ? "polite" : "off"}>
      {length}/{max}
    </span>
  );
}

type TextProps = FieldChrome &
  Omit<ComponentPropsWithoutRef<"input">, "value" | "onChange" | "className"> & {
    value: string;
    onValue: (value: string) => void;
    max?: number;
    id?: string;
  };

export function TextInput({ label, help, error, required, className, aside, value, onValue, max, id, ...props }: TextProps) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <FieldShell
      id={fieldId}
      {...{ label, help, error, required, className }}
      aside={aside ?? <Counter length={value.length} max={max} />}
    >
      <input
        id={fieldId}
        value={value}
        onChange={(e) => onValue(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, help, error)}
        className={cx(controlClass, "min-h-11 py-2")}
        {...props}
      />
    </FieldShell>
  );
}

type AreaProps = FieldChrome &
  Omit<ComponentPropsWithoutRef<"textarea">, "value" | "onChange" | "className"> & {
    value: string;
    onValue: (value: string) => void;
    max?: number;
    id?: string;
  };

export function TextArea({ label, help, error, required, className, value, onValue, max, rows = 3, id, ...props }: AreaProps) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <FieldShell id={fieldId} {...{ label, help, error, required, className }} aside={<Counter length={value.length} max={max} />}>
      <textarea
        id={fieldId}
        value={value}
        rows={rows}
        onChange={(e) => onValue(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, help, error)}
        className={cx(controlClass, "py-2.5 leading-relaxed")}
        {...props}
      />
    </FieldShell>
  );
}

type SelectProps = FieldChrome &
  Omit<ComponentPropsWithoutRef<"select">, "value" | "onChange" | "className"> & {
    value: string;
    onValue: (value: string) => void;
    options: ReadonlyArray<{ value: string; label: string }>;
    /** Adds a first, empty option with this label. */
    emptyLabel?: string;
    id?: string;
  };

export function SelectInput({ label, help, error, required, className, value, onValue, options, emptyLabel, id, ...props }: SelectProps) {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <FieldShell id={fieldId} {...{ label, help, error, required, className }}>
      <div className="relative">
        <select
          id={fieldId}
          value={value}
          onChange={(e) => onValue(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, help, error)}
          className={cx(controlClass, "min-h-11 appearance-none py-2 pr-10")}
          {...props}
        >
          {emptyLabel === undefined ? null : <option value="">{emptyLabel}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted">
          <path d="M4 6.5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </FieldShell>
  );
}

/** An on/off switch with its label beside it. Uses a real checkbox with role="switch". */
export function Toggle({
  label,
  help,
  checked,
  onChecked,
  disabled,
  error,
  className,
}: {
  label: ReactNode;
  help?: ReactNode;
  checked: boolean;
  onChecked: (checked: boolean) => void;
  disabled?: boolean;
  error?: string | null;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cx("flex flex-col gap-1", className)} data-field-id={id}>
      <label htmlFor={id} className={cx("flex items-start gap-3", disabled ? "cursor-not-allowed" : "cursor-pointer")}>
        <span className="relative mt-px inline-flex shrink-0">
          <input
            id={id}
            type="checkbox"
            role="switch"
            checked={checked}
            disabled={disabled}
            onChange={(e) => onChecked(e.target.checked)}
            aria-describedby={describedBy(id, help, error)}
            className="peer absolute inset-0 z-10 size-full cursor-[inherit] appearance-none rounded-node opacity-0"
          />
          <span
            aria-hidden="true"
            className="flex h-6 w-11 items-center rounded-node border border-control/85 bg-mist px-0.5 transition-colors peer-checked:border-teal-ink peer-checked:bg-teal-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal-ink peer-disabled:opacity-60 [&>span]:transition-transform peer-checked:[&>span]:translate-x-5"
          >
            <span className="size-4.5 rounded-node bg-surface shadow-[0_1px_2px_rgb(22_17_56/0.3)]" />
          </span>
        </span>
        <span className="flex flex-col">
          <span className="text-step--1 leading-snug font-semibold">{label}</span>
          {help ? (
            <span id={`${id}-help`} className="mt-0.5 text-[0.8125rem] leading-snug text-muted">
              {help}
            </span>
          ) : null}
        </span>
      </label>
      {error ? <FieldError id={`${id}-error`} message={error} /> : null}
    </div>
  );
}

export function CheckboxGroup({
  label,
  help,
  options,
  value,
  onValue,
  disabled,
  error,
}: {
  label: ReactNode;
  help?: ReactNode;
  options: ReadonlyArray<{ value: string; label: string }>;
  value: string[];
  onValue: (value: string[]) => void;
  disabled?: boolean;
  error?: string | null;
}) {
  const id = useId();
  return (
    <FieldShell id={id} as="fieldset" label={label} help={help} error={error}>
      <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {options.map((o) => {
          const checked = value.includes(o.value);
          return (
            <label key={o.value} className="flex min-h-10 items-center gap-2.5 text-step-0">
              <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={() => onValue(checked ? value.filter((v) => v !== o.value) : [...value, o.value])}
                className="size-[1.125rem] shrink-0 accent-teal-ink"
              />
              <span>{o.label}</span>
            </label>
          );
        })}
      </div>
    </FieldShell>
  );
}

/** `datetime-local` value ("2027-03-14T09:00") from an ISO string, in the viewer's time zone. */
export function isoToLocalInput(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function localInputToIso(local: string): string {
  if (!local) return "";
  const date = new Date(local);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

/**
 * A number box that lets people type freely ("-", "5.") and only reports a
 * number (or null when empty) once the text is a valid number.
 */
export function NumberInput({
  value,
  onNumber,
  ...props
}: Omit<TextProps, "value" | "onValue" | "max"> & { value: number | null; onNumber: (value: number | null) => void }) {
  const [text, setText] = useState(value === null || value === undefined ? "" : String(value));
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    const parsed = text.trim() === "" ? null : Number(text);
    if (parsed !== value) setText(value === null || value === undefined ? "" : String(value));
  }
  return (
    <TextInput
      {...props}
      inputMode="decimal"
      value={text}
      onValue={(raw) => {
        setText(raw);
        const trimmed = raw.trim();
        if (trimmed === "") onNumber(null);
        else if (/^-?\d+(\.\d+)?$/.test(trimmed)) onNumber(Number(trimmed));
      }}
    />
  );
}
