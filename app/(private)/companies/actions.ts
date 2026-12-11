"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { applications, companies } from "@/lib/db/schema";
import { parseCompanyForm } from "@/lib/domain/pipeline";
import type { FormState } from "../mocks/actions";

/** Create a company, or update it when the form carries an id. */
export async function saveCompany(_prev: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const f = Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : undefined]));
  const parsed = parseCompanyForm(f);
  if (!parsed.ok) return { kind: "error", errors: parsed.errors };
  const db = getDb();
  const id = Number(f.id);
  const [clash] = await db.select({ id: companies.id }).from(companies).where(eq(companies.name, parsed.value.name));
  if (clash && clash.id !== id) return { kind: "error", errors: { name: "That company is already on the list." } };
  if (f.id && Number.isInteger(id)) {
    await db.update(companies).set(parsed.value).where(eq(companies.id, id));
  } else {
    await db.insert(companies).values(parsed.value);
  }
  revalidatePath("/companies");
  revalidatePath("/pipeline");
  return { kind: "saved", at: Date.now() };
}

/** Only companies with no applications can be removed. */
export async function deleteCompany(id: number) {
  await requireOwner();
  if (!Number.isInteger(id)) throw new Error("Bad company");
  const db = getDb();
  const [used] = await db.select({ id: applications.id }).from(applications).where(eq(applications.companyId, id)).limit(1);
  if (used) return;
  await db.delete(companies).where(eq(companies.id, id));
  revalidatePath("/companies");
}
