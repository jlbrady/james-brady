import { describe, expect, it } from "vitest";
import { PROJECTS, featuredProjects, type Project } from "./projects.ts";

const p = (slug: string, featured: boolean): Project => ({
  slug,
  name: slug,
  tagline: "",
  description: "",
  tech: [],
  links: {},
  status: "live",
  featured,
});

describe("featuredProjects", () => {
  it("keeps featured projects in file order, at most three", () => {
    const list = [p("a", true), p("b", false), p("c", true), p("d", true), p("e", true)];
    expect(featuredProjects(list).map((x) => x.slug)).toEqual(["a", "c", "d"]);
  });
});

describe("PROJECTS", () => {
  it("has unique slugs that work as URL fragments", () => {
    const slugs = PROJECTS.map((x) => x.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });

  it("uses absolute https links", () => {
    for (const { links } of PROJECTS) {
      const urls = [links.live, links.writeup, ...(links.repos ?? []).map((r) => r.url)].filter(Boolean);
      for (const url of urls) expect(url).toMatch(/^https:\/\//);
    }
  });

  it("labels every repo link", () => {
    for (const { links } of PROJECTS) for (const r of links.repos ?? []) expect(r.label.trim()).not.toBe("");
  });
});
