"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/(private)/mocks/actions";
import { saveApplication } from "@/app/(private)/pipeline/actions";
import { RECRUITER_QUESTIONS, STAGES, type RecruiterAnswers, type Stage } from "@/lib/domain/pipeline";
import { Field, inputClass, SaveRow, Section } from "./form-bits";

export type ApplicationInitial = {
  id: number;
  role: string;
  url: string;
  source: string;
  stage: Stage;
  appliedOn: string | null;
  nextStep: string;
  nextStepOn: string | null;
  recruiterAnswers: RecruiterAnswers;
  notes: string;
};

export function ApplicationForm({ initial }: { initial: ApplicationInitial }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveApplication, { kind: "idle" });
  const err = (k: string) => (state.kind === "error" ? state.errors[k] : undefined);
  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="id" value={initial.id} />
      <Section title="Application">
        <div className="grid grid-cols-2 gap-3 max-[600px]:grid-cols-1">
          <Field label="Role">
            <input name="role" defaultValue={initial.role} maxLength={160} className={inputClass} />
          </Field>
          <Field label="Stage" error={err("stage")}>
            <select name="stage" defaultValue={initial.stage} className={inputClass}>
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Applied on" hint="Filled in when the card leaves Target" error={err("appliedOn")}>
            <input name="appliedOn" type="date" defaultValue={initial.appliedOn ?? ""} className={inputClass} />
          </Field>
          <Field label="Found through">
            <input name="source" defaultValue={initial.source} maxLength={160} className={inputClass} />
          </Field>
          <Field label="Next step">
            <input name="nextStep" defaultValue={initial.nextStep} maxLength={300} placeholder="Recruiter screen" className={inputClass} />
          </Field>
          <Field label="Next step on" error={err("nextStepOn")}>
            <input name="nextStepOn" type="date" defaultValue={initial.nextStepOn ?? ""} className={inputClass} />
          </Field>
        </div>
        <Field label="Job posting" error={err("url")}>
          <input name="url" type="url" defaultValue={initial.url} placeholder="https://" className={inputClass} />
        </Field>
        <Field label="Notes">
          <textarea name="notes" rows={4} defaultValue={initial.notes} className={inputClass} />
        </Field>
      </Section>

      <Section title="Ask the recruiter">
        <p className="-mt-1 text-sm text-mut">Five questions about the interview format. Tick each once you have the answer.</p>
        {RECRUITER_QUESTIONS.map((q) => {
          const a = initial.recruiterAnswers[q.key];
          return (
            <div key={q.key} className="border-t border-line pt-2">
              <label className="flex min-h-11 cursor-pointer items-start gap-3">
                <input name={`q_${q.key}`} type="checkbox" defaultChecked={a?.done ?? false} className="mt-0.5 size-5 flex-none accent-[#4fc1c6]" />
                <span>{q.text}</span>
              </label>
              <label className="block pl-8">
                <span className="sr-only">Answer: {q.text}</span>
                <input name={`n_${q.key}`} defaultValue={a?.note ?? ""} maxLength={1000} placeholder="What they said" className={inputClass} />
              </label>
            </div>
          );
        })}
      </Section>

      <SaveRow
        pending={pending}
        label="Save"
        status={state.kind === "saved" ? "Saved" : state.kind === "error" ? "A few things need a look." : ""}
      />
    </form>
  );
}
