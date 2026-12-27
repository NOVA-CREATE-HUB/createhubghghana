/**
 * Finds references inside a payload by naming convention:
 *   `*MediaId` / `*MediaIds` / `mediaIds`  → media rows
 *   other `*Id` / `*Ids`                  → content rows
 */

export interface Ref {
  path: string;
  id: string;
}

const MEDIA_KEY = /media(Id|Ids)$/i;
const CONTENT_KEY = /(Id|Ids)$/;
/** Section ids are client-generated keys, not references. */
const IGNORED_KEYS = new Set(["id"]);

type Kind = "media" | "content";

function classify(key: string): Kind | null {
  if (IGNORED_KEYS.has(key)) return null;
  if (MEDIA_KEY.test(key)) return "media";
  return CONTENT_KEY.test(key) ? "content" : null;
}

function pushIds(out: Ref[], path: string, value: unknown): void {
  if (typeof value === "string" && value) out.push({ path, id: value });
  if (Array.isArray(value)) {
    value.forEach((v, i) => {
      if (typeof v === "string" && v) out.push({ path: `${path}.${i}`, id: v });
    });
  }
}

function walk(node: unknown, path: string, kind: Kind, out: Ref[]): void {
  if (Array.isArray(node)) {
    node.forEach((child, i) => walk(child, path ? `${path}.${i}` : String(i), kind, out));
    return;
  }
  if (!node || typeof node !== "object") return;
  for (const [key, value] of Object.entries(node)) {
    const childPath = path ? `${path}.${key}` : key;
    if (classify(key) === kind) pushIds(out, childPath, value);
    else walk(value, childPath, kind, out);
  }
}

export function collectRefs(payload: unknown, kind: Kind): Ref[] {
  const out: Ref[] = [];
  walk(payload, "", kind, out);
  return out;
}

export function uniqueIds(refs: Ref[]): string[] {
  return [...new Set(refs.map((r) => r.id))];
}
