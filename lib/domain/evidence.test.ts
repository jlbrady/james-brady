import { describe, expect, it } from "vitest";
import { PLAN } from "./fixtures.ts";
import {
  confidenceByWeek,
  designRounds,
  medianMinutesByWeek,
  mediumsUnder25,
  mockOverall,
  redoRate,
  RUBRIC,
  storiesReady,
} from "./evidence.ts";
import type { Attempt, PlanItem } from "./types.ts";

const p = (id: string, difficulty: "E" | "M"): PlanItem => ({
  id,
  kind: "problem",
  week: 1,
  position: 0,
  title: id,
  difficulty,
  url: null,
});
const ITEMS = [p("e1", "E"), ...Array.from({ length: 12 }, (_, i) => p(`m${i}`, "M"))];
let seq = 0;
const at = (itemId: string, date: string, outcome: Attempt["outcome"], minutes: number | null = null): Attempt => ({
  itemId,
  date,
  outcome,
  seq: ++seq,
  minutes,
});

describe("mediumsUnder25", () => {
  it("counts the last 10 medium tries solved without help in 25 minutes or less", () => {
    const attempts = [
      at("m0", "2026-12-14", "solved", 20), // oldest: falls outside the last 10
      at("e1", "2026-12-14", "solved", 5), // easy: ignored
      ...Array.from({ length: 10 }, (_, i) =>
        at(`m${i + 1}`, "2026-12-15", i < 6 ? "solved" : i < 8 ? "needed_help" : "resolved", i === 9 ? 30 : 25),
      ),
    ];
    // last 10 mediums: 6 solved at 25 (hit), 2 needed help (miss), resolved at 25 (hit), resolved at 30 (miss)
    expect(mediumsUnder25(ITEMS, attempts)).toEqual({ hits: 7, tries: 10 });
  });
  it("does not count a try with no time recorded", () => {
    expect(mediumsUnder25(ITEMS, [at("m0", "2026-12-14", "solved")])).toEqual({ hits: 0, tries: 1 });
  });
  it("is 0 of 0 with no tries", () => {
    expect(mediumsUnder25(ITEMS, [])).toEqual({ hits: 0, tries: 0 });
  });
});

describe("medianMinutesByWeek", () => {
  it("takes the median of timed medium attempts in each plan week", () => {
    const attempts = [
      at("m0", "2026-12-14", "solved", 40),
      at("m1", "2026-12-15", "solved", 20),
      at("m2", "2026-12-16", "needed_help", 30),
      at("e1", "2026-12-16", "solved", 5),
      at("m3", "2026-12-22", "solved", 25),
      at("m4", "2026-12-23", "solved", 35),
      at("m5", "2026-12-29", "solved"),
    ];
    const weeks = medianMinutesByWeek(ITEMS, attempts, PLAN);
    expect(weeks).toHaveLength(6);
    expect(weeks[0]).toEqual({ week: 1, median: 30, count: 3 });
    expect(weeks[1]).toEqual({ week: 2, median: 30, count: 2 });
    expect(weeks[2]).toEqual({ week: 3, median: null, count: 0 });
  });
});

describe("redoRate", () => {
  it("is the share of needed-help problems later solved or re-solved", () => {
    const attempts = [
      at("m0", "2026-12-14", "needed_help"),
      at("m0", "2026-12-16", "resolved"),
      at("m1", "2026-12-14", "needed_help"),
      at("m2", "2026-12-14", "solved"),
      at("m2", "2026-12-18", "needed_help"),
      at("m3", "2026-12-14", "needed_help"),
      at("m3", "2026-12-17", "solved"),
    ];
    expect(redoRate(attempts)).toEqual({ resolved: 2, total: 4, pct: 50 });
  });
  it("has no rate before anything needed help", () => {
    expect(redoRate([at("m0", "2026-12-14", "solved")])).toEqual({ resolved: 0, total: 0, pct: null });
  });
});

describe("mocks", () => {
  it("has four rubric rows per round", () => {
    expect(RUBRIC.coding).toEqual(["Communication", "Problem solving", "Code quality", "Testing"]);
    expect(RUBRIC.design).toEqual(["Requirements", "High-level design", "Deep dive", "Tradeoffs"]);
    expect(RUBRIC.behavioral).toEqual(["Structure (STAR)", "Specifics", "Impact", "Reflection"]);
  });
  it("scores overall as the mean of the rows, to one decimal", () => {
    expect(mockOverall([3, 3, 4, 2])).toBe(3);
    expect(mockOverall([3, 4, 4, 4])).toBe(3.8);
    expect(mockOverall([1, 2, 2, 2])).toBe(1.8);
  });
  it("rejects incomplete or out-of-range scores", () => {
    expect(mockOverall([3, 3, 3])).toBeNull();
    expect(mockOverall([3, 3, 3, 5])).toBeNull();
    expect(mockOverall([3, 3, 0, 3])).toBeNull();
  });
  it("lists timed design rounds with their average", () => {
    const mocks = [
      { kind: "design" as const, date: "2027-01-05", overall: 2.5, source: "self" as const },
      { kind: "coding" as const, date: "2027-01-06", overall: 3.5, source: "self" as const },
      { kind: "design" as const, date: "2027-01-12", overall: 3.5, source: "peer" as const },
    ];
    expect(designRounds(mocks)).toEqual({ count: 2, average: 3, rounds: [mocks[0], mocks[2]] });
    expect(designRounds([])).toEqual({ count: 0, average: null, rounds: [] });
  });
});

describe("confidenceByWeek", () => {
  it("gives one point per week per area, null where not rated", () => {
    const series = confidenceByWeek({
      1: { wentWell: "", stuck: "", nextWeek: "", confCoding: 2, confDesign: 1, confBehavioral: null },
      3: { wentWell: "", stuck: "", nextWeek: "", confCoding: 3, confDesign: 2, confBehavioral: 4 },
    });
    expect(series.coding).toEqual([2, null, 3, null, null, null]);
    expect(series.design).toEqual([1, null, 2, null, null, null]);
    expect(series.behavioral).toEqual([null, null, 4, null, null, null]);
  });
});

describe("storiesReady", () => {
  it("counts ready stories and spots the time-away story", () => {
    expect(
      storiesReady([
        { ready: true, timeAway: false },
        { ready: true, timeAway: true },
        { ready: false, timeAway: false },
      ]),
    ).toEqual({ ready: 2, timeAwayReady: true });
    expect(storiesReady([{ ready: false, timeAway: true }])).toEqual({ ready: 0, timeAwayReady: false });
  });
});
