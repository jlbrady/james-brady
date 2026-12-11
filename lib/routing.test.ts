import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TRACKER_SEGMENTS, authGuards, corsOrigin, publicPath, readingApiBase, routeForHost } from "./routing.ts";

const APEX = "jamesbrady.dev";
const PREP = "prep.jamesbrady.dev";
const PREVIEW = "james-brady-git-public-site-jlbrady.vercel.app";

describe("routeForHost: jamesbrady.dev", () => {
  it("rewrites / and public pages under /site", () => {
    expect(routeForHost(APEX, "/")).toEqual({ kind: "rewrite", pathname: "/site" });
    expect(routeForHost(APEX, "/projects")).toEqual({ kind: "rewrite", pathname: "/site/projects" });
    expect(routeForHost(APEX, "/writing/first-post")).toEqual({ kind: "rewrite", pathname: "/site/writing/first-post" });
  });

  it("ignores the port and letter case of the host", () => {
    expect(routeForHost("JamesBrady.dev:443", "/")).toEqual({ kind: "rewrite", pathname: "/site" });
  });

  it("sends tracker paths to prep, keeping path and query", () => {
    expect(routeForHost(APEX, "/mocks", { search: "?day=2026-12-10" })).toEqual({
      kind: "redirect",
      url: "https://prep.jamesbrady.dev/mocks?day=2026-12-10",
      status: 307,
    });
    for (const p of ["/pipeline/12", "/settings", "/companies", "/evidence", "/stories", "/import", "/u/james", "/m/abc.def"]) {
      expect(routeForHost(APEX, p)).toEqual({ kind: "redirect", url: `https://prep.jamesbrady.dev${p}`, status: 307 });
    }
  });

  it("sends the sign-in flow to prep", () => {
    expect(routeForHost(APEX, "/api/auth/signin")).toMatchObject({ url: "https://prep.jamesbrady.dev/api/auth/signin" });
    expect(routeForHost(APEX, "/api/auth/callback/github", { search: "?code=x&state=y" })).toMatchObject({
      kind: "redirect",
      url: "https://prep.jamesbrady.dev/api/auth/callback/github?code=x&state=y",
    });
  });

  it("does not treat a public page that merely starts like a tracker path as the tracker", () => {
    expect(routeForHost(APEX, "/mocksville")).toEqual({ kind: "rewrite", pathname: "/site/mocksville" });
    expect(routeForHost(APEX, "/user")).toEqual({ kind: "rewrite", pathname: "/site/user" });
  });

  it("serves the cron tick in place: a cross-host redirect would drop the Authorization header", () => {
    expect(routeForHost(APEX, "/api/cron/tick/3")).toEqual({ kind: "pass" });
  });

  it("passes static assets, dev endpoints, Vercel's own paths and robots.txt through untouched", () => {
    for (const p of [
      "/_next/static/chunks/a.js",
      "/_next/image",
      "/favicon.ico",
      "/robots.txt",
      "/__nextjs_original-stack-frames",
      "/_vercel/insights/script.js",
      "/_vercel/insights/view",
    ]) {
      expect(routeForHost(APEX, p)).toEqual({ kind: "pass" });
    }
  });

  it("hides the /site prefix", () => {
    expect(routeForHost(APEX, "/site")).toEqual({ kind: "redirect", url: "/", status: 308 });
    expect(routeForHost(APEX, "/site/projects", { search: "?a=1" })).toEqual({ kind: "redirect", url: "/projects?a=1", status: 308 });
    expect(routeForHost(APEX, "/sitemap.xml")).toEqual({ kind: "rewrite", pathname: "/site/sitemap.xml" });
  });

  it("ignores the view toggle", () => {
    expect(routeForHost(APEX, "/", { search: "?view=tracker", viewCookie: "tracker" })).toEqual({ kind: "rewrite", pathname: "/site" });
  });
});

