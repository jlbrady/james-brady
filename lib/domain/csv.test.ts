import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseCsv, parsePlanCsv } from "./csv.ts";

describe("parseCsv", () => {
  it("handles quoted fields with commas and escaped quotes", () => {
    expect(parseCsv('a,"b, c","say ""hi"""\n1,,3\n')).toEqual([
      ["a", "b, c", 'say "hi"'],
      ["1", "", "3"],
    ]);
  });
});

describe("parsePlanCsv on seed/plan.csv", () => {
  const items = parsePlanCsv(readFileSync("seed/plan.csv", "utf8"));
  const problems = items.filter((i) => i.kind === "problem");
  const design = items.filter((i) => i.kind === "design");

  it("has 58 problems and 14 design topics over six weeks", () => {
    expect(problems).toHaveLength(58);
    expect(design).toHaveLength(14);
    expect(new Set(items.map((i) => i.week))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
  });
  it("fills in the LeetCode URL for problems", () => {
    expect(problems[0]).toEqual({
      id: "contains-duplicate",
      kind: "problem",
      week: 1,
      position: 0,
      title: "Contains Duplicate",
      difficulty: "E",
      url: "https://leetcode.com/problems/contains-duplicate/",
    });
  });
  it("keeps quoted design titles and optional reading links", () => {
    const sd1 = design.find((d) => d.id === "sd1")!;
    expect(sd1.title).toBe(
      "Learn the delivery framework: requirements, entities, API, high-level design, deep dives",
    );
    expect(sd1.url).toBe("https://www.hellointerview.com/learn/system-design/in-a-hurry/delivery");
    expect(sd1.difficulty).toBeNull();
    expect(design.find((d) => d.id === "sd3")!.url).toBeNull();
  });
  it("numbers positions within each week and kind", () => {
    const w2 = problems.filter((p) => p.week === 2).map((p) => p.position);
    expect(w2).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(design.filter((d) => d.week === 2).map((d) => d.position)).toEqual([0, 1]);
  });
  it("has unique ids", () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
  });
});
