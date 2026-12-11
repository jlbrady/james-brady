"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { settings } from "@/lib/db/schema";
import { parseGateForm, parseSettingsForm } from "@/lib/domain/settings";

export type SettingsState = { kind: "idle" } | { kind: "saved" } | { kind: "error"; errors: Record<string, string> };

export async function saveSettings(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  await requireOwner();
  const fields = Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : undefined]));
  const parsed = parseSettingsForm(fields);
  if (!parsed.ok) return { kind: "error", errors: parsed.errors };
  await getDb().update(settings).set(parsed.value).where(eq(settings.id, 1));
  revalidatePath("/", "layout");
  return { kind: "saved" };
}

/** The apply-gates section: thresholds plus the two checks only you can tick. */
export async function saveGateSettings(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  await requireOwner();
  const fields = Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : undefined]));
  const parsed = parseGateForm(fields);
  if (!parsed.ok) return { kind: "error", errors: parsed.errors };
  await getDb().update(settings).set(parsed.value).where(eq(settings.id, 1));
  revalidatePath("/", "layout");
  return { kind: "saved" };
}
