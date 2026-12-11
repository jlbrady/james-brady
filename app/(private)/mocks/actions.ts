"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { mocks } from "@/lib/db/schema";
import { parseMockForm } from "@/lib/domain/forms";

export type FormState = { kind: "idle" } | { kind: "saved"; at: number } | { kind: "error"; errors: Record<string, string> };

const fields = (form: FormData) =>
  Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : undefined]));

export async function addMock(_prev: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const parsed = parseMockForm(fields(form));
  if (!parsed.ok) return { kind: "error", errors: parsed.errors };
  await getDb().insert(mocks).values(parsed.value);
  revalidatePath("/mocks");
  revalidatePath("/evidence");
  return { kind: "saved", at: Date.now() };
}

export async function deleteMock(id: number) {
  await requireOwner();
  if (!Number.isInteger(id)) throw new Error("Bad mock");
  await getDb().delete(mocks).where(eq(mocks.id, id));
  revalidatePath("/mocks");
  revalidatePath("/evidence");
}
