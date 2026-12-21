import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";

/**
 * Called by the API after publish/unpublish with `{ tags: string[] }`.
 * `expire: 0` means the very next visit renders fresh content, which is what
 * makes a CMS publish show up on the public site within seconds.
 */
function secretMatches(given: string | null): boolean {
  const expected = process.env.REVALIDATE_SECRET ?? "";
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const TAG_PATTERN = /^[a-z0-9_:\-/]{1,200}$/i;

export async function POST(request: Request) {
  if (!secretMatches(request.headers.get("x-revalidate-secret"))) {
    return Response.json({ error: { code: "UNAUTHORIZED", message: "Bad revalidation secret" } }, { status: 401 });
  }
  const body: unknown = await request.json().catch(() => null);
  const tags =
    body && typeof body === "object" && Array.isArray((body as { tags?: unknown }).tags)
      ? (body as { tags: unknown[] }).tags.filter((t): t is string => typeof t === "string" && TAG_PATTERN.test(t))
      : [];
  if (tags.length === 0 || tags.length > 50) {
    return Response.json({ error: { code: "VALIDATION", message: "Send 1 to 50 cache tags" } }, { status: 400 });
  }
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return Response.json({ revalidated: true, tags });
}