describe("routeForHost: www", () => {
  it("permanently redirects to the apex with path and query", () => {
    expect(routeForHost("www.jamesbrady.dev", "/projects", { search: "?x=1" })).toEqual({
      kind: "redirect",
      url: "https://jamesbrady.dev/projects?x=1",
      status: 308,
    });
    expect(routeForHost("www.jamesbrady.dev", "/mocks")).toMatchObject({ url: "https://jamesbrady.dev/mocks", status: 308 });
  });
});

describe("routeForHost: prep.jamesbrady.dev", () => {
  it("leaves every tracker path to the tracker", () => {
    for (const p of ["/", "/mocks", "/api/auth/signin", "/api/cron/tick/3", "/u/james", "/m/abc", "/robots.txt", "/_next/static/a.js"]) {
      expect(routeForHost(PREP, p)).toEqual({ kind: "tracker" });
    }
  });

  it("hides the public site", () => {
    expect(routeForHost(PREP, "/site")).toEqual({ kind: "notFound" });
    expect(routeForHost(PREP, "/site/projects")).toEqual({ kind: "notFound" });
    expect(routeForHost(PREP, "/sitemap.xml")).toEqual({ kind: "tracker" });
  });

  it("ignores the view toggle", () => {
    expect(routeForHost(PREP, "/", { search: "?view=site", viewCookie: "site" })).toEqual({ kind: "tracker" });
  });
});

describe("routeForHost: local dev", () => {
  it("serves the tracker on localhost", () => {
    expect(routeForHost("localhost:3000", "/")).toEqual({ kind: "tracker" });
    expect(routeForHost("localhost:3000", "/site/projects")).toEqual({ kind: "notFound" });
  });

  it("serves the public site on site.localhost", () => {
    expect(routeForHost("site.localhost:3000", "/")).toEqual({ kind: "rewrite", pathname: "/site" });
    expect(routeForHost("site.localhost:3000", "/projects")).toEqual({ kind: "rewrite", pathname: "/site/projects" });
    expect(routeForHost("site.localhost:3000", "/site/projects")).toEqual({ kind: "redirect", url: "/projects", status: 308 });
    expect(routeForHost("site.localhost:3000", "/api/cron/tick/3")).toEqual({ kind: "pass" });
  });

  it("keeps tracker paths in place on site.localhost: in dev Next turns a redirect to localhost into a relative one", () => {
    expect(routeForHost("site.localhost:3000", "/settings", { search: "?a=b" })).toEqual({ kind: "tracker" });
  });
});

describe("routeForHost: previews and other hosts", () => {
  it("serves the tracker by default", () => {
    expect(routeForHost(PREVIEW, "/")).toEqual({ kind: "tracker" });
    expect(routeForHost(PREVIEW, "/site")).toEqual({ kind: "notFound" });
    expect(routeForHost("192.168.1.20:3000", "/")).toEqual({ kind: "tracker" });
  });

  it("switches to the public site with ?view=site, keeping the rest of the query", () => {
    expect(routeForHost(PREVIEW, "/projects", { search: "?view=site&a=1" })).toEqual({
      kind: "setView",
      view: "site",
      location: "/projects?a=1",
    });
    expect(routeForHost(PREVIEW, "/", { search: "?view=tracker", viewCookie: "site" })).toEqual({
      kind: "setView",
      view: "tracker",
      location: "/",
    });
    expect(routeForHost("localhost:3000", "/", { search: "?view=site" })).toMatchObject({ kind: "setView", view: "site" });
  });

  it("ignores unknown view values", () => {
    expect(routeForHost(PREVIEW, "/", { search: "?view=nope" })).toEqual({ kind: "tracker" });
  });

  it("in site view, serves public pages and keeps tracker paths in place", () => {
    const site = { viewCookie: "site" };
    expect(routeForHost(PREVIEW, "/", site)).toEqual({ kind: "rewrite", pathname: "/site" });
    expect(routeForHost(PREVIEW, "/projects", site)).toEqual({ kind: "rewrite", pathname: "/site/projects" });
    expect(routeForHost(PREVIEW, "/mocks", site)).toEqual({ kind: "tracker" });
    expect(routeForHost(PREVIEW, "/api/auth/signin", site)).toEqual({ kind: "tracker" });
    expect(routeForHost(PREVIEW, "/api/cron/tick/3", site)).toEqual({ kind: "pass" });
    expect(routeForHost(PREVIEW, "/site/projects", site)).toEqual({ kind: "redirect", url: "/projects", status: 308 });
    expect(routeForHost(PREVIEW, "/_next/static/a.js", site)).toEqual({ kind: "pass" });
  });
});

