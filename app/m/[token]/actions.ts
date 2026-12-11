"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { linkSecret } from "@/lib/config";
import { getDb } from "@/lib/db/client";
import { dayLogs, magicLinks } from "@/lib/db/schema";
import { verifyLink } from "@/lib/domain/links";

export type OneTapResult =
  | { status: "logged" | "already_logged"; day: string }
  | { status: "used" | "expired" | "bad" };

/**
 * Use a one-tap email link: log a minimum for its day. The signed token is the
 * authorisation (no sign-in needed); the nonce row makes it single use.
 */
export async function redeemOneTapLink(token: string): Promise<OneTapResult> {
  const check = verifyLink(String(token), linkSecret(), Date.now());
  if (!check.ok) return { status: check.reason };
  const { d: day, n: nonce } = check.payload;
  const db = getDb();
  const [claimed] = await db
    .update(magicLinks)
    .set({ usedAt: new Date() })
    .where(and(eq(magicLinks.nonce, nonce), eq(magicLinks.day, day), isNull(magicLinks.usedAt)))
    .returning();
  if (!claimed) return { status: "used" };
  // Never downgrade a day already logged as a full session.
  const inserted = await db.insert(dayLogs).values({ date: day, kind: "min" }).onConflictDoNothing().returning();
  revalidatePath("/");
  return { status: inserted.length ? "logged" : "already_logged", day };
}
