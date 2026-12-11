import { dayKind } from "./calendar.ts";
import { addDays, dayOfWeek, weekOf } from "./dates.ts";
import { latestAttempts, redoList } from "./problems.ts";
import type { Attempt, Day, Logs, Plan, PlanItem } from "./types.ts";

export type ReminderSettings = {
  remindersEnabled: boolean;
  reminderEmail: string | null;
  eveningTime: string;
  morningTime: string;
  checkinTime: string;
  partnerEnabled: boolean;
  partnerEmail: string | null;
  partnerTime: string;
};

export type CheckinText = { wentWell: string; stuck: string; nextWeek: string };

export type Job =
  | { kind: "evening"; day: Day }
  | { kind: "morning_after"; day: Day; missedDay: Day }
  | { kind: "checkin"; day: Day; week: number }
  | { kind: "partner"; day: Day; week: number };

export type JobKind = Job["kind"];

const NOON = 12 * 60;

/** "HH:MM" (24-hour) to minutes after midnight, or null. */
export function parseTime(value: string): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function isCheckinFilled(c: CheckinText | undefined): boolean {
  return !!c && [c.wentWell, c.stuck, c.nextWeek].some((s) => s.trim() !== "");
}

/** The Sunday that closes plan week `week` (1-based). */
export function sundayOfWeek(week: number, plan: Plan): Day {
  return addDays(plan.start, (week - 1) * 7 + 6);
}

/** A week's check-in is open from its Sunday until it has been filled. */
export function checkinOpen(week: number, today: Day, plan: Plan, c: CheckinText | undefined): boolean {
  return today >= sundayOfWeek(week, plan) && !isCheckinFilled(c);
}

const inPlan = (day: Day, plan: Plan) => day >= plan.start && day <= plan.end;

/**
 * Which emails are due right now. Called every hour by the cron tick; `sent` holds
 * "kind:day" keys already sent, so each email goes out at most once a day.
 */
export function dueJobs(
  now: { day: Day; minutes: number },
  s: ReminderSettings,
  plan: Plan,
  logs: Logs,
  checkins: Readonly<Record<number, CheckinText | undefined>>,
  sent: ReadonlySet<string>,
): Job[] {
  const { day, minutes } = now;
  const reached = (time: string) => {
    const t = parseTime(time);
    return t !== null && minutes >= t;
  };
  const owner = s.remindersEnabled && !!s.reminderEmail;
  const jobs: Job[] = [];

  if (owner && inPlan(day, plan) && dayKind(day, plan) === "planned" && !logs[day] && reached(s.eveningTime)) {
    jobs.push({ kind: "evening", day });
  }

  const yesterday = addDays(day, -1);
  if (
    owner &&
    inPlan(yesterday, plan) &&
    dayKind(yesterday, plan) === "planned" &&
    !logs[yesterday] &&
    !logs[day] &&
    reached(s.morningTime) &&
    minutes < NOON
  ) {
    jobs.push({ kind: "morning_after", day, missedDay: yesterday });
  }

  if (inPlan(day, plan) && dayOfWeek(day) === 6) {
    const week = weekOf(day, plan) + 1;
    if (owner && !isCheckinFilled(checkins[week]) && reached(s.checkinTime)) jobs.push({ kind: "checkin", day, week });
    if (s.partnerEnabled && s.partnerEmail && reached(s.partnerTime)) jobs.push({ kind: "partner", day, week });
  }

  return jobs.filter((j) => !sent.has(`${j.kind}:${j.day}`));
}

export type NextProblem = { item: PlanItem; reason: "redo" | "new" };

/** The smallest next step: a redo that is due, else the first problem not yet tried. */
export function nextProblem(items: readonly PlanItem[], attempts: readonly Attempt[], today: Day): NextProblem | null {
  const due = redoList(items, attempts, today).find((r) => r.isDue);
  if (due) return { item: due.item, reason: "redo" };
  const tried = latestAttempts(attempts);
  const item = items
    .filter((i) => i.kind === "problem")
    .sort((a, b) => a.week - b.week || a.position - b.position)
    .find((i) => !tried.has(i.id));
  return item ? { item, reason: "new" } : null;
}

export type WeekSummary = {
  week: number;
  from: Day;
  to: Day;
  shownUp: number;
  planned: number;
  problemsThisWeek: number;
  problemsWorked: number;
  problemsTotal: number;
  designDone: number;
  designTotal: number;
};

/** Counts for one plan week plus phase totals. Never includes notes or check-ins. */
export function weekSummary(
  week: number,
  plan: Plan,
  logs: Logs,
  items: readonly PlanItem[],
  attempts: readonly Attempt[],
  designDone: readonly string[],
): WeekSummary {
  const from = addDays(plan.start, (week - 1) * 7);
  const to = addDays(from, 6);
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const problems = items.filter((i) => i.kind === "problem");
  const problemIds = new Set(problems.map((p) => p.id));
  const design = items.filter((i) => i.kind === "design");
  const done = new Set(designDone);
  const worked = latestAttempts(attempts.filter((a) => problemIds.has(a.itemId)));
  const thisWeek = new Set(
    attempts.filter((a) => problemIds.has(a.itemId) && a.date >= from && a.date <= to).map((a) => a.itemId),
  );
  return {
    week,
    from,
    to,
    shownUp: days.filter((d) => logs[d]).length,
    planned: days.filter((d) => dayKind(d, plan) === "planned").length,
    problemsThisWeek: thisWeek.size,
    problemsWorked: worked.size,
    problemsTotal: problems.length,
    designDone: design.filter((d) => done.has(d.id)).length,
    designTotal: design.length,
  };
}
