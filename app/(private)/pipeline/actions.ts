"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { getDb } from "@/lib/db/client";
import { applications, companies, phase2Tasks } from "@/lib/db/schema";
import { todayET } from "@/lib/domain/dates";
import { moveStage, parseApplicationForm, RECRUITER_QUESTIONS, STAGES, type Stage } from "@/lib/domain/pipeline";
import type { FormState } from "../mocks/actions";

const fields = (form: FormData) =>
  Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : undefined]));

function refresh(id?: number) {
  revalidatePath("/pipeline");
  revalidatePath("/companies");
  if (id) revalidatePath(`/pipeline/${id}`);
}

const checkId = (id: number) => {
  if (!Number.isInteger(id) || id < 1) throw new Error("Bad id");
};

/** Add a card from the board: a company, optionally a role and source. Starts in Target. */
export async function addApplication(_prev: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const f = fields(form);
  const companyId = Number(f.companyId);
  if (!Number.isInteger(companyId) || companyId < 1) return { kind: "error", errors: { companyId: "Pick a company." } };
  await getDb()
    .insert(applications)
    .values({ companyId, role: (f.role ?? "").trim().slice(0, 160), source: (f.source ?? "").trim().slice(0, 160) });
  refresh();
  return { kind: "saved", at: Date.now() };
}

/** "Track" on the company list: a Target card, then straight to its page. */
export async function trackCompany(companyId: number) {
  await requireOwner();
  checkId(companyId);
  const [company] = await getDb().select({ id: companies.id }).from(companies).where(eq(companies.id, companyId));
  if (!company) throw new Error("No such company");
  const [row] = await getDb().insert(applications).values({ companyId }).returning({ id: applications.id });
  refresh();
  redirect(`/pipeline/${row.id}`);
}

export async function moveApplication(id: number, to: Stage) {
  await requireOwner();
  checkId(id);
  if (!STAGES.some((s) => s.id === to)) throw new Error("Bad stage");
  const today = todayET(new Date());
  await getDb().transaction(async (tx) => {
    const [app] = await tx
      .select({ stage: applications.stage, appliedOn: applications.appliedOn })
      .from(applications)
      .where(eq(applications.id, id))
      .for("update");
    if (!app) return;
    await tx
      .update(applications)
      .set({ ...moveStage(app, to, today), updatedAt: sql`now()` })
      .where(eq(applications.id, id));
  });
  refresh(id);
}

/** The detail page: fields plus the recruiter checklist (q_<key> ticks, n_<key> notes). */
export async function saveApplication(_prev: FormState, form: FormData): Promise<FormState> {
  await requireOwner();
  const f = fields(form);
  const id = Number(f.id);
  checkId(id);
  const parsed = parseApplicationForm(f);
  if (!parsed.ok) return { kind: "error", errors: parsed.errors };
  const recruiterAnswers = Object.fromEntries(
    RECRUITER_QUESTIONS.map((q) => [q.key, { done: f[`q_${q.key}`] === "on", note: (f[`n_${q.key}`] ?? "").trim().slice(0, 1000) }]),
  );
  const today = todayET(new Date());
  await getDb().transaction(async (tx) => {
    const [app] = await tx
      .select({ stage: applications.stage, appliedOn: applications.appliedOn })
      .from(applications)
      .where(eq(applications.id, id))
      .for("update");
    if (!app) return;
    // A typed date always wins. A blank date stays blank, unless this save also
    // moves the card out of Target, which dates it the same way the board does.
    const appliedOn =
      parsed.value.appliedOn ?? (parsed.value.stage !== app.stage ? moveStage({ ...app, appliedOn: null }, parsed.value.stage, today).appliedOn : null);
    await tx
      .update(applications)
      .set({ ...parsed.value, appliedOn, recruiterAnswers, updatedAt: sql`now()` })
      .where(eq(applications.id, id));
  });
  refresh(id);
  return { kind: "saved", at: Date.now() };
}

export async function deleteApplication(id: number) {
  await requireOwner();
  checkId(id);
  await getDb().delete(applications).where(eq(applications.id, id));
  refresh();
  redirect("/pipeline");
}

export async function setPhase2Task(id: string, done: boolean) {
  await requireOwner();
  if (typeof id !== "string" || id.length > 60) throw new Error("Bad task");
  await getDb()
    .update(phase2Tasks)
    .set({ doneOn: done ? todayET(new Date()) : null })
    .where(eq(phase2Tasks.id, id));
  revalidatePath("/pipeline");
}
