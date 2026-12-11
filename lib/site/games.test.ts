import { describe, expect, it } from "vitest";
import { GAMES, playLabel } from "./games.ts";

describe("GAMES", () => {
  it("has unique slugs and absolute https links", () => {
    const slugs = GAMES.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const g of GAMES) expect(g.url).toMatch(/^https:\/\//);
  });
});

describe("playLabel", () => {
  it("says when the link may open an app", () => {
    expect(playLabel({ name: "Wordle", app: "NYT Games" })).toBe("Play Wordle (opens the NYT Games app if installed)");
    expect(playLabel({ name: "Krillion", app: null })).toBe("Play Krillion");
  });
});
