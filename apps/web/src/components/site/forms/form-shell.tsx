"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from "react";
import { FORM_SCHEMAS, HONEYPOT_FIELD, type SubmissionType } from "@create/contract";
import { CheckboxField, ChoiceGroup, SelectField, TextareaField, TextField } from "@/components/ui/field";
import { cx } from "@/components/ui/cx";
import styles from "./forms.module.css";

/**
 * One public form, end to end:
 *  - fields read their error from context, so errors sit under each field;
 *  - the contract's own zod schema checks the form before sending, so the
 *    messages match the API's exactly; the API stays the authority;
 *  - on errors, a summary with links to each field takes focus;
 *  - the honeypot `website` field is invisible to people;
 *  - while sending, the button is disabled and shows a spinner;
 *  - on success the form is replaced by what happens next, and focus moves there.
 */

type FieldKind = "boolean" | "number" | "array" | "optional";

type Ctx = { formId: string; errors: Record<string, string>; idFor: (name: string) => string };
const FormCtx = createContext<Ctx | null>(null);

function useFormCtx() {
  const ctx = useContext(FormCtx);
  if (!ctx) throw new Error("Form fields must sit inside <FormShell>");
  return ctx;
}

type Status =
  | { state: "idle" }
  | { state: "sending" }
  | { state: "error"; summary: string; fields: Record<string, string> }
  | { state: "done"; message: string };

const FIELD_LABEL_FALLBACK = "This field";

function collect(form: HTMLFormElement, kinds: Record<string, FieldKind>, fixed: Record<string, string>) {
  const data = new FormData(form);
  const out: Record<string, unknown> = {};
  const names = new Set<string>([...data.keys(), ...Object.keys(kinds)]);
  for (const name of names) {
    const kind = kinds[name];
    if (kind === "boolean") out[name] = data.get(name) === "on" || data.get(name) === "true";
    else if (kind === "array") out[name] = data.getAll(name).map(String);
    else if (kind === "number") {
      const raw = String(data.get(name) ?? "").trim();
      if (raw) out[name] = Number(raw);
    } else if (kind === "optional") {
      const raw = String(data.get(name) ?? "").trim();
      if (raw) out[name] = raw;
    } else out[name] = String(data.get(name) ?? "");
  }
  return { ...out, ...fixed };
}

function issuesToFields(issues: { path: PropertyKey[]; message: string }[]) {
  const fields: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".") || "_form";
    fields[key] ??= issue.message;
  }
  return fields;
}

