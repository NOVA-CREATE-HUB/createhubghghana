"use client";

import type { RichText } from "@create/contract";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import {
  CheckboxGroup,
  controlClass,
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
import { AddButton, IconBtn } from "../editor/controls";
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
  bare = false,
}: {
  specs: readonly FieldSpec[];
  value: Json;
  onChange: (next: Json) => void;
  errors: Errors;
  readOnly?: boolean;
  prefix?: string;
  /** The card around these fields already shows the group's or list's title. */
  bare?: boolean;
}) {
  const ctx: Ctx = { errors, readOnly };
  return (
    <div className="@container">
      <div className="grid gap-x-6 gap-y-6 @min-[34rem]:grid-cols-2">
        {specs.map((spec) => (
          <div
            key={spec.key}
            className={cx("min-w-0", spec.half ? "@min-[34rem]:col-span-1" : "@min-[34rem]:col-span-2")}
            data-path={joinPath(prefix, spec.key)}
          >
            <Field
              spec={spec}
              bare={bare}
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
    </div>
  );
}

type FieldProps = { spec: FieldSpec; value: unknown; onValue: (v: unknown) => void; path: string; ctx: Ctx; bare?: boolean };

/** A group or list label that the surrounding card already shows: kept for screen readers only. */
function shownLabel(label: string, bare?: boolean): ReactNode {
  return bare ? <span className="sr-only">{label}</span> : label;
}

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
    <div className="border-t border-line pt-3">
      <h3 className="text-step-0 font-bold">{spec.label}</h3>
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

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-step--1 text-muted">{children}</p>;
}

/** An optional group (a second button, a link) that hasn't been added yet. */
function NotAdded({ spec, onValue, ctx, bare }: FieldProps) {
  if (spec.kind !== "group" || !spec.nullable) return null;
  const { addLabel, create } = spec.nullable;
  return (
    <div className="flex flex-col gap-1.5">
      {bare ? null : <span className="text-step--1 font-semibold">{spec.label}</span>}
      {spec.help && !bare ? <p className="text-step--1 text-muted">{spec.help}</p> : null}
      {ctx.readOnly ? (
        <Empty>Not added</Empty>
      ) : (
        <div>
          <AddButton onClick={() => onValue(create())}>{addLabel}</AddButton>
        </div>
      )}
    </div>
  );
}

function GroupRenderer(props: FieldProps) {
  const { spec, value, onValue, path, ctx, bare } = props;
  const id = useId();
  if (spec.kind !== "group") return null;
  const current = obj(value);
  if (spec.nullable && !current) return <NotAdded {...props} />;
  const count = errorsUnder(ctx.errors, path);
  const boxed = !spec.flat && !bare;
  return (
    <fieldset
      aria-labelledby={id}
      className={cx("flex min-w-0 flex-col gap-3", boxed ? "rounded-[12px] border border-line bg-paper px-5 pt-4 pb-5" : "")}
    >
      <div className={cx("flex flex-wrap items-start justify-between gap-2", bare && !spec.nullable ? "sr-only" : "")}>
        <div className="min-w-0">
          <span id={id} className={cx("text-step--1 font-semibold", bare ? "sr-only" : "")}>
            {spec.label}
          </span>
          {spec.help && !bare ? <p className="text-step--1 text-muted">{spec.help}</p> : null}
          {count && boxed ? <p className="text-step--1 font-semibold text-danger">{count} to fix in here</p> : null}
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
  let help: ReactNode = spec.help;
  if (!ctx.readOnly && items.length > 1) help = spec.help ? `${spec.help} Alt + ↑/↓ moves a line.` : "Enter adds a line. Alt + ↑/↓ moves it.";

  return (
    <FieldShell id={id} as="fieldset" label={spec.label} help={help} error={err(ctx, path)}>
      {items.length ? (
        <ol ref={listRef} className="flex flex-col gap-2">
          {items.map((item, i) => (
            <li key={i} className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5">
                <span aria-hidden="true" className="w-5 shrink-0 text-right text-[0.8125rem] font-semibold text-muted tabular-nums">
                  {i + 1}
                </span>
                <input
                  aria-label={`${spec.itemLabel} ${i + 1}`}
                  value={item}
                  maxLength={spec.maxLength}
                  readOnly={ctx.readOnly}
                  onChange={(e) => onValue(items.map((x, j) => (j === i ? e.target.value : x)))}
                  onKeyDown={(e) => onKey(e, i)}
                  aria-invalid={ctx.errors[joinPath(path, i)] ? true : undefined}
                  className={cx(controlClass, "min-h-11 min-w-0 flex-1 py-2")}
                />
                {ctx.readOnly ? null : (
                  <span className="flex shrink-0">
                    <IconBtn icon="up" label={`Move ${lower} ${i + 1} up`} onClick={() => move(i, i - 1)} disabled={i === 0} />
                    <IconBtn icon="down" label={`Move ${lower} ${i + 1} down`} onClick={() => move(i, i + 1)} disabled={i === items.length - 1} />
                    <IconBtn
                      icon="remove"
                      danger
                      label={`Remove ${lower} ${i + 1}`}
                      onClick={() => {
                        onValue(items.filter((_, j) => j !== i));
                        focusAt(Math.max(0, i - 1));
                      }}
                    />
                  </span>
                )}
              </div>
              {ctx.errors[joinPath(path, i)] ? (
                <div className="pl-7">
                  <FieldError message={ctx.errors[joinPath(path, i)]} />
                </div>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}
      {!items.length && ctx.readOnly ? <Empty>None yet.</Empty> : null}
      {ctx.readOnly || (spec.max !== undefined && items.length >= spec.max) ? null : (
        <div>
          <AddButton
            onClick={() => {
              onValue([...items, ""]);
              requestAnimationFrame(() => {
                const inputs = listRef.current?.querySelectorAll<HTMLInputElement>("input");
                inputs?.[inputs.length - 1]?.focus();
              });
            }}
          >
            Add {lower}
          </AddButton>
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
    <div className={cx("flex items-center gap-1 px-2", open ? "border-b border-line" : "")}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-13 min-w-0 flex-1 items-center gap-2 rounded-[8px] px-2 text-left text-step-0 font-semibold"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className={cx("size-4 shrink-0 text-muted transition-transform duration-(--dur-quick) motion-reduce:transition-none", open ? "rotate-90" : "")}
        >
          <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="truncate">{title}</span>
        {errorCount ? <span className="shrink-0 text-step--1 text-danger">({errorCount} to fix)</span> : null}
      </button>
      {readOnly ? null : (
        <span className="flex shrink-0">
          <IconBtn icon="up" label={`Move ${title} up`} onClick={() => onMove(index - 1)} disabled={index === 0} />
          <IconBtn icon="down" label={`Move ${title} down`} onClick={() => onMove(index + 1)} disabled={index === count - 1} />
          {fixed || !onRemove ? null : <IconBtn icon="remove" danger label={`Remove ${title}`} onClick={onRemove} />}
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

const ITEM = "rounded-[12px] border border-line bg-surface";

function ListRenderer({ spec, value, onValue, path, ctx, bare }: FieldProps) {
  const id = useId();
  const items = arr<Json>(value);
  const { isOpen, toggle } = useOpenSet(items.length <= 3);
  if (spec.kind !== "list") return null;
  return (
    <FieldShell id={id} as="fieldset" label={shownLabel(spec.label, bare)} help={bare ? undefined : spec.help} error={err(ctx, path)}>
      {items.length ? (
        <ol className="flex flex-col gap-3">
          {items.map((item, i) => {
            const itemPath = joinPath(path, i);
            const title = spec.titleOf?.(item, i) || `${spec.itemLabel} ${i + 1}`;
            const key = String(i);
            const open = isOpen(key) || errorsUnder(ctx.errors, itemPath) > 0;
            return (
              <li key={i} className={ITEM}>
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
                  <div className="px-5 py-5">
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
      ) : null}
      {!items.length && (ctx.readOnly || spec.fixed || !spec.create) ? <Empty>None yet.</Empty> : null}
      {ctx.readOnly || spec.fixed || (spec.max !== undefined && items.length >= spec.max) || !spec.create ? null : (
        <div>
          <AddButton onClick={() => onValue([...items, spec.create?.() ?? {}])}>Add {spec.itemLabel.toLowerCase()}</AddButton>
        </div>
      )}
    </FieldShell>
  );
}

function UnionRenderer({ spec, value, onValue, path, ctx, bare }: FieldProps) {
  const id = useId();
  const [adding, setAdding] = useState("");
  const items = arr<Json>(value);
  const { isOpen, toggle } = useOpenSet(false);
  if (spec.kind !== "union") return null;
  const variantOptions = Object.entries(spec.variants).map(([k, v]) => ({ value: k, label: v.label }));
  return (
    <FieldShell id={id} as="fieldset" label={shownLabel(spec.label, bare)} help={bare ? undefined : spec.help} error={err(ctx, path)}>
      {items.length ? (
        <ol className="flex flex-col gap-2">
          {items.map((item, i) => {
            const variant = spec.variants[String(item[spec.discriminator])];
            const itemPath = joinPath(path, i);
            const key = String(item.id ?? i);
            const heading = str(item.heading) || str(item.title);
            const title = [`${i + 1}. ${variant?.label ?? "Unknown block"}`, heading].filter(Boolean).join(": ");
            const open = isOpen(key) || errorsUnder(ctx.errors, itemPath) > 0;
            return (
              <li key={key} className={ITEM}>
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
                  <div className="px-5 py-5">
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
        <Empty>No blocks yet.</Empty>
      )}
      {ctx.readOnly || (spec.max !== undefined && items.length >= spec.max) ? null : (
        <div className="flex flex-wrap items-end gap-2 pt-1">
          <SelectInput
            label={`Add a ${spec.itemLabel.toLowerCase()}`}
            className="min-w-[13rem]"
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
