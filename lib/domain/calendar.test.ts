import { describe, expect, it } from "vitest";
import { banner, dayKind, dayStatus } from "./calendar.ts";
import { planDays } from "./dates.ts";
import { full, PLAN } from "./fixtures.ts";

describe("dayKind", () => {
  it("has 26 planned weekdays: 30 weekdays less the four holidays", () => {
    const planned = planDays(PLAN).filter((d) => dayKind(d.day, PLAN) === "planned");
    expect(planned).toHaveLength(26);
  });
  it.each(["2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"])("treats %s as a holiday", (d) => {
    expect(dayKind(d, PLAN)).toBe("holiday");
  });
  it("treats Saturday and Sunday as weekend", () => {
    expect(dayKind("2026-12-19", PLAN)).toBe("weekend");
    expect(dayKind("2026-12-20", PLAN)).toBe("weekend");
  });
});

describe("dayStatus", () => {
  const today = "2026-12-22"; // Tuesday of week 2

  it("shows a logged day as its log, even on a weekend", () => {
    const logs = { "2026-12-15": "full", "2026-12-19": "min" } as const;
    expect(dayStatus("2026-12-15", today, logs, PLAN)).toBe("full");
    expect(dayStatus("2026-12-19", today, logs, PLAN)).toBe("min");
  });
  it("never calls an unlogged weekend missed", () => {
    expect(dayStatus("2026-12-19", today, {}, PLAN)).toBe("weekend");
    expect(dayStatus("2026-12-20", today, {}, PLAN)).toBe("weekend");
  });
  it.each(["2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"])(
    "never calls holiday %s missed, past or future",
    (d) => {
      expect(dayStatus(d, "2027-01-10", {}, PLAN)).toBe("holiday");
      expect(dayStatus(d, "2026-12-14", {}, PLAN)).toBe("holiday");
    },
  );
  it("marks a past planned weekday with no log as missed", () => {
    expect(dayStatus("2026-12-21", today, {}, PLAN)).toBe("missed");
  });
  it("leaves an unlogged today open, not missed", () => {
    expect(dayStatus(today, today, {}, PLAN)).toBe("open");
  });
  it("leaves future planned days open", () => {
    expect(dayStatus("2026-12-23", today, {}, PLAN)).toBe("open");
  });
});

describe("banner", () => {
  it("shows the pre-start note before Dec 14", () => {
    expect(banner("2026-12-10", {}, PLAN)).toBe("prestart");
    expect(banner("2026-12-13", {}, PLAN)).toBe("prestart");
  });
  it("shows phase done after Jan 24", () => {
    expect(banner("2027-01-25", {}, PLAN)).toBe("done");
  });
  it("shows nothing on the first day before logging", () => {
    expect(banner("2026-12-14", {}, PLAN)).toBeNull();
  });
  it("nudges after a missed weekday while today is unlogged", () => {
    expect(banner("2026-12-15", {}, PLAN)).toBe("nudge");
  });
  it("says logged once today is logged, even after a miss", () => {
    expect(banner("2026-12-15", full("2026-12-15"), PLAN)).toBe("logged");
  });
  it("does not nudge when the last planned day was logged", () => {
    expect(banner("2026-12-15", full("2026-12-14"), PLAN)).toBeNull();
  });
  it("looks back past a weekend to Friday", () => {
    expect(banner("2026-12-21", full("2026-12-17"), PLAN)).toBe("nudge");
    expect(banner("2026-12-21", full("2026-12-18"), PLAN)).toBeNull();
  });
  it("looks back past Christmas Eve, Christmas and the weekend to Wed Dec 23", () => {
    expect(banner("2026-12-28", full("2026-12-22"), PLAN)).toBe("nudge");
    expect(banner("2026-12-28", full("2026-12-23"), PLAN)).toBeNull();
  });
  it("looks back past New Year's Eve, New Year's Day and the weekend to Wed Dec 30", () => {
    expect(banner("2027-01-04", full("2026-12-29"), PLAN)).toBe("nudge");
    expect(banner("2027-01-04", full("2026-12-30"), PLAN)).toBeNull();
  });
});
