import { describe, expect, it } from "vitest";
import { full, PLAN } from "./fixtures.ts";
import {
  checkinOpen,
  dueJobs,
  isCheckinFilled,
  nextProblem,
  parseTime,
  sundayOfWeek,
  weekSummary,
  type ReminderSettings,
} from "./reminders.ts";
import type { Attempt, PlanItem } from "./types.ts";

const SETTINGS: ReminderSettings = {
  remindersEnabled: true,
  reminderEmail: "me@example.com",
  eveningTime: "19:30",
  morningTime: "08:00",
  checkinTime: "18:00",
  partnerEnabled: false,
  partnerEmail: null,
  partnerTime: "20:00",
};
const at = (h: number, m = 0) => h * 60 + m;
const none = new Set<string>();
const kinds = (jobs: { kind: string }[]) => jobs.map((j) => j.kind);

describe("parseTime", () => {
  it("reads HH:MM as minutes after midnight", () => {
    expect(parseTime("19:30")).toBe(1170);
    expect(parseTime("08:00")).toBe(480);
    expect(parseTime("00:00")).toBe(0);
  });
  it("rejects anything else", () => {
    expect(parseTime("24:00")).toBeNull();
    expect(parseTime("7:30")).toBeNull();
    expect(parseTime("19:60")).toBeNull();
    expect(parseTime("")).toBeNull();
  });
});

describe("dueJobs: evening nudge", () => {
  const tue = "2026-12-15";
  it("fires on an unlogged planned weekday once the set time has passed", () => {
    expect(kinds(dueJobs({ day: tue, minutes: at(19, 30) }, SETTINGS, PLAN, {}, {}, none))).toEqual(["evening"]);
  });
  it("waits until the set time", () => {
    expect(dueJobs({ day: tue, minutes: at(19, 29) }, SETTINGS, PLAN, {}, {}, none)).toEqual([]);
  });
  it("stays quiet once today is logged", () => {
    expect(dueJobs({ day: tue, minutes: at(20) }, SETTINGS, PLAN, full(tue), {}, none)).toEqual([]);
  });
  it("stays quiet on weekends and on each of the four holidays", () => {
    for (const day of ["2026-12-19", "2026-12-20", "2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"]) {
      const jobs = dueJobs({ day, minutes: at(20) }, SETTINGS, PLAN, full("2026-12-23", "2026-12-30"), {}, none);
      expect(kinds(jobs)).not.toContain("evening");
    }
  });
  it("stays quiet outside the plan", () => {
    expect(dueJobs({ day: "2026-12-11", minutes: at(20) }, SETTINGS, PLAN, {}, {}, none)).toEqual([]);
    expect(dueJobs({ day: "2027-01-25", minutes: at(20) }, SETTINGS, PLAN, {}, {}, none)).toEqual([]);
  });
  it("sends at most once a day", () => {
    expect(dueJobs({ day: tue, minutes: at(21) }, SETTINGS, PLAN, {}, {}, new Set([`evening:${tue}`]))).toEqual([]);
  });
  it("needs reminders switched on and an address to send to", () => {
    const now = { day: tue, minutes: at(20) };
    expect(dueJobs(now, { ...SETTINGS, remindersEnabled: false }, PLAN, {}, {}, none)).toEqual([]);
    expect(dueJobs(now, { ...SETTINGS, reminderEmail: null }, PLAN, {}, {}, none)).toEqual([]);
  });
});

describe("dueJobs: morning after a miss", () => {
  it("fires the morning after a missed planned weekday", () => {
    const jobs = dueJobs({ day: "2026-12-16", minutes: at(8, 5) }, SETTINGS, PLAN, full("2026-12-14"), {}, none);
    expect(jobs).toEqual([{ kind: "morning_after", day: "2026-12-16", missedDay: "2026-12-15" }]);
  });
  it("fires on Saturday after a missed Friday", () => {
    const jobs = dueJobs({ day: "2026-12-19", minutes: at(9) }, SETTINGS, PLAN, {}, {}, none);
    expect(kinds(jobs)).toEqual(["morning_after"]);
  });
  it("does not fire after a weekend, a holiday or a logged day", () => {
    const logs = full("2026-12-18", "2026-12-23");
    for (const day of ["2026-12-21", "2026-12-26", "2026-12-19"]) {
      expect(kinds(dueJobs({ day, minutes: at(9) }, SETTINGS, PLAN, logs, {}, none))).not.toContain("morning_after");
    }
  });
  it("does not fire before the plan starts", () => {
    expect(dueJobs({ day: "2026-12-14", minutes: at(9) }, SETTINGS, PLAN, {}, {}, none)).toEqual([]);
  });
  it("does not fire once today is already logged", () => {
    expect(dueJobs({ day: "2026-12-16", minutes: at(9) }, SETTINGS, PLAN, full("2026-12-16"), {}, none)).toEqual([]);
  });
  it("is a morning email: nothing after noon", () => {
    expect(kinds(dueJobs({ day: "2026-12-16", minutes: at(12) }, SETTINGS, PLAN, {}, {}, none))).not.toContain(
      "morning_after",
    );
  });
});

