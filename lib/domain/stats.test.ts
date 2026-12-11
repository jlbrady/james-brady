import { describe, expect, it } from "vitest";
import { planDays } from "./dates.ts";
import { dayKind } from "./calendar.ts";
import { full, PLAN } from "./fixtures.ts";
import { stats, streak } from "./stats.ts";
import type { Attempt, PlanItem } from "./types.ts";

const WEEK1 = ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"];

describe("streak", () => {
  it("is 0 before the plan starts", () => {
    expect(streak("2026-12-10", {}, PLAN)).toBe(0);
  });
  it("is 0 on day one until today is logged, then 1", () => {
    expect(streak("2026-12-14", {}, PLAN)).toBe(0);
    expect(streak("2026-12-14", full("2026-12-14"), PLAN)).toBe(1);
  });
  it("is not broken by the weekend", () => {
    const logs = full(...WEEK1);
    expect(streak("2026-12-19", logs, PLAN)).toBe(5);
    expect(streak("2026-12-20", logs, PLAN)).toBe(5);
  });
  it("is not broken by an unlogged today", () => {
    expect(streak("2026-12-21", full(...WEEK1), PLAN)).toBe(5);
    expect(streak("2026-12-15", full("2026-12-14"), PLAN)).toBe(1);
  });
  it("does not count weekend logs as streak days", () => {
    expect(streak("2026-12-21", full(...WEEK1, "2026-12-19", "2026-12-20"), PLAN)).toBe(5);
  });
  it("counts a minimum session the same as a full one", () => {
    expect(streak("2026-12-15", { "2026-12-14": "min", "2026-12-15": "min" }, PLAN)).toBe(2);
  });
  it("stops at the first missed planned weekday", () => {
    const logs = full("2026-12-14", "2026-12-15", "2026-12-17", "2026-12-18");
    expect(streak("2026-12-18", logs, PLAN)).toBe(2);
  });
  it("is 0 the day after a miss until today is logged", () => {
    expect(streak("2026-12-22", full(...WEEK1), PLAN)).toBe(0);
  });
  it("bridges Christmas Eve, Christmas and the weekend", () => {
    const logs = full("2026-12-21", "2026-12-22", "2026-12-23");
    expect(streak("2026-12-24", logs, PLAN)).toBe(3);
    expect(streak("2026-12-28", logs, PLAN)).toBe(3);
    expect(streak("2026-12-28", { ...logs, ...full("2026-12-28") }, PLAN)).toBe(4);
  });
  it("bridges New Year's Eve, New Year's Day and the weekend", () => {
    const logs = full("2026-12-28", "2026-12-29", "2026-12-30");
    expect(streak("2027-01-04", logs, PLAN)).toBe(3);
  });
  it("runs the whole phase: 26 planned days", () => {
    const all = planDays(PLAN)
      .filter((d) => dayKind(d.day, PLAN) === "planned")
      .map((d) => d.day);
    const logs = full(...all);
    expect(streak("2027-01-24", logs, PLAN)).toBe(26);
    expect(streak("2027-02-01", logs, PLAN)).toBe(26);
  });
});

describe("stats", () => {
  const items: PlanItem[] = [
    { id: "two-sum", kind: "problem", week: 1, position: 0, title: "Two Sum", difficulty: "E", url: null },
    { id: "3sum", kind: "problem", week: 1, position: 1, title: "3Sum", difficulty: "M", url: null },
    { id: "valid-anagram", kind: "problem", week: 1, position: 2, title: "Valid Anagram", difficulty: "E", url: null },
    { id: "sd1", kind: "design", week: 1, position: 0, title: "Framework", difficulty: null, url: null },
    { id: "sd2", kind: "design", week: 1, position: 1, title: "Estimates", difficulty: null, url: null },
  ];
  const attempts: Attempt[] = [
    { itemId: "two-sum", date: "2026-12-14", outcome: "solved", seq: 1 },
    { itemId: "3sum", date: "2026-12-15", outcome: "needed_help", seq: 2 },
  ];

  it("counts days shown up against planned days so far, including today", () => {
    const logs = full("2026-12-14", "2026-12-16", "2026-12-19");
    const s = stats("2026-12-21", logs, PLAN, items, attempts, ["sd1"]);
    // planned so far: Mon-Fri of week 1 plus today (Mon 21) = 6
    expect(s.plannedSoFar).toBe(6);
    // weekend logs count as showing up
    expect(s.shownUp).toBe(3);
    expect(s.streak).toBe(0);
  });
  it("counts planned days so far across the holidays", () => {
    // week 1: 5, week 2: Mon-Wed 3 (Dec 24-25 off), plus Mon Dec 28 = 9
    expect(stats("2026-12-28", {}, PLAN, items, [], []).plannedSoFar).toBe(9);
  });
  it("is all zero before the plan starts", () => {
    const s = stats("2026-12-10", {}, PLAN, items, [], []);
    expect(s).toMatchObject({ streak: 0, shownUp: 0, plannedSoFar: 0 });
  });
  it("ignores logs after today", () => {
    const s = stats("2026-12-14", full("2026-12-14", "2026-12-15"), PLAN, items, [], []);
    expect(s.shownUp).toBe(1);
  });
  it("counts problems worked (any attempt) and design topics done", () => {
    const s = stats("2026-12-15", {}, PLAN, items, attempts, ["sd1"]);
    expect(s).toMatchObject({ problemsWorked: 2, problemsTotal: 3, designDone: 1, designTotal: 2 });
  });
});
