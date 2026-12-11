import { asc, eq } from "drizzle-orm";
import { PHASE1 } from "../domain/phase1.ts";
import type { Attempt, Checkin, Logs, Plan, PlanItem } from "../domain/types.ts";
import { getDb } from "./client.ts";
import { attempts, checkins, dayLogs, designDone, planItems, settings } from "./schema.ts";

export type TrackerData = {
  plan: Plan;
  items: PlanItem[];
  logs: Logs;
  attempts: Attempt[];
  designDone: string[];
  checkins: Record<number, Checkin>;
};

export type SettingsRow = typeof settings.$inferSelect;

export async function loadSettings(): Promise<SettingsRow | null> {
  const [row] = await getDb().select().from(settings).where(eq(settings.id, 1));
  return row ?? null;
}

export function planOf(s: SettingsRow | null): Plan {
  return s ? { start: s.startDate, end: s.endDate, holidays: s.holidays } : PHASE1;
}

/** Everything the one-page tracker needs, in plain serialisable shapes. */
export async function loadTracker(): Promise<TrackerData> {
  const db = getDb();
  const [itemRows, logRows, attemptRows, designRows, checkinRows, s] = await Promise.all([
    db.select().from(planItems).orderBy(asc(planItems.week), asc(planItems.position)),
    db.select({ date: dayLogs.date, kind: dayLogs.kind }).from(dayLogs),
    db
      .select({
        id: attempts.id,
        itemId: attempts.planItemId,
        date: attempts.date,
        outcome: attempts.outcome,
        minutes: attempts.minutes,
        outLoud: attempts.outLoud,
      })
      .from(attempts)
      .orderBy(asc(attempts.id)),
    db.select({ itemId: designDone.planItemId }).from(designDone),
    db.select().from(checkins),
    loadSettings(),
  ]);

  return {
    plan: planOf(s),
    items: itemRows,
    logs: Object.fromEntries(logRows.map((r) => [r.date, r.kind])),
    attempts: attemptRows.map(({ id, ...a }) => ({ ...a, seq: id })),
    designDone: designRows.map((r) => r.itemId),
    checkins: Object.fromEntries(
      checkinRows.map((c) => [
        c.week,
        {
          wentWell: c.wentWell,
          stuck: c.stuck,
          nextWeek: c.nextWeek,
          confCoding: c.confCoding,
          confDesign: c.confDesign,
          confBehavioral: c.confBehavioral,
        },
      ]),
    ),
  };
}
