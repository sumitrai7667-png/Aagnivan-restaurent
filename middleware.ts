import { NextResponse, type NextRequest } from "next/server";

const CSRF_COOKIE = "ag_csrf";

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const session = req.cookies.get("ag_session")?.value;

  // Gate private areas early. The authoritative role check happens server-side
  // in the layout / route handler against the database.
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    if (!session) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
  }
  if (pathname.startsWith("/account") && !session) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  const res = NextResponse.next();
  let token = req.cookies.get(CSRF_COOKIE)?.value;
  if (!token) {
    token = crypto.randomUUID().replace(/-/g, "");
    res.cookies.set(CSRF_COOKIE, token, {
      httpOnly: false, // must be readable by the fetch client to echo it back
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }
  // NOTE: the token must NOT be echoed as a response header — Next.js forwards
  // response headers set here into the request, which would defeat the check.
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons|images|sw.js|api/webhooks).*)"],
};
