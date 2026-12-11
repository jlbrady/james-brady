import { isWeekend, planDays } from "./dates.ts";
import type { Day, Logs, Plan } from "./types.ts";

export type DayKind = "planned" | "weekend" | "holiday";
export type DayStatus = "full" | "min" | "holiday" | "weekend" | "missed" | "open";
export type Banner = "prestart" | "nudge" | "logged" | "done" | null;

export function dayKind(day: Day, plan: Plan): DayKind {
  if (plan.holidays[day]) return "holiday";
  if (isWeekend(day)) return "weekend";
  return "planned";
}

/**
 * A logged day shows its log. An unlogged weekend or holiday is never a miss.
 * An unlogged planned day is missed only once it is in the past; today stays open.
 */
export function dayStatus(day: Day, today: Day, logs: Logs, plan: Plan): DayStatus {
  const log = logs[day];
  if (log) return log;
  const kind = dayKind(day, plan);
  if (kind !== "planned") return kind;
  return day < today ? "missed" : "open";
}

/** The most recent planned day strictly before `today`, inside the plan. */
export function previousPlannedDay(today: Day, plan: Plan): Day | null {
  const before = planDays(plan).filter((d) => d.day < today && dayKind(d.day, plan) === "planned");
  return before.length ? before[before.length - 1].day : null;
}

export function banner(today: Day, logs: Logs, plan: Plan): Banner {
  if (today < plan.start) return "prestart";
  if (today > plan.end) return "done";
  if (logs[today]) return "logged";
  const prev = previousPlannedDay(today, plan);
  if (prev && !logs[prev]) return "nudge";
  return null;
}
