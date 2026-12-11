"use client";

import { useActionState, useOptimistic, useTransition } from "react";
import type { FormState } from "@/app/(private)/mocks/actions";
import { addApplication, moveApplication, setPhase2Task } from "@/app/(private)/pipeline/actions";
import { STAGES, type Stage } from "@/lib/domain/pipeline";
import { Field, inputClass, SaveRow } from "./form-bits";

/** Moves a card as soon as a new stage is picked. */
export function StageSelect({ id, stage, label }: { id: number; stage: Stage; label: string }) {
  const [pending, start] = useTransition();
  const [shown, setShown] = useOptimistic(stage);
  return (
    <label className="block text-sm">
      <span className="sr-only">Stage for {label}</span>
      <select
        value={shown}
        disabled={pending}
        onChange={(e) => {
          const to = e.target.value as Stage;
          start(async () => {
            setShown(to);
            await moveApplication(id, to);
          });
        }}
        className="w-full rounded-lg border-[1.5px] border-line bg-bg px-2 py-1.5 text-ink"
      >
        {STAGES.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Phase2Checklist({ tasks }: { tasks: { id: string; title: string; note: string; doneOn: string | null }[] }) {
  const [pending, start] = useTransition();
  const [shown, setDone] = useOptimistic(tasks, (list, [id, done]: [string, boolean]) =>
    list.map((t) => (t.id === id ? { ...t, doneOn: done ? "now" : null } : t)),
  );
  return (
    <ul className="grid gap-1" aria-busy={pending}>
      {shown.map((t) => (
        <li key={t.id}>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
            <input
              type="checkbox"
              checked={t.doneOn !== null}
              onChange={(e) => {
                const done = e.target.checked;
                start(async () => {
                  setDone([t.id, done]);
                  await setPhase2Task(t.id, done);
                });
              }}
              className="mt-0.5 size-5 flex-none accent-[#4fc1c6]"
            />
            <span>
              <span className={t.doneOn ? "text-mut line-through" : ""}>{t.title}</span>
              {t.note && <span className="block text-sm text-mut">{t.note}</span>}
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}

export function AddApplicationForm({ companies }: { companies: { id: number; name: string; tier: string }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addApplication, { kind: "idle" });
  return (
    <form action={action} key={state.kind === "saved" ? state.at : "form"} className="grid gap-3">
      <div className="grid grid-cols-3 gap-3 max-[700px]:grid-cols-1">
        <Field label="Company" error={state.kind === "error" ? state.errors.companyId : undefined}>
          <select name="companyId" required defaultValue="" className={inputClass}>
            <option value="" disabled>
              Pick one
            </option>
            {(["A", "B", "C"] as const).map((tier) => (
              <optgroup key={tier} label={`Tier ${tier}`}>
                {companies
                  .filter((c) => c.tier === tier)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </Field>
        <Field label="Role">
          <input name="role" maxLength={160} placeholder="Senior Software Engineer" className={inputClass} />
        </Field>
        <Field label="Found through">
          <input name="source" maxLength={160} placeholder="Careers page, HN, referral" className={inputClass} />
        </Field>
      </div>
      <SaveRow pending={pending} label="Add to Target" status={state.kind === "saved" ? "Added" : ""} />
    </form>
  );
}
