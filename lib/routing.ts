/**
 * Which pages a request gets, by host. Pure: proxy.ts turns the answer into a response.
 *
 * - jamesbrady.dev is the public site: pages under app/site/ served without the /site prefix.
 *   Tracker paths there redirect to prep with the same path and query.
 * - www.jamesbrady.dev redirects to the apex.
 * - prep.jamesbrady.dev is the tracker; /site/* is a 404 there.
 * - site.localhost is the public site in dev. Tracker paths are served in place: the dev
 *   server's request URL is always localhost, and Next makes a redirect to the request's own
 *   origin relative, so a redirect to localhost would land back on site.localhost.
 * - Any other host (localhost, previews on *.vercel.app, a LAN IP) is the tracker, unless
 *   `?view=site` has set the view cookie; `?view=tracker` clears it.
 */

export const APEX = "jamesbrady.dev";
export const PREP = "prep.jamesbrady.dev";
export const VIEW_COOKIE = "view";

/** Top-level tracker routes in app/. A test checks this against the folders. */
export const TRACKER_SEGMENTS = [
  "api",
  "m",
  "u",
  "mocks",
  "evidence",
  "stories",
  "pipeline",
  "companies",
  "settings",
  "import",
] as const;

export type View = "site" | "tracker";

export type Route =
  /** Carry on as the tracker always has: auth decides (see authGuards). */
  | { kind: "tracker" }
  /** Serve as is, with no auth: static assets, robots.txt and the cron tick. */
  | { kind: "pass" }
  | { kind: "rewrite"; pathname: string }
  /** `url` is absolute for another host, or a path on the same host. */
  | { kind: "redirect"; url: string; status: 307 | 308 }
  | { kind: "notFound" }
  /** Set (or clear) the view cookie, then redirect to `location`. */
  | { kind: "setView"; view: View; location: string };

type Options = { search?: string; viewCookie?: string };

const SITE_PREFIX = "/site";

function firstSegment(pathname: string): string {
  return pathname.split("/")[1] ?? "";
}

function isSitePath(pathname: string): boolean {
  return pathname === SITE_PREFIX || pathname.startsWith(`${SITE_PREFIX}/`);
}

/** "/site/projects" → "/projects", "/site" → "/". Other paths are unchanged. */
export function publicPath(pathname: string): string {
  return isSitePath(pathname) ? pathname.slice(SITE_PREFIX.length) || "/" : pathname;
}

function isAsset(pathname: string): boolean {
  return (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/__next") ||
    // Vercel's own endpoints, such as Web Analytics (/_vercel/insights/*).
    pathname.startsWith("/_vercel/") ||
    pathname === "/favicon.ico" ||
    // One robots.txt (app/robots.ts) for every host: nothing is crawled.
    pathname === "/robots.txt"
  );
}

function isCron(pathname: string): boolean {
  return pathname.startsWith("/api/cron/");
}

function isTrackerPath(pathname: string): boolean {
  return (TRACKER_SEGMENTS as readonly string[]).includes(firstSegment(pathname));
}

/**
 * The public site. `trackerOrigin` is where tracker paths go; null serves them in place
 * (site.localhost, or a preview host in site view).
 */
function site(pathname: string, search: string, trackerOrigin: string | null): Route {
  if (isAsset(pathname) || isCron(pathname)) return { kind: "pass" };
  if (isTrackerPath(pathname)) {
    return trackerOrigin ? { kind: "redirect", url: `${trackerOrigin}${pathname}${search}`, status: 307 } : { kind: "tracker" };
  }
  if (isSitePath(pathname)) return { kind: "redirect", url: `${publicPath(pathname)}${search}`, status: 308 };
  return { kind: "rewrite", pathname: pathname === "/" ? SITE_PREFIX : `${SITE_PREFIX}${pathname}` };
}

function tracker(pathname: string): Route {
  return isSitePath(pathname) ? { kind: "notFound" } : { kind: "tracker" };
}

function parseView(value: string | null | undefined): View | null {
  return value === "site" || value === "tracker" ? value : null;
}

export function routeForHost(host: string, pathname: string, { search = "", viewCookie }: Options = {}): Route {
  const name = host.toLowerCase().split(":")[0] ?? "";

  if (name === APEX) return site(pathname, search, `https://${PREP}`);
  if (name === `www.${APEX}`) return { kind: "redirect", url: `https://${APEX}${pathname}${search}`, status: 308 };
  if (name === PREP) return tracker(pathname);
  if (name === "site.localhost") return site(pathname, search, null);

  // Anything else: dev, previews, the vercel.app address. Tracker unless switched.
  const params = new URLSearchParams(search);
  const toggle = parseView(params.get(VIEW_COOKIE));
  if (toggle) {
    params.delete(VIEW_COOKIE);
    const rest = params.toString();
    return { kind: "setView", view: toggle, location: `${pathname}${rest ? `?${rest}` : ""}` };
  }
  return parseView(viewCookie) === "site" ? site(pathname, search, null) : tracker(pathname);
}

/**
 * Whether Auth.js guards a tracker path. Mirrors the matcher proxy.ts used before host
 * routing: auth routes, the cron tick (checks CRON_SECRET), one-tap links /m/* (the signed
 * token is the authorisation), the public page /u/* and static files were never guarded.
 * robots.txt is added so crawlers can read the disallow. /api/reading checks the owner in
 * each route instead, so the homepage carousel gets a JSON 401 rather than a sign-in redirect.
 */
export function authGuards(pathname: string): boolean {
  return /^\/(?!api\/auth|api\/cron\/|api\/reading(?:\/|$)|m\/|u\/|_next\/static|_next\/image|favicon\.ico|robots\.txt)/.test(
    pathname,
  );
}

/**
 * The Origin allowed to call the reading API with credentials, echoed back in
 * Access-Control-Allow-Origin, or null. The apex and prep over https, and local dev
 * (localhost, site.localhost) over http on any port.
 */
export function corsOrigin(origin: string | null): string | null {
  if (!origin) return null;
  if (origin === `https://${APEX}` || origin === `https://${PREP}`) return origin;
  return /^http:\/\/(?:site\.)?localhost(?::\d{1,5})?$/.test(origin) ? origin : null;
}

/**
 * Where the homepage carousel finds the reading API. On the apex, /api/* redirects to prep
 * and the session cookie lives on prep, so it calls prep directly (same site, so the Lax
 * cookie is sent). Everywhere else the API is on the same origin.
 */
export function readingApiBase(hostname: string): string {
  return hostname.toLowerCase() === APEX ? `https://${PREP}` : "";
}
