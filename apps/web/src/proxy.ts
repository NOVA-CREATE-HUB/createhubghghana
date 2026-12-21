import { NextResponse, type NextRequest } from "next/server";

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

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) return signInPage(request);
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const login = new URL("/admin/login", request.url);
  login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
