import { dayKind } from "./calendar.ts";
import { planDays } from "./dates.ts";
import { latestAttempts } from "./problems.ts";
import type { Attempt, Day, Logs, Plan, PlanItem } from "./types.ts";

/**
 * Count back from today over planned weekdays. Weekends, holidays and an unlogged
 * today are skipped; the first missed planned weekday stops the count.
 */
export function streak(today: Day, logs: Logs, plan: Plan): number {
  const days = planDays(plan);
  let count = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    const { day } = days[i];
    if (day > today || dayKind(day, plan) !== "planned") continue;
    if (logs[day]) {
      count++;
      continue;
    }
    if (day === today) continue;
    break;
  }
  return count;
}

export type Stats = {
  streak: number;
  shownUp: number;
  plannedSoFar: number;
  problemsWorked: number;
  problemsTotal: number;
  designDone: number;
  designTotal: number;
};

export function stats(
  today: Day,
  logs: Logs,
  plan: Plan,
  items: readonly PlanItem[],
  attempts: readonly Attempt[],
  designDone: readonly string[],
): Stats {
  const days = planDays(plan).filter((d) => d.day <= today);
  const problems = items.filter((i) => i.kind === "problem");
  const design = items.filter((i) => i.kind === "design");
  const latest = latestAttempts(attempts);
  const done = new Set(designDone);
  return {
    streak: streak(today, logs, plan),
    shownUp: days.filter((d) => logs[d.day]).length,
    plannedSoFar: days.filter((d) => dayKind(d.day, plan) === "planned").length,
    problemsWorked: problems.filter((p) => latest.has(p.id)).length,
    problemsTotal: problems.length,
    designDone: design.filter((d) => done.has(d.id)).length,
    designTotal: design.length,
  };
}