async function send(type: SubmissionType, payload: Record<string, unknown>): Promise<Status> {
  let res: Response;
  try {
    res = await fetch(`/api/v1/forms/${type}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    return {
      state: "error",
      summary: "We couldn't reach our server. Check your connection and send the form again; nothing you typed has been lost.",
      fields: {},
    };
  }
  const body = (await res.json().catch(() => null)) as
    | { ok?: boolean; message?: string; error?: { code?: string; message?: string; fields?: Record<string, string> } }
    | null;
  if (res.ok && body?.ok) return { state: "done", message: body.message ?? "" };
  if (res.status === 429) {
    return {
      state: "error",
      summary: "You've sent several forms in a short time. Please wait 10 minutes and send it again.",
      fields: {},
    };
  }
  return {
    state: "error",
    summary: body?.error?.message ?? "Something went wrong on our side. Please try again, or email info@createhubghana.org.",
    fields: body?.error?.fields ?? {},
  };
}

export type FormShellProps = {
  type: SubmissionType;
  /** Unique per page, e.g. "contact" or "students". */
  id: string;
  submitLabel: string;
  /** Heading and body of the success panel: say what happens next. */
  successTitle: string;
  successNext: ReactNode;
  /** How to read non-text fields out of the form. */
  kinds?: Record<string, FieldKind>;
  /** Values the visitor doesn't choose, e.g. the event id. */
  fixed?: Record<string, string>;
  /** Labels for the error summary, keyed by field name. */
  labels: Record<string, string>;
  /** Shown above the fields. */
  intro?: ReactNode;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
};

export function FormShell({
  type,
  id,
  submitLabel,
  successTitle,
  successNext,
  kinds = {},
  fixed = {},
  labels,
  intro,
  disabled = false,
  className,
  children,
}: FormShellProps) {
  const uid = useId().replace(/:/g, "");
  const formId = `${id}-${uid}`;
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const summaryRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (status.state === "error") summaryRef.current?.focus();
    if (status.state === "done") doneRef.current?.focus();
  }, [status]);

  const fields = status.state === "error" ? status.fields : {};
  const ctx: Ctx = { formId, errors: fields, idFor: (name) => `${formId}-${name}` };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status.state === "sending" || disabled) return;
    const payload = collect(event.currentTarget, kinds, fixed);
    const check = FORM_SCHEMAS[type].safeParse(payload);
    if (!check.success) {
      setStatus({ state: "error", summary: "Please check the highlighted fields", fields: issuesToFields(check.error.issues) });
      return;
    }
    setStatus({ state: "sending" });
    setStatus(await send(type, payload));
  }

  if (status.state === "done") {
    return (
      <div className={cx(styles.done, className)} role="status">
        <h3 ref={doneRef} tabIndex={-1}>
          <svg aria-hidden="true" viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="19" fill="#03705F" />
            <path d="M12 20.5l5.5 5.5L28.5 15" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {successTitle}
        </h3>
        {status.message ? <p className="font-semibold">{status.message}</p> : null}
        <div className="max-w-(--measure)">{successNext}</div>
        <button type="button" className={styles.again} onClick={() => setStatus({ state: "idle" })}>
          Send another response
        </button>
      </div>
    );
  }

  const fieldErrors = Object.entries(fields);
  const sending = status.state === "sending";
  return (
    <FormCtx.Provider value={ctx}>
      <form
        id={formId}
        // POST, so a submit before hydration never puts personal details in the URL.
        method="post"
        noValidate
        onSubmit={onSubmit}
        aria-describedby={status.state === "error" ? `${formId}-summary` : undefined}
        className={cx("flex flex-col", styles.form, className)}
      >
        {status.state === "error" ? (
          <div
            ref={summaryRef}
            id={`${formId}-summary`}
            tabIndex={-1}
            role="alert"
            className={cx("flex flex-col gap-2 focus-visible:outline-offset-4", styles.summary)}
          >
            <h3>There is a problem</h3>
            <p>{status.summary}</p>
            {fieldErrors.length ? (
              <ul className="flex flex-col gap-1">
                {fieldErrors.map(([name, message]) => (
                  <li key={name}>
                    {name in fixed ? (
                      <span className="font-semibold text-danger">{message}</span>
                    ) : (
                      <a className="font-semibold text-danger underline underline-offset-[0.2em]" href={`#${ctx.idFor(name)}`}>
                        {labels[name] ?? FIELD_LABEL_FALLBACK}: {message}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {intro}

        {/* Honeypot: hidden from people and assistive tech; bots fill it in. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor={`${formId}-${HONEYPOT_FIELD}`}>Leave this empty</label>
          <input id={`${formId}-${HONEYPOT_FIELD}`} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" />
        </div>

        {children}

        <noscript>
          <p className="font-semibold">
            This form needs JavaScript to send. You can also email info@createhubghana.org with the same details.
          </p>
        </noscript>

        <button type="submit" className={styles.submit} disabled={disabled || sending} aria-busy={sending || undefined}>
          <span className={styles.submitIcon} aria-hidden="true">
            {sending ? (
              <span className={styles.spinner} />
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            )}
          </span>
          <span className={styles.submitLabel}>{sending ? "Sending…" : submitLabel}</span>
        </button>
      </form>
    </FormCtx.Provider>
  );
}

/* ---------- fields that know their error ---------- */

type Named = { name: string };

export function FText(props: Omit<ComponentProps<typeof TextField>, "id" | "error"> & Named) {
  const { errors, idFor } = useFormCtx();
  return <TextField {...props} id={idFor(props.name)} error={errors[props.name]} />;
}

export function FTextarea(props: Omit<ComponentProps<typeof TextareaField>, "id" | "error"> & Named) {
  const { errors, idFor } = useFormCtx();
  return <TextareaField {...props} id={idFor(props.name)} error={errors[props.name]} />;
}

export function FSelect(props: Omit<ComponentProps<typeof SelectField>, "id" | "error"> & Named) {
  const { errors, idFor } = useFormCtx();
  return <SelectField {...props} id={idFor(props.name)} error={errors[props.name]} />;
}

export function FCheckbox(props: Omit<ComponentProps<typeof CheckboxField>, "id" | "error"> & Named) {
  const { errors, idFor } = useFormCtx();
  return <CheckboxField {...props} id={idFor(props.name)} error={errors[props.name]} />;
}

export function FChoices(props: Omit<ComponentProps<typeof ChoiceGroup>, "id" | "error"> & Named) {
  const { errors, idFor } = useFormCtx();
  return <ChoiceGroup {...props} id={idFor(props.name)} error={errors[props.name]} />;
}
