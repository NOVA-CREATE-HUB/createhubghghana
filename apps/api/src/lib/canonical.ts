/** JSON with object keys sorted, so values compare equal regardless of key order (jsonb reorders keys). */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) => {
    if (!v || typeof v !== "object" || Array.isArray(v)) return v;
    return Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1)));
  });
}

export const sameJson = (a: unknown, b: unknown) => canonicalJson(a) === canonicalJson(b);
