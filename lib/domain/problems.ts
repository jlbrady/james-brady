import { addDays } from "./dates.ts";
import type { Attempt, Day, Outcome, PlanItem } from "./types.ts";

export const REDO_AFTER_DAYS = 2;

export function redoDue(attemptedOn: Day): Day {
  return addDays(attemptedOn, REDO_AFTER_DAYS);
}

/** The latest attempt per item, by seq. */
export function latestAttempts(attempts: readonly Attempt[]): Map<string, Attempt> {
  const latest = new Map<string, Attempt>();
  for (const a of attempts) {
    const cur = latest.get(a.itemId);
    if (!cur || a.seq > cur.seq) latest.set(a.itemId, a);
  }
  return latest;
}

/** A problem's status is the outcome of its latest attempt. */
export function problemStatuses(attempts: readonly Attempt[]): Record<string, Outcome> {
  const out: Record<string, Outcome> = {};
  for (const [id, a] of latestAttempts(attempts)) out[id] = a.outcome;
  return out;
}

export type RedoEntry = { item: PlanItem; attemptedOn: Day; due: Day; isDue: boolean };

/** Problems whose latest attempt needed help, oldest due first. */
export function redoList(items: readonly PlanItem[], attempts: readonly Attempt[], today: Day): RedoEntry[] {
  const latest = latestAttempts(attempts);
  const entries: RedoEntry[] = [];
  for (const item of items) {
    const a = latest.get(item.id);
    if (!a || a.outcome !== "needed_help") continue;
    const due = redoDue(a.date);
    entries.push({ item, attemptedOn: a.date, due, isDue: due <= today });
  }
  return entries.sort(
    (x, y) => x.due.localeCompare(y.due) || x.item.week - y.item.week || x.item.position - y.item.position,
  );
}

export type ProblemAction = { add: Outcome } | "undo";

/**
 * What a button press does. Pressing the active button undoes the latest attempt,
 * so a mis-tap can be taken back without losing earlier history.
 * "Solved" on a re-solved problem is the active button too (it shows as "Re-solved").
 */
export function problemAction(current: Outcome | null, pressed: Outcome): ProblemAction {
  if (current === pressed) return "undo";
  if (pressed === "solved" && current === "resolved") return "undo";
  return { add: pressed };
}
