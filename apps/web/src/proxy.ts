import { NextResponse, type NextRequest } from "next/server";
import { NOT_FOUND_PATH, pageExists } from "@/lib/site-paths";

/**
 * Convenience only: visitors without a session cookie who open a CMS page are
 * sent to the sign-in screen. The API is the security boundary; it checks the
 * session and role on every request, so a forged cookie gets nothing.
 */
const SESSION_COOKIE = "chg_session";
/**
 * Readable hint for the sign-in screen: "there is a session cookie, check it".
 * The session cookie itself is httpOnly, and asking the API without one only
 * produces a 401 in the browser console.
 */
const SESSION_HINT_COOKIE = "chg_has_session";

function signInPage(request: NextRequest) {
  const response = NextResponse.next();
  if (request.cookies.has(SESSION_COOKIE)) {
    response.cookies.set(SESSION_HINT_COOKIE, "1", { path: "/admin/login", maxAge: 60, sameSite: "lax" });
  } else {
    response.cookies.delete({ name: SESSION_HINT_COOKIE, path: "/admin/login" });
  }
  return response;
}

/** Draft mode (CMS preview) can show items that aren't published yet. */
const DRAFT_MODE_COOKIE = "__prerender_bypass";

/**
 * Public pages: send addresses that don't exist to the not-found route, which
 * is built as a real 404. Deciding here, before rendering starts, is what makes
 * the status 404: once a page starts streaming, Next has already sent 200.
 */
async function publicPage(request: NextRequest) {
  if (request.cookies.has(DRAFT_MODE_COOKIE)) return NextResponse.next();
  const exists = await pageExists(request.nextUrl.pathname);
  if (exists !== false) return NextResponse.next();
  return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url), { status: 404 });
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname !== "/admin" && !pathname.startsWith("/admin/")) return publicPage(request);
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) return signInPage(request);
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const login = new URL("/admin/login", request.url);
  login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    // Public pages: everything except Next's files, route handlers, preview, the publish hook and static files.
    "/((?!_next/|api/|admin|preview/|hooks/|v6/|brand/|.*\\.).*)",
  ],
};
