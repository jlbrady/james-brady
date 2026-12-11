"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { stories } from "@/lib/db/schema";
import { parseStoryForm } from "@/lib/domain/forms";
import type { FormState } from "../mocks/actions";

/** Create a story, or update it when the form carries an id. */
export async function saveStory(_prev: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const f = Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : undefined]));
  const parsed = parseStoryForm(f);
  if (!parsed.ok) return { kind: "error", errors: parsed.errors };
  const id = Number(f.id);
  const db = getDb();
  if (f.id && Number.isInteger(id)) {
    await db.update(stories).set({ ...parsed.value, updatedAt: sql`now()` }).where(eq(stories.id, id));
  } else {
    await db.insert(stories).values(parsed.value);
  }
  revalidatePath("/stories");
  revalidatePath("/evidence");
  return { kind: "saved", at: Date.now() };
}

export async function deleteStory(id: number) {
  await requireOwner();
  if (!Number.isInteger(id)) throw new Error("Bad story");
  await getDb().delete(stories).where(eq(stories.id, id));
  revalidatePath("/stories");
  revalidatePath("/evidence");
}
