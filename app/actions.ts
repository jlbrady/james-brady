"use server";

import { desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { attempts, checkins, dayLogs, designDone, planItems } from "@/lib/db/schema";
import { isValidDay, todayET } from "@/lib/domain/dates";
import { problemAction } from "@/lib/domain/problems";
import type { Checkin, Outcome } from "@/lib/domain/types";

const OUTCOMES: readonly Outcome[] = ["solved", "needed_help", "resolved"];

async function itemKind(id: string) {
  const [row] = await getDb().select({ kind: planItems.kind }).from(planItems).where(eq(planItems.id, id));
  return row?.kind ?? null;
}

/** Log a day as a full session or a minimum, or clear it. */
export async function logDay(date: string, kind: "full" | "min" | "clear") {
  await requireOwner();
  if (typeof date !== "string" || !isValidDay(date)) throw new Error("Bad date");
  const db = getDb();
  if (kind === "clear") {
    await db.delete(dayLogs).where(eq(dayLogs.date, date));
  } else if (kind === "full" || kind === "min") {
    await db
      .insert(dayLogs)
      .values({ date, kind })
      .onConflictDoUpdate({ target: dayLogs.date, set: { kind, updatedAt: sql`now()` } });
  } else {
    throw new Error("Bad kind");
  }
  revalidatePath("/");
}

/**
 * Press Solved, Needed help or Re-solved on a problem. Pressing the active button
 * removes the latest attempt (undo); anything else records a new attempt dated today ET.
 */
export async function markProblem(itemId: string, pressed: Outcome) {
  await requireOwner();
  if (!OUTCOMES.includes(pressed)) throw new Error("Bad outcome");
  if ((await itemKind(itemId)) !== "problem") throw new Error("Unknown problem");
  const db = getDb();
  await db.transaction(async (tx) => {
    const [latest] = await tx
      .select({ id: attempts.id, outcome: attempts.outcome })
      .from(attempts)
      .where(eq(attempts.planItemId, itemId))
      .orderBy(desc(attempts.id))
      .limit(1)
      .for("update");
    const action = problemAction(latest?.outcome ?? null, pressed);
    if (action === "undo") {
      if (latest) await tx.delete(attempts).where(eq(attempts.id, latest.id));
    } else {
      await tx.insert(attempts).values({ planItemId: itemId, outcome: action.add, date: todayET(new Date()) });
    }
  });
  revalidatePath("/");
}

/** Tick or untick a design topic. */
export async function setDesignDone(itemId: string, done: boolean) {
  await requireOwner();
  if ((await itemKind(itemId)) !== "design") throw new Error("Unknown design topic");
  const db = getDb();
  if (done) {
    await db
      .insert(designDone)
      .values({ planItemId: itemId, doneOn: todayET(new Date()) })
      .onConflictDoNothing();
  } else {
    await db.delete(designDone).where(eq(designDone.planItemId, itemId));
  }
  revalidatePath("/");
}

/** Save a week's structured Sunday check-in. */
export async function saveCheckin(week: number, c: Checkin) {
  await requireOwner();
  if (!Number.isInteger(week) || week < 1 || week > 6) throw new Error("Bad week");
  const str = (v: unknown) => (typeof v === "string" ? v.slice(0, 2000) : "");
  const rating = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 5 ? v : null);
  const value = {
    wentWell: str(c?.wentWell),
    stuck: str(c?.stuck),
    nextWeek: str(c?.nextWeek),
    confCoding: rating(c?.confCoding),
    confDesign: rating(c?.confDesign),
    confBehavioral: rating(c?.confBehavioral),
  };
  await getDb()
    .insert(checkins)
    .values({ week, ...value })
    .onConflictDoUpdate({ target: checkins.week, set: { ...value, updatedAt: sql`now()` } });
  revalidatePath("/");
}

/** Record how long an attempt took and whether it was talked through out loud. */
export async function updateAttempt(id: number, patch: { minutes?: number | null; outLoud?: boolean | null }) {
  await requireOwner();
  if (!Number.isInteger(id)) throw new Error("Bad attempt");
  const set: { minutes?: number | null; outLoud?: boolean | null } = {};
  if ("minutes" in patch) {
    const m = patch.minutes;
    if (m !== null && !(typeof m === "number" && Number.isInteger(m) && m >= 1 && m <= 600)) throw new Error("Bad minutes");
    set.minutes = m;
  }
  if ("outLoud" in patch) {
    if (patch.outLoud !== null && typeof patch.outLoud !== "boolean") throw new Error("Bad out loud");
    set.outLoud = patch.outLoud;
  }
  if (!Object.keys(set).length) return;
  await getDb().update(attempts).set(set).where(eq(attempts.id, id));
  revalidatePath("/");
}
