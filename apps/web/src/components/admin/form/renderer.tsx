"use client";

import type { RichText } from "@create/contract";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import {
  CheckboxGroup,
  FieldError,
  FieldShell,
  NumberInput,
  SelectInput,
  TextArea,
  TextInput,
  Toggle,
  isoToLocalInput,
  localInputToIso,
} from "../fields";
import { MediaField, MediaListField } from "../media/media-picker";
import { ReferenceField, ReferenceListField } from "../reference-picker";
import { RichTextEditor } from "../rich-text/rich-text-editor";
import { Btn } from "../ui";
import { LocationField } from "./location-field";
import { errorsUnder, joinPath, type Errors, type FieldSpec, type Json } from "./spec";

type Ctx = { errors: Errors; readOnly: boolean };

export function Fields({
  specs,
  value,
  onChange,
  errors,
  readOnly = false,
  prefix = "",
}: {
  specs: readonly FieldSpec[];
  value: Json;
  onChange: (next: Json) => void;
  errors: Errors;
  readOnly?: boolean;
  prefix?: string;
}) {
  const ctx: Ctx = { errors, readOnly };
  return (
    <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
      {specs.map((spec) => (
        <div
          key={spec.key}
          className={cx("min-w-0", spec.half ? "md:col-span-1" : "md:col-span-2")}
          data-path={joinPath(prefix, spec.key)}
        >
          <Field
            spec={spec}
            value={spec.kind === "latlng" ? value : value[spec.key]}
            onValue={(v) =>
              spec.kind === "latlng" ? onChange({ ...value, ...(v as Json) }) : onChange({ ...value, [spec.key]: v })
            }
            path={joinPath(prefix, spec.key)}
            ctx={ctx}
          />
        </div>
      ))}
    </div>
  );
}

type FieldProps = { spec: FieldSpec; value: unknown; onValue: (v: unknown) => void; path: string; ctx: Ctx };

const str = (v: unknown) => (typeof v === "string" ? v : "");
const arr = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);
const obj = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : null);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

function Field(props: FieldProps) {
  const { spec } = props;
  const Renderer = RENDERERS[spec.kind] as (p: FieldProps) => ReactNode;
  return <Renderer {...props} />;
}

function err(ctx: Ctx, path: string) {
  return ctx.errors[path] ?? null;
}

function TextRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  if (spec.kind !== "text") return null;
  return (
    <TextInput
      label={spec.label}
      help={spec.help}
      required={spec.required}
      max={spec.max}
      placeholder={spec.placeholder}
      type={spec.inputType ?? "text"}
      value={str(value)}
      onValue={onValue}
      readOnly={ctx.readOnly}
      error={err(ctx, path)}
    />
  );
}

function TextareaRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  if (spec.kind !== "textarea") return null;
  return (
    <TextArea
      label={spec.label}
      help={spec.help}
      required={spec.required}
      max={spec.max}
      rows={spec.rows ?? 3}
      placeholder={spec.placeholder}
      value={str(value)}
      onValue={onValue}
      readOnly={ctx.readOnly}
      error={err(ctx, path)}
    />
  );
}

function RichTextRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  if (spec.kind !== "richtext") return null;
  const nested = Object.entries(ctx.errors).find(([k]) => k.startsWith(`${path}.`))?.[1];
  return (
    <RichTextEditor
      label={spec.label}
      help={spec.help}
      value={arr(value) as RichText}
      onValue={onValue}
      readOnly={ctx.readOnly}
      error={err(ctx, path) ?? nested ?? null}
      minRows={spec.minRows}
    />
  );
}

function SelectRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  if (spec.kind !== "select") return null;
  return (
    <SelectInput
      label={spec.label}
      help={spec.help}
      required={spec.required}
      value={str(value)}
      onValue={onValue}
      options={spec.options}
      emptyLabel={spec.emptyLabel}
      disabled={ctx.readOnly}
      error={err(ctx, path)}
    />
  );
}

function CheckboxesRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  if (spec.kind !== "checkboxes") return null;
  return (
    <CheckboxGroup
      label={spec.label}
      help={spec.help}
      options={spec.options}
      value={arr<string>(value)}
      onValue={onValue}
      disabled={ctx.readOnly}
      error={err(ctx, path)}
    />
  );
}

function BooleanRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  if (spec.kind !== "boolean") return null;
  return (
    <Toggle
      label={spec.label}
      help={spec.help}
      checked={value === true}
      onChecked={onValue}
      disabled={ctx.readOnly}
      error={err(ctx, path)}
    />
  );
}

function NumberRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  if (spec.kind !== "number") return null;
  return (
    <NumberInput
      label={spec.label}
      help={spec.help}
      required={spec.required}
      placeholder={spec.placeholder}
      value={num(value)}
      onNumber={(n) => onValue(n === null && !spec.nullable ? 0 : n)}
      readOnly={ctx.readOnly}
      error={err(ctx, path)}
    />
  );
}

function DateRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  if (spec.kind !== "date") return null;
  return (
    <TextInput
      type="date"
      label={spec.label}
      help={spec.help}
      required={spec.required}
      value={str(value)}
      onValue={onValue}
      readOnly={ctx.readOnly}
      error={err(ctx, path)}
    />
  );
}

function DateTimeRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  if (spec.kind !== "datetime") return null;
  return (
    <TextInput
      type="datetime-local"
      label={spec.label}
      help={spec.help}
      required={spec.required}
      value={isoToLocalInput(str(value))}
      onValue={(local) => onValue(localInputToIso(local))}
      readOnly={ctx.readOnly}
      error={err(ctx, path)}
    />
  );
}

function MediaRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  if (spec.kind !== "media") return null;
  return (
    <MediaField
      label={spec.label}
      help={spec.help}
      kind={spec.accept}
      required={spec.required}
      value={str(value) || null}
      onValue={onValue}
      readOnly={ctx.readOnly}
      error={err(ctx, path)}
    />
  );
}

function MediaListRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  if (spec.kind !== "mediaList") return null;
  return (
    <MediaListField
      label={spec.label}
      help={spec.help}
      kind={spec.accept}
      max={spec.max}
      value={arr<string>(value)}
      onValue={onValue}
      readOnly={ctx.readOnly}
      error={err(ctx, path) ?? firstNested(ctx, path)}
    />
  );
}

function firstNested(ctx: Ctx, path: string) {
  return Object.entries(ctx.errors).find(([k]) => k.startsWith(`${path}.`))?.[1] ?? null;
}

function RefRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  if (spec.kind !== "ref") return null;
  return (
    <ReferenceField
      label={spec.label}
      help={spec.help}
      refType={spec.refType}
      value={str(value) || null}
      onValue={onValue}
      readOnly={ctx.readOnly}
      emptyLabel={spec.emptyLabel}
      error={err(ctx, path)}
    />
  );
}

function RefListRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  if (spec.kind !== "refList") return null;
  return (
    <ReferenceListField
      label={spec.label}
      help={spec.help}
      refType={spec.refType}
      max={spec.max}
      value={arr<string>(value)}
      onValue={onValue}
      readOnly={ctx.readOnly}
      error={err(ctx, path) ?? firstNested(ctx, path)}
    />
  );
}

function DividerRenderer({ spec }: FieldProps) {
  return (
    <div className="border-t border-line pt-4">
      <h3 className="font-body text-step-0 font-bold">{spec.label}</h3>
      {spec.help ? <p className="text-step--1 text-muted">{spec.help}</p> : null}
    </div>
  );
}

function LatLngRenderer({ spec, value, onValue, ctx }: FieldProps) {
  const v = obj(value) ?? {};
  return (
    <LocationField
      label={spec.label}
      help={spec.help}
      value={{ lat: num(v.lat), lng: num(v.lng), town: str(v.town), region: str(v.region) }}
      onValue={(patch) => onValue(patch)}
      errors={{ lat: ctx.errors.lat, lng: ctx.errors.lng }}
      readOnly={ctx.readOnly}
    />
  );
}

function GroupRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  const id = useId();
  if (spec.kind !== "group") return null;
  const current = obj(value);
  const count = errorsUnder(ctx.errors, path);
  if (spec.nullable && !current) {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="font-semibold">{spec.label}</span>
        {spec.help ? <p className="text-step--1 text-muted">{spec.help}</p> : null}
        {ctx.readOnly ? (
          <p className="text-step--1 text-muted">Not added</p>
        ) : (
          <div>
            <Btn size="sm" onClick={() => onValue(spec.nullable?.create())}>
              {spec.nullable.addLabel}
            </Btn>
          </div>
        )}
      </div>
    );
  }
  return (
    <fieldset
      aria-labelledby={id}
      className={cx("flex flex-col gap-3", spec.flat ? "" : "border border-line bg-paper px-4 pt-3 pb-4")}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span id={id} className="font-semibold">
            {spec.label}
          </span>
          {spec.help ? <p className="text-step--1 text-muted">{spec.help}</p> : null}
          {count && !spec.flat ? <p className="text-step--1 font-semibold text-danger">{count} to fix in here</p> : null}
        </div>
        {spec.nullable && !ctx.readOnly ? (
          <Btn size="sm" variant="quiet" onClick={() => onValue(null)}>
            {spec.nullable.removeLabel}
          </Btn>
        ) : null}
      </div>
      <Fields specs={spec.fields} value={current ?? {}} onChange={onValue} errors={ctx.errors} readOnly={ctx.readOnly} prefix={path} />
    </fieldset>
  );
}

