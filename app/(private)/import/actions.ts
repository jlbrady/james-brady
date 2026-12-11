"use server";

import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { attempts, checkins, dayLogs, designDone, planItems } from "@/lib/db/schema";
import { todayET } from "@/lib/domain/dates";
import { parseTrackerJson } from "@/lib/domain/import";
import { problemStatuses } from "@/lib/domain/problems";

export type ImportState =
  | { kind: "idle" }
  | { kind: "error"; message: string }
  | {
      kind: "done";
      days: number;
      attempts: number;
      design: number;
      checkins: number;
      checkinsKept: number;
      skipped: string[];
    };

/**
 * Import the old artifact tracker's `{days, probs, sd, notes}`. Safe to run twice:
 * days take the imported value, a problem gets a new attempt only when its status
 * differs, design ticks are added if missing, and check-ins only fill empty weeks.
 */
export async function runImport(_prev: ImportState, form: FormData): Promise<ImportState> {
  await requireOwner();
  const input = form.get("json");
  if (typeof input !== "string" || !input.trim()) {
    return { kind: "error", message: "Paste the tracker's JSON or saved HTML first." };
  }

  const db = getDb();
  const items = await db.select({ id: planItems.id, kind: planItems.kind }).from(planItems);
  const parsed = parseTrackerJson(input, items, todayET(new Date()));
  if (!parsed.ok) return { kind: "error", message: parsed.error };

  const result = await db.transaction(async (tx) => {
    for (const d of parsed.days) {
      await tx
        .insert(dayLogs)
        .values(d)
        .onConflictDoUpdate({ target: dayLogs.date, set: { kind: d.kind, updatedAt: sql`now()` } });
    }

    const existing = await tx
      .select({ itemId: attempts.planItemId, date: attempts.date, outcome: attempts.outcome, seq: attempts.id })
      .from(attempts);
    const current = problemStatuses(existing);
    const newAttempts = parsed.attempts.filter((a) => current[a.itemId] !== a.outcome);
    if (newAttempts.length) {
      await tx.insert(attempts).values(newAttempts.map((a) => ({ planItemId: a.itemId, date: a.date, outcome: a.outcome })));
    }

    const design = parsed.design.length
      ? await tx
          .insert(designDone)
          .values(parsed.design.map((d) => ({ planItemId: d.itemId, doneOn: d.doneOn })))
          .onConflictDoNothing()
          .returning({ id: designDone.planItemId })
      : [];

    const written = parsed.checkins.length
      ? await tx
          .insert(checkins)
          .values(parsed.checkins.map((c) => ({ week: c.week, wentWell: c.text })))
          .onConflictDoUpdate({
            target: checkins.week,
            set: { wentWell: sql`excluded.went_well`, updatedAt: sql`now()` },
            setWhere: sql`${checkins.wentWell} = '' and ${checkins.stuck} = '' and ${checkins.nextWeek} = ''`,
          })
          .returning({ week: checkins.week })
      : [];

    return {
      days: parsed.days.length,
      attempts: newAttempts.length,
      design: design.length,
      checkins: written.length,
      checkinsKept: parsed.checkins.length - written.length,
    };
  });

  revalidatePath("/");
  return { kind: "done", ...result, skipped: parsed.skipped };
}
