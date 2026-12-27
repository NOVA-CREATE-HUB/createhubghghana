import { draftMode, cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Turns on preview (Next draft mode) for a signed-in CMS user, then sends them
 * to the page. The API decides who is signed in; we only forward the cookie.
 *   /preview/enable?path=/programmes/chsset
 */
const API = process.env.API_INTERNAL_URL ?? "http://localhost:4000";

function safePath(raw: string | null): string {
  // Only same-site paths: "/x" yes, "//evil.com" or "https://…" no.
  return raw && raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("\\") ? raw : "/";
}

export async function GET(request: Request) {
  const path = safePath(new URL(request.url).searchParams.get("path"));
  const cookieHeader = (await cookies()).toString();
  const me = await fetch(`${API}/v1/auth/me`, { headers: { cookie: cookieHeader }, cache: "no-store" }).catch(() => null);
  if (!me?.ok) redirect(`/admin/login?next=${encodeURIComponent(path)}`);
  (await draftMode()).enable();
  redirect(path);
}
