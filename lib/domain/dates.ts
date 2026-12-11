import type { Day, Plan } from "./types.ts";

export const TIMEZONE = "America/New_York";

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const etFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The current day in America/New_York. The only place a real clock is read. */
export function todayET(now: Date): Day {
  const parts = Object.fromEntries(etFormat.formatToParts(now).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function toUTC(day: Day): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUTC(date: Date): Day {
  return date.toISOString().slice(0, 10);
}

export function isValidDay(value: string): boolean {
  return DAY_RE.test(value) && fromUTC(toUTC(value)) === value;
}

export function addDays(day: Day, n: number): Day {
  const d = toUTC(day);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUTC(d);
}

/** 0 = Monday … 6 = Sunday. */
export function dayOfWeek(day: Day): number {
  return (toUTC(day).getUTCDay() + 6) % 7;
}

export function isWeekend(day: Day): boolean {
  return dayOfWeek(day) >= 5;
}

export type PlanDay = { day: Day; week: number; dow: number };

/** Every day of the plan, start to end inclusive, with a 0-based week index. */
export function planDays(plan: Plan): PlanDay[] {
  const out: PlanDay[] = [];
  for (let day = plan.start, i = 0; day <= plan.end; day = addDays(day, 1), i++) {
    out.push({ day, week: Math.floor(i / 7), dow: dayOfWeek(day) });
  }
  return out;
}

/** 0-based week of the plan that holds this day, or -1 outside the plan. */
export function weekOf(day: Day, plan: Plan): number {
  if (day < plan.start || day > plan.end) return -1;
  const diff = Math.round((toUTC(day).getTime() - toUTC(plan.start).getTime()) / 86_400_000);
  return Math.floor(diff / 7);
}

/** "Dec 14" */
export function shortDate(day: Day): string {
  const d = toUTC(day);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/** "Mon, Dec 14" */
export function longDate(day: Day): string {
  return `${WEEKDAYS[dayOfWeek(day)]}, ${shortDate(day)}`;
}

const etClock = new Intl.DateTimeFormat("en-US", {
  timeZone: TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** The Eastern day and minutes after Eastern midnight at this instant. */
export function nowET(now: Date): { day: Day; minutes: number } {
  const p = Object.fromEntries(etClock.formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

/** Epoch ms of the midnight in New York that ends this day (handles daylight time). */
export function etMidnightAfter(day: Day): number {
  const next = addDays(day, 1);
  const [y, m, d] = next.split("-").map(Number);
  for (const offsetHours of [5, 4]) {
    const t = Date.UTC(y, m - 1, d, offsetHours);
    const et = nowET(new Date(t));
    if (et.day === next && et.minutes === 0) return t;
  }
  throw new Error(`No Eastern midnight found after ${day}`);
}