describe("dueJobs: Sunday check-in and partner summary", () => {
  const sun = "2026-12-20";
  it("reminds on Sunday evening when the week's check-in is empty", () => {
    expect(dueJobs({ day: sun, minutes: at(18) }, SETTINGS, PLAN, {}, {}, none)).toEqual([
      { kind: "checkin", day: sun, week: 1 },
    ]);
  });
  it("skips the reminder once the check-in is filled", () => {
    const checkins = { 1: { wentWell: "Showed up", stuck: "", nextWeek: "" } };
    expect(dueJobs({ day: sun, minutes: at(18) }, SETTINGS, PLAN, {}, checkins, none)).toEqual([]);
  });
  it("sends the partner summary only when opted in with an address", () => {
    const now = { day: sun, minutes: at(20) };
    const on = { ...SETTINGS, partnerEnabled: true, partnerEmail: "friend@example.com" };
    expect(kinds(dueJobs(now, on, PLAN, {}, {}, none))).toEqual(["checkin", "partner"]);
    expect(kinds(dueJobs(now, { ...on, partnerEmail: null }, PLAN, {}, {}, none))).toEqual(["checkin"]);
    expect(kinds(dueJobs(now, { ...on, partnerEnabled: false }, PLAN, {}, {}, none))).toEqual(["checkin"]);
  });
  it("sends the partner summary even when the owner's reminders are off", () => {
    const now = { day: sun, minutes: at(20) };
    const s = { ...SETTINGS, remindersEnabled: false, partnerEnabled: true, partnerEmail: "friend@example.com" };
    expect(kinds(dueJobs(now, s, PLAN, {}, {}, none))).toEqual(["partner"]);
  });
  it("covers the last Sunday of the plan and nothing after", () => {
    expect(dueJobs({ day: "2027-01-24", minutes: at(18) }, SETTINGS, PLAN, {}, {}, none)).toEqual([
      { kind: "checkin", day: "2027-01-24", week: 6 },
    ]);
    expect(dueJobs({ day: "2027-01-31", minutes: at(18) }, SETTINGS, PLAN, {}, {}, none)).toEqual([]);
  });
});

describe("check-ins", () => {
  it("counts as filled once any of the three answers has text", () => {
    expect(isCheckinFilled(undefined)).toBe(false);
    expect(isCheckinFilled({ wentWell: " ", stuck: "", nextWeek: "" })).toBe(false);
    expect(isCheckinFilled({ wentWell: "", stuck: "Graphs", nextWeek: "" })).toBe(true);
  });
  it("finds each week's Sunday", () => {
    expect(sundayOfWeek(1, PLAN)).toBe("2026-12-20");
    expect(sundayOfWeek(6, PLAN)).toBe("2027-01-24");
  });
  it("is open from the week's Sunday until filled", () => {
    expect(checkinOpen(1, "2026-12-19", PLAN, undefined)).toBe(false);
    expect(checkinOpen(1, "2026-12-20", PLAN, undefined)).toBe(true);
    expect(checkinOpen(1, "2026-12-28", PLAN, undefined)).toBe(true);
    expect(checkinOpen(1, "2026-12-28", PLAN, { wentWell: "ok", stuck: "", nextWeek: "" })).toBe(false);
  });
});

const problem = (id: string, week: number, position: number): PlanItem => ({
  id,
  kind: "problem",
  week,
  position,
  title: id,
  difficulty: "M",
  url: `https://leetcode.com/problems/${id}/`,
});
const ITEMS = [problem("a", 1, 0), problem("b", 1, 1), problem("c", 2, 0)];
const attempt = (itemId: string, date: string, outcome: Attempt["outcome"], seq: number): Attempt => ({
  itemId,
  date,
  outcome,
  seq,
});

describe("nextProblem", () => {
  it("suggests the first problem not yet tried", () => {
    expect(nextProblem(ITEMS, [attempt("a", "2026-12-14", "solved", 1)], "2026-12-15")).toEqual({
      item: ITEMS[1],
      reason: "new",
    });
  });
  it("prefers a redo that is due", () => {
    const attempts = [attempt("a", "2026-12-14", "needed_help", 1)];
    expect(nextProblem(ITEMS, attempts, "2026-12-16")).toEqual({ item: ITEMS[0], reason: "redo" });
    expect(nextProblem(ITEMS, attempts, "2026-12-15")).toEqual({ item: ITEMS[1], reason: "new" });
  });
  it("returns null when everything is done", () => {
    const attempts = ITEMS.map((i, n) => attempt(i.id, "2026-12-14", "solved", n));
    expect(nextProblem(ITEMS, attempts, "2026-12-15")).toBeNull();
  });
});

describe("weekSummary", () => {
  it("counts the week's days shown up and problems worked, with phase totals", () => {
    const logs = full("2026-12-21", "2026-12-22", "2026-12-26", "2026-12-15");
    const attempts = [
      attempt("a", "2026-12-15", "solved", 1),
      attempt("b", "2026-12-21", "needed_help", 2),
      attempt("b", "2026-12-23", "resolved", 3),
      attempt("c", "2026-12-27", "solved", 4),
    ];
    const items = [...ITEMS, { ...problem("sd1", 1, 0), kind: "design" as const }];
    expect(weekSummary(2, PLAN, logs, items, attempts, ["sd1"])).toEqual({
      week: 2,
      from: "2026-12-21",
      to: "2026-12-27",
      shownUp: 3,
      planned: 3,
      problemsThisWeek: 2,
      problemsWorked: 3,
      problemsTotal: 3,
      designDone: 1,
      designTotal: 1,
    });
  });
});
