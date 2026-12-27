import type { ContentType, MediaKind } from "@create/contract";

/**
 * Editor forms are described as data. Each content type, the homepage,
 * navigation and settings list their fields with plain-language labels and
 * help text, and one renderer draws them all with the same controls,
 * validation messages and keyboard behaviour.
 */

export type Json = Record<string, unknown>;
export type Opt = { value: string; label: string };

type Base = {
  key: string;
  label: string;
  help?: string;
  /** Shown as "(required to publish)". The API enforces it. */
  required?: boolean;
  /** Spans both columns on wide screens (default for long fields). */
  half?: boolean;
};

export type FieldSpec =
  | (Base & { kind: "text"; max?: number; placeholder?: string; inputType?: "text" | "email" | "url" | "tel" })
  | (Base & { kind: "textarea"; max?: number; rows?: number; placeholder?: string })
  | (Base & { kind: "richtext"; minRows?: number })
  | (Base & { kind: "select"; options: readonly Opt[]; emptyLabel?: string })
  | (Base & { kind: "checkboxes"; options: readonly Opt[] })
  | (Base & { kind: "boolean" })
  | (Base & { kind: "number"; min?: number; max?: number; step?: number; nullable?: boolean; placeholder?: string })
  | (Base & { kind: "date" })
  | (Base & { kind: "datetime" })
  | (Base & { kind: "stringList"; itemLabel: string; max?: number; maxLength?: number })
  | (Base & { kind: "media"; accept?: MediaKind })
  | (Base & { kind: "mediaList"; accept?: MediaKind; max?: number })
  | (Base & { kind: "ref"; refType: ContentType; emptyLabel?: string })
  | (Base & { kind: "refList"; refType: ContentType; max?: number })
  | (Base & {
      kind: "group";
      fields: FieldSpec[];
      /** For nullable objects (an optional second button): shows Add / Remove. */
      nullable?: { addLabel: string; removeLabel: string; create: () => Json };
      /** Draws the group as a plain block without a border. */
      flat?: boolean;
    })
  | (Base & {
      kind: "list";
      itemLabel: string;
      fields: FieldSpec[];
      create?: () => Json;
      max?: number;
      /** A short title for each item's header. */
      titleOf?: (item: Json, index: number) => string;
      /** Items can be reordered but not added or removed (homepage sections). */
      fixed?: boolean;
    })
  | (Base & {
      kind: "union";
      itemLabel: string;
      discriminator: string;
      variants: Record<string, { label: string; help?: string; fields: FieldSpec[]; create: () => Json }>;
      max?: number;
    })
  | (Base & { kind: "latlng" })
  | { kind: "divider"; key: string; label: string; help?: string; half?: undefined; required?: undefined };

export type Errors = Record<string, string>;

export function joinPath(prefix: string, key: string | number): string {
  return prefix ? `${prefix}.${key}` : String(key);
}

/** Errors at or under a path ("objectives" covers "objectives.2"). */
export function errorsUnder(errors: Errors, path: string): number {
  return Object.keys(errors).filter((k) => k === path || k.startsWith(`${path}.`)).length;
}

function itemAt(value: unknown, index: string): Json | undefined {
  return Array.isArray(value) ? (value[Number(index)] as Json | undefined) : undefined;
}

function unionLabel(spec: Extract<FieldSpec, { kind: "union" }>, rest: string[], value: unknown): string[] {
  const [index, ...more] = rest;
  if (index === undefined) return [];
  const itemValue = itemAt(value, index);
  const variant = spec.variants[String(itemValue?.[spec.discriminator] ?? "")];
  const head = `${spec.itemLabel} ${Number(index) + 1}`;
  if (!variant) return [head];
  return [`${head} (${variant.label})`, ...labelPath(variant.fields, more, itemValue)];
}

function childLabel(spec: FieldSpec, rest: string[], value: unknown): string[] {
  if (spec.kind === "group") return labelPath(spec.fields, rest, value);
  if (spec.kind === "union") return unionLabel(spec, rest, value);
  if (spec.kind !== "list" && spec.kind !== "stringList") return [];
  const [index, ...more] = rest;
  if (index === undefined) return [];
  const item = `${spec.itemLabel} ${Number(index) + 1}`;
  if (spec.kind === "stringList") return [item];
  return [item, ...labelPath(spec.fields, more, itemAt(value, index))];
}

/** "Objectives › Objective 2" for the path "objectives.1". Falls back to the raw key. */
export function labelPath(specs: FieldSpec[], path: string[], value: unknown): string[] {
  const [head, ...rest] = path;
  if (head === undefined) return [];
  const container = (value ?? {}) as Json;
  if (head === "lat" || head === "lng") {
    const ll = specs.find((s) => s.kind === "latlng");
    if (ll) return [ll.label];
  }
  const spec = specs.find((s) => s.key === head && s.kind !== "divider");
  if (!spec) return [head];
  return [spec.label, ...childLabel(spec, rest, container[head])];
}

export function describePath(specs: FieldSpec[], path: string, value: unknown): string {
  if (path === "_" || path === "") return "Form";
  if (path === "slug") return "Web address";
  return labelPath(specs, path.split("."), value).join(" › ");
}
