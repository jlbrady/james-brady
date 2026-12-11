import { asc } from "drizzle-orm";
import { PHASE1 } from "../domain/phase1.ts";
import type { Attempt, Logs, Plan, PlanItem } from "../domain/types.ts";
import { getDb } from "./client.ts";
import { attempts, checkins, dayLogs, designDone, planItems, settings } from "./schema.ts";

export type TrackerData = {
  plan: Plan;
  items: PlanItem[];
  logs: Logs;
  attempts: Attempt[];
  designDone: string[];
  checkins: Record<number, string>;
};

/** Everything the one-page tracker needs, in plain serialisable shapes. */
export async function loadTracker(): Promise<TrackerData> {
  const db = getDb();
  const [itemRows, logRows, attemptRows, designRows, checkinRows, settingsRows] = await Promise.all([
    db.select().from(planItems).orderBy(asc(planItems.week), asc(planItems.position)),
    db.select({ date: dayLogs.date, kind: dayLogs.kind }).from(dayLogs),
    db
      .select({ id: attempts.id, itemId: attempts.planItemId, date: attempts.date, outcome: attempts.outcome })
      .from(attempts)
      .orderBy(asc(attempts.id)),
    db.select({ itemId: designDone.planItemId }).from(designDone),
    db.select({ week: checkins.week, text: checkins.text }).from(checkins),
    db.select().from(settings).limit(1),
  ]);

  const s = settingsRows[0];
  return {
    plan: s ? { start: s.startDate, end: s.endDate, holidays: s.holidays } : PHASE1,
    items: itemRows,
    logs: Object.fromEntries(logRows.map((r) => [r.date, r.kind])),
    attempts: attemptRows.map((a) => ({ itemId: a.itemId, date: a.date, outcome: a.outcome, seq: a.id })),
    designDone: designRows.map((r) => r.itemId),
    checkins: Object.fromEntries(checkinRows.map((r) => [r.week, r.text])),
  };
}