describe("authGuards", () => {
  it("guards every private page, as the old matcher did", () => {
    for (const p of ["/", "/mocks", "/pipeline/3", "/settings", "/import", "/api/other", "/m", "/u", "/site"]) {
      expect(authGuards(p)).toBe(true);
    }
  });

  it("skips what the old matcher skipped", () => {
    for (const p of ["/api/auth/signin", "/api/cron/tick/3", "/m/token", "/u/james", "/_next/static/a.js", "/_next/image", "/favicon.ico"]) {
      expect(authGuards(p)).toBe(false);
    }
  });

  it("lets crawlers read robots.txt", () => {
    expect(authGuards("/robots.txt")).toBe(false);
  });

  it("leaves the reading API to check the owner itself, so it can answer 401 instead of redirecting", () => {
    for (const p of ["/api/reading", "/api/reading/click/3", "/api/reading/dismiss/3"]) expect(authGuards(p)).toBe(false);
    expect(authGuards("/api/readings")).toBe(true);
    expect(authGuards("/api/readingx/1")).toBe(true);
  });
});

describe("publicPath", () => {
  it("drops the /site prefix so server and browser agree", () => {
    expect(publicPath("/site")).toBe("/");
    expect(publicPath("/site/projects")).toBe("/projects");
    expect(publicPath("/projects")).toBe("/projects");
    expect(publicPath("/")).toBe("/");
    expect(publicPath("/sitemap.xml")).toBe("/sitemap.xml");
  });
});

describe("TRACKER_SEGMENTS", () => {
  it("lists every top-level tracker route, so none falls through to the public site", () => {
    const app = join(import.meta.dirname, "..", "app");
    const dirs = (path: string) =>
      readdirSync(path, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name);
    const segments = dirs(app).flatMap((d) => (d.startsWith("(") ? dirs(join(app, d)) : [d]));
    const tracker = segments.filter((s) => s !== "site" && !s.startsWith("_") && !s.includes("."));
    expect([...tracker].sort()).toEqual([...TRACKER_SEGMENTS].sort());
  });
});

describe("corsOrigin", () => {
  it("allows the apex, prep and local dev on any port", () => {
    for (const o of [
      "https://jamesbrady.dev",
      "https://prep.jamesbrady.dev",
      "http://site.localhost:3000",
      "http://site.localhost",
      "http://localhost:3001",
      "http://localhost",
    ]) {
      expect(corsOrigin(o)).toBe(o);
    }
  });

  it("refuses everything else", () => {
    for (const o of [
      null,
      "",
      "null",
      "http://jamesbrady.dev",
      "https://www.jamesbrady.dev",
      "https://jamesbrady.dev.evil.com",
      "https://evil.com",
      "https://localhost:3000",
      "http://localhost.evil.com",
      "http://site.localhost:abc",
      "http://evil.site.localhost:3000",
      "https://jamesbrady.dev/path",
    ]) {
      expect(corsOrigin(o)).toBeNull();
    }
  });
});

describe("readingApiBase", () => {
  it("calls prep from the apex, where /api/* would redirect", () => {
    expect(readingApiBase("jamesbrady.dev")).toBe("https://prep.jamesbrady.dev");
  });

  it("stays on the same origin everywhere else", () => {
    for (const h of ["prep.jamesbrady.dev", "site.localhost", "localhost", "james-brady-git-x.vercel.app"]) expect(readingApiBase(h)).toBe("");
  });
});