function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Objectives, eligibility rules…: one line each. Alt+↑/↓ moves the focused line. */
function StringListRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  const id = useId();
  const listRef = useRef<HTMLOListElement>(null);
  if (spec.kind !== "stringList") return null;
  const items = arr<string>(value);
  const focusAt = (index: number) =>
    requestAnimationFrame(() => listRef.current?.querySelectorAll<HTMLInputElement>("input")[index]?.focus());

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    onValue(moveItem(items, from, to));
    focusAt(to);
  };
  const onKey = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.altKey && event.key === "ArrowUp") {
      event.preventDefault();
      move(index, index - 1);
    } else if (event.altKey && event.key === "ArrowDown") {
      event.preventDefault();
      move(index, index + 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (spec.max && items.length >= spec.max) return;
      onValue([...items.slice(0, index + 1), "", ...items.slice(index + 1)]);
      focusAt(index + 1);
    }
  };
  const lower = spec.itemLabel.toLowerCase();

  return (
    <FieldShell
      id={id}
      as="fieldset"
      label={spec.label}
      help={
        <>
          {spec.help ? `${spec.help} ` : ""}
          {ctx.readOnly ? null : "Press Enter for a new line; Alt + ↑ or ↓ moves a line."}
        </>
      }
      error={err(ctx, path)}
    >
      {items.length ? (
        <ol ref={listRef} className="flex flex-col gap-2">
          {items.map((item, i) => (
            <li key={i} className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="w-6 shrink-0 text-right text-step--1 font-semibold text-muted">{i + 1}.</span>
                <input
                  aria-label={`${spec.itemLabel} ${i + 1}`}
                  value={item}
                  maxLength={spec.maxLength}
                  readOnly={ctx.readOnly}
                  onChange={(e) => onValue(items.map((x, j) => (j === i ? e.target.value : x)))}
                  onKeyDown={(e) => onKey(e, i)}
                  aria-invalid={ctx.errors[joinPath(path, i)] ? true : undefined}
                  className="min-h-11 min-w-0 flex-1 rounded-control border-[1.5px] border-control bg-surface px-3 hover:border-night aria-invalid:border-danger read-only:bg-paper"
                />
                {ctx.readOnly ? null : (
                  <span className="flex shrink-0 gap-1">
                    <Btn size="sm" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move ${lower} ${i + 1} up`}>
                      ↑
                    </Btn>
                    <Btn size="sm" onClick={() => move(i, i + 1)} disabled={i === items.length - 1} aria-label={`Move ${lower} ${i + 1} down`}>
                      ↓
                    </Btn>
                    <Btn
                      size="sm"
                      variant="quiet"
                      onClick={() => {
                        onValue(items.filter((_, j) => j !== i));
                        focusAt(Math.max(0, i - 1));
                      }}
                      aria-label={`Remove ${lower} ${i + 1}`}
                    >
                      Remove
                    </Btn>
                  </span>
                )}
              </div>
              {ctx.errors[joinPath(path, i)] ? (
                <div className="pl-8">
                  <FieldError message={ctx.errors[joinPath(path, i)]} />
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-step--1 text-muted">None yet.</p>
      )}
      {ctx.readOnly || (spec.max !== undefined && items.length >= spec.max) ? null : (
        <div>
          <Btn
            size="sm"
            onClick={() => {
              onValue([...items, ""]);
              requestAnimationFrame(() => {
                const inputs = listRef.current?.querySelectorAll<HTMLInputElement>("input");
                inputs?.[inputs.length - 1]?.focus();
              });
            }}
          >
            Add {lower}
          </Btn>
        </div>
      )}
    </FieldShell>
  );
}

function ItemHeader({
  title,
  index,
  count,
  onMove,
  onRemove,
  readOnly,
  fixed,
  errorCount,
  open,
  onToggle,
}: {
  title: string;
  index: number;
  count: number;
  onMove: (to: number) => void;
  onRemove?: () => void;
  readOnly: boolean;
  fixed?: boolean;
  errorCount: number;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-2">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-9 min-w-0 flex-1 items-center gap-2 text-left font-semibold"
      >
        <span aria-hidden="true" className={cx("inline-block transition-transform", open ? "rotate-90" : "")}>
          ›
        </span>
        <span className="truncate">{title}</span>
        {errorCount ? <span className="shrink-0 text-step--1 text-danger">({errorCount} to fix)</span> : null}
      </button>
      {readOnly ? null : (
        <span className="flex gap-1">
          <Btn size="sm" onClick={() => onMove(index - 1)} disabled={index === 0} aria-label={`Move ${title} up`}>
            ↑
          </Btn>
          <Btn size="sm" onClick={() => onMove(index + 1)} disabled={index === count - 1} aria-label={`Move ${title} down`}>
            ↓
          </Btn>
          {fixed || !onRemove ? null : (
            <Btn size="sm" variant="quiet" onClick={onRemove} aria-label={`Remove ${title}`}>
              Remove
            </Btn>
          )}
        </span>
      )}
    </div>
  );
}

function useOpenSet(initial: boolean) {
  const [closed, setClosed] = useState<Set<string>>(() => new Set());
  const [opened, setOpened] = useState<Set<string>>(() => new Set());
  const isOpen = (key: string) => (initial ? !closed.has(key) : opened.has(key));
  const toggle = (key: string) => {
    const setter = initial ? setClosed : setOpened;
    setter((s) => {
      const next = new Set(s);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };
  return { isOpen, toggle };
}

function ListRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  const id = useId();
  const items = arr<Json>(value);
  const { isOpen, toggle } = useOpenSet(items.length <= 4);
  if (spec.kind !== "list") return null;
  return (
    <FieldShell id={id} as="fieldset" label={spec.label} help={spec.help} error={err(ctx, path)}>
      {items.length ? (
        <ol className="flex flex-col gap-3">
          {items.map((item, i) => {
            const itemPath = joinPath(path, i);
            const title = spec.titleOf?.(item, i) || `${spec.itemLabel} ${i + 1}`;
            const key = String(i);
            const open = isOpen(key) || errorsUnder(ctx.errors, itemPath) > 0;
            return (
              <li key={i} className="border border-line bg-paper">
                <ItemHeader
                  title={title}
                  index={i}
                  count={items.length}
                  onMove={(to) => onValue(moveItem(items, i, to))}
                  onRemove={() => onValue(items.filter((_, j) => j !== i))}
                  readOnly={ctx.readOnly}
                  fixed={spec.fixed}
                  errorCount={errorsUnder(ctx.errors, itemPath)}
                  open={open}
                  onToggle={() => toggle(key)}
                />
                {open ? (
                  <div className="px-3 py-3">
                    <Fields
                      specs={spec.fields}
                      value={item}
                      onChange={(next) => onValue(items.map((x, j) => (j === i ? next : x)))}
                      errors={ctx.errors}
                      readOnly={ctx.readOnly}
                      prefix={itemPath}
                    />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-step--1 text-muted">None yet.</p>
      )}
      {ctx.readOnly || spec.fixed || (spec.max !== undefined && items.length >= spec.max) || !spec.create ? null : (
        <div>
          <Btn size="sm" onClick={() => onValue([...items, spec.create?.() ?? {}])}>
            Add {spec.itemLabel.toLowerCase()}
          </Btn>
        </div>
      )}
    </FieldShell>
  );
}

function UnionRenderer({ spec, value, onValue, path, ctx }: FieldProps) {
  const id = useId();
  const [adding, setAdding] = useState("");
  const items = arr<Json>(value);
  const { isOpen, toggle } = useOpenSet(false);
  if (spec.kind !== "union") return null;
  const variantOptions = Object.entries(spec.variants).map(([k, v]) => ({ value: k, label: v.label }));
  return (
    <FieldShell id={id} as="fieldset" label={spec.label} help={spec.help} error={err(ctx, path)}>
      {items.length ? (
        <ol className="flex flex-col gap-3">
          {items.map((item, i) => {
            const variant = spec.variants[String(item[spec.discriminator])];
            const itemPath = joinPath(path, i);
            const key = String(item.id ?? i);
            const heading = str(item.heading) || str(item.title);
            const title = [`${i + 1}. ${variant?.label ?? "Unknown block"}`, heading].filter(Boolean).join(": ");
            const open = isOpen(key) || errorsUnder(ctx.errors, itemPath) > 0;
            return (
              <li key={key} className="border border-line bg-paper">
                <ItemHeader
                  title={title}
                  index={i}
                  count={items.length}
                  onMove={(to) => onValue(moveItem(items, i, to))}
                  onRemove={() => onValue(items.filter((_, j) => j !== i))}
                  readOnly={ctx.readOnly}
                  errorCount={errorsUnder(ctx.errors, itemPath)}
                  open={open}
                  onToggle={() => toggle(key)}
                />
                {open && variant ? (
                  <div className="px-3 py-3">
                    {variant.help ? <p className="mb-3 text-step--1 text-muted">{variant.help}</p> : null}
                    <Fields
                      specs={variant.fields}
                      value={item}
                      onChange={(next) => onValue(items.map((x, j) => (j === i ? next : x)))}
                      errors={ctx.errors}
                      readOnly={ctx.readOnly}
                      prefix={itemPath}
                    />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-step--1 text-muted">No blocks yet. Add the first one below.</p>
      )}
      {ctx.readOnly || (spec.max !== undefined && items.length >= spec.max) ? null : (
        <div className="flex flex-wrap items-end gap-2">
          <SelectInput
            label={`Add a ${spec.itemLabel.toLowerCase()}`}
            className="min-w-[14rem]"
            value={adding}
            onValue={setAdding}
            options={variantOptions}
            emptyLabel="Choose a type"
          />
          <Btn
            disabled={!adding}
            onClick={() => {
              const variant = spec.variants[adding];
              if (!variant) return;
              const created = variant.create();
              onValue([...items, created]);
              toggle(String(created.id ?? items.length));
              setAdding("");
            }}
          >
            Add
          </Btn>
        </div>
      )}
    </FieldShell>
  );
}

const RENDERERS: Record<FieldSpec["kind"], (p: FieldProps) => ReactNode> = {
  text: TextRenderer,
  textarea: TextareaRenderer,
  richtext: RichTextRenderer,
  select: SelectRenderer,
  checkboxes: CheckboxesRenderer,
  boolean: BooleanRenderer,
  number: NumberRenderer,
  date: DateRenderer,
  datetime: DateTimeRenderer,
  stringList: StringListRenderer,
  media: MediaRenderer,
  mediaList: MediaListRenderer,
  ref: RefRenderer,
  refList: RefListRenderer,
  group: GroupRenderer,
  list: ListRenderer,
  union: UnionRenderer,
  latlng: LatLngRenderer,
  divider: DividerRenderer,
};
