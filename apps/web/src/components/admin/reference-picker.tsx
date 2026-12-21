"use client";

import { CONTENT_TYPE_LABELS, type ContentSummary, type ContentType } from "@create/contract";
import { useEffect, useId, useState, type ReactNode } from "react";
import { contentApi } from "@/lib/api-client";
import { FieldShell, SelectInput } from "./fields";
import { IconBtn } from "./editor/controls";
import { Btn, StatusPill } from "./ui";

const cache = new Map<ContentType, Promise<ContentSummary[]>>();

async function fetchAll(type: ContentType): Promise<ContentSummary[]> {
  const first = await contentApi.list(type, { pageSize: 100, sort: "title_asc" });
  return first.items;
}

export function invalidateRefs(type: ContentType) {
  cache.delete(type);
}

export function useContentOptions(type: ContentType) {
  const [items, setItems] = useState<ContentSummary[] | null>(null);
  useEffect(() => {
    let alive = true;
    let promise = cache.get(type);
    if (!promise) {
      promise = fetchAll(type);
      cache.set(type, promise);
    }
    promise.then(
      (list) => alive && setItems(list),
      () => {
        cache.delete(type);
        if (alive) setItems([]);
      },
    );
    return () => {
      alive = false;
    };
  }, [type]);
  return items;
}

function optionLabel(item: ContentSummary) {
  const notes: string[] = [];
  if (item.status === "draft") notes.push("draft, not on the site yet");
  if (item.status === "archived") notes.push("archived");
  return notes.length ? `${item.title || "Untitled"} (${notes.join(", ")})` : item.title || "Untitled";
}

export function ReferenceField({
  label,
  help,
  refType,
  value,
  onValue,
  error,
  readOnly,
  emptyLabel,
}: {
  label: ReactNode;
  help?: ReactNode;
  refType: ContentType;
  value: string | null;
  onValue: (id: string | null) => void;
  error?: string | null;
  readOnly?: boolean;
  emptyLabel?: string;
}) {
  const items = useContentOptions(refType);
  const options = (items ?? []).map((i) => ({ value: i.id, label: optionLabel(i) }));
  if (value && items && !items.some((i) => i.id === value)) {
    options.unshift({ value, label: "Item no longer exists, choose another" });
  }
  return (
    <SelectInput
      label={label}
      help={help}
      value={value ?? ""}
      onValue={(v) => onValue(v || null)}
      options={options}
      emptyLabel={items ? (emptyLabel ?? "None") : "Loading…"}
      error={error}
      disabled={readOnly}
    />
  );
}

/** Choose several items and set their order (featured programmes, statistics…). */
export function ReferenceListField({
  label,
  help,
  refType,
  value,
  onValue,
  error,
  readOnly,
  max = 50,
}: {
  label: ReactNode;
  help?: ReactNode;
  refType: ContentType;
  value: string[];
  onValue: (ids: string[]) => void;
  error?: string | null;
  readOnly?: boolean;
  max?: number;
}) {
  const id = useId();
  const items = useContentOptions(refType);
  const byId = new Map((items ?? []).map((i) => [i.id, i]));
  const [adding, setAdding] = useState("");
  const available = (items ?? []).filter((i) => !value.includes(i.id) && i.status !== "archived");
  const noun = CONTENT_TYPE_LABELS[refType].singular.toLowerCase();
  const article = /^[aeiou]/.test(noun) ? "an" : "a";

  const move = (from: number, to: number) => {
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onValue(next);
  };

  return (
    <FieldShell id={id} as="fieldset" label={label} help={help} error={error}>
      {value.length ? (
        <ol className="flex flex-col rounded-[12px] border border-line bg-surface">
          {value.map((refId, i) => {
            const item = byId.get(refId);
            const title = item?.title || (items ? "Item no longer exists" : "Loading…");
            return (
              <li key={refId} className="flex min-h-14 items-center gap-3 border-b border-line py-1.5 pr-2 pl-4 last:border-b-0">
                <span aria-hidden="true" className="w-4 text-[0.8125rem] font-semibold text-muted tabular-nums">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-step-0 font-semibold">{title}</span>
                {item ? <StatusPill status={item.status} className="hidden sm:inline-flex" /> : null}
                {readOnly ? null : (
                  <span className="flex shrink-0">
                    <IconBtn icon="up" label={`Move ${title} up`} onClick={() => move(i, i - 1)} disabled={i === 0} />
                    <IconBtn icon="down" label={`Move ${title} down`} onClick={() => move(i, i + 1)} disabled={i === value.length - 1} />
                    <IconBtn icon="remove" danger label={`Remove ${title}`} onClick={() => onValue(value.filter((v) => v !== refId))} />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      ) : null}
      {!value.length && readOnly ? <p className="text-step--1 text-muted">None chosen.</p> : null}
      {readOnly || value.length >= max ? null : (
        <div className="flex items-end gap-2">
          <SelectInput
            label={<span className="sr-only">Add {article} {noun}</span>}
            className="min-w-0 flex-1"
            value={adding}
            onValue={setAdding}
            options={available.map((i) => ({ value: i.id, label: optionLabel(i) }))}
            emptyLabel={`Choose ${article} ${noun} to add`}
          />
          <Btn
            disabled={!adding}
            onClick={() => {
              if (adding) onValue([...value, adding]);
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
