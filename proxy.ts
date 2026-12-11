import { NextResponse, type NextProxy } from "next/server";
import { auth } from "@/lib/auth";
import { VIEW_COOKIE, authGuards, routeForHost } from "@/lib/routing";

// Auth.js handles a NextRequest passed straight in: this is the same call Next made when
// this file was `export { auth as proxy }`. The `authorized` callback in lib/auth.ts decides.
const guard = auth as unknown as NextProxy;

/**
 * Host routing first (lib/routing.ts), then auth for tracker paths exactly as before:
 * authGuards() skips what the old matcher skipped. The public site never reaches auth.
 */
export const proxy: NextProxy = (req, ev) => {
  const { pathname, search } = req.nextUrl;
  const host = req.headers.get("host") ?? req.nextUrl.host;
  const route = routeForHost(host, pathname, { search, viewCookie: req.cookies.get(VIEW_COOKIE)?.value });

  switch (route.kind) {
    case "tracker":
      return authGuards(pathname) ? guard(req, ev) : NextResponse.next();
    case "pass":
      return NextResponse.next();
    case "rewrite":
      return NextResponse.rewrite(new URL(route.pathname, req.url));
    case "redirect":
      return NextResponse.redirect(new URL(route.url, req.url), route.status);
    case "notFound":
      // Folders starting with _ are never routes, so this renders the 404 page.
      return NextResponse.rewrite(new URL("/_site-404", req.url));
    case "setView": {
      const res = NextResponse.redirect(new URL(route.location, req.url), 307);
      if (route.view === "site") res.cookies.set(VIEW_COOKIE, "site", { path: "/", httpOnly: true, sameSite: "lax" });
      else res.cookies.delete(VIEW_COOKIE);
      return res;
    }
  }
};

// Runs on everything but build assets: host routing needs /api/auth, /m, /u and the cron
// tick too, so the apex can send them to prep. Which of those auth guards is authGuards().
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
