import { describe, expect, it } from "vitest";
import { addDays, dayOfWeek, isValidDay, isWeekend, planDays, todayET, weekOf } from "./dates.ts";
import { PLAN } from "./fixtures.ts";

describe("todayET", () => {
  it("keeps 11:30pm Eastern on the same day (EST, UTC-5)", () => {
    expect(todayET(new Date("2026-12-15T04:30:00Z"))).toBe("2026-12-14");
  });
  it("rolls over at midnight Eastern", () => {
    expect(todayET(new Date("2026-12-15T05:00:00Z"))).toBe("2026-12-15");
  });
  it("follows daylight time (EDT, UTC-4)", () => {
    expect(todayET(new Date("2026-07-01T03:59:00Z"))).toBe("2026-06-30");
    expect(todayET(new Date("2026-07-01T04:00:00Z"))).toBe("2026-07-01");
  });
});

describe("day arithmetic", () => {
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-30", 2)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
  });
  it("numbers weekdays Monday 0 to Sunday 6", () => {
    expect(dayOfWeek("2026-12-14")).toBe(0);
    expect(dayOfWeek("2026-12-19")).toBe(5);
    expect(dayOfWeek("2026-12-20")).toBe(6);
    expect(dayOfWeek("2027-01-01")).toBe(4);
  });
  it("spots weekends", () => {
    expect(isWeekend("2026-12-19")).toBe(true);
    expect(isWeekend("2026-12-20")).toBe(true);
    expect(isWeekend("2026-12-21")).toBe(false);
  });
  it("validates day strings", () => {
    expect(isValidDay("2026-12-14")).toBe(true);
    expect(isValidDay("2026-02-31")).toBe(false);
    expect(isValidDay("2026-12-1")).toBe(false);
    expect(isValidDay("nope")).toBe(false);
  });
});

describe("planDays", () => {
  const days = planDays(PLAN);
  it("covers six full weeks", () => {
    expect(days).toHaveLength(42);
    expect(days[0]).toEqual({ day: "2026-12-14", week: 0, dow: 0 });
    expect(days[41]).toEqual({ day: "2027-01-24", week: 5, dow: 6 });
  });
  it("finds the week of a day", () => {
    expect(weekOf("2026-12-20", PLAN)).toBe(0);
    expect(weekOf("2026-12-28", PLAN)).toBe(2);
    expect(weekOf("2026-12-13", PLAN)).toBe(-1);
    expect(weekOf("2027-01-25", PLAN)).toBe(-1);
  });
});
