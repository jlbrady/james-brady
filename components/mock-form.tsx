"use client";

import { useActionState, useState } from "react";
import { addMock, type FormState } from "@/app/(private)/mocks/actions";
import { RUBRIC, type MockKind } from "@/lib/domain/evidence";
import { Field, inputClass, SaveRow } from "./form-bits";

const SOURCES = [
  ["self", "Myself, timed"],
  ["peer", "A peer"],
  ["interviewing.io", "interviewing.io"],
  ["formation", "Formation"],
  ["other", "Someone else"],
] as const;

export function MockForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addMock, { kind: "idle" });
  const [kind, setKind] = useState<MockKind>("coding");
  const err = (k: string) => (state.kind === "error" ? state.errors[k] : undefined);

  return (
    <form action={action} key={state.kind === "saved" ? state.at : "form"} className="card grid gap-3">
      <h2 className="font-display text-[22px] tracking-tight">Log a round</h2>
      <div className="grid grid-cols-2 gap-3 max-[520px]:grid-cols-1">
        <Field label="Date" error={err("date")}>
          <input name="date" type="date" required defaultValue={today} className={inputClass} />
        </Field>
        <Field label="Minutes" error={err("durationMin")}>
          <input name="durationMin" type="number" inputMode="numeric" min={1} max={600} placeholder="45" className={inputClass} />
        </Field>
        <Field label="Round" error={err("kind")}>
          <select name="kind" value={kind} onChange={(e) => setKind(e.target.value as MockKind)} className={inputClass}>
            <option value="coding">Coding</option>
            <option value="design">System design</option>
            <option value="behavioral">Behavioral</option>
          </select>
        </Field>
        <Field label="Run by" error={err("source")}>
          <select name="source" defaultValue="self" className={inputClass}>
            {SOURCES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <fieldset>
        <legend className="font-bold">Rubric, 1 to 4</legend>
        {RUBRIC[kind].map((row, i) => (
          <div key={`${kind}-${i}`} className="mt-2 flex flex-wrap items-center gap-2" role="radiogroup" aria-label={row}>
            <span className="w-40 text-sm max-[520px]:w-full">{row}</span>
            {[1, 2, 3, 4].map((n) => (
              <label key={n} className="cursor-pointer">
                <input type="radio" name={`s${i}`} value={n} required className="peer sr-only" />
                <span className="btn-sm inline-flex min-w-10 justify-center peer-checked:border-full peer-checked:bg-full peer-checked:text-[#2b2600] peer-focus-visible:outline-3 peer-focus-visible:outline-full">
                  {n}
                </span>
              </label>
            ))}
          </div>
        ))}
        {err("scores") && <p className="mt-1 text-sm text-[#ffd27a]">{err("scores")}</p>}
      </fieldset>
      <Field label="Notes">
        <textarea name="notes" rows={3} className={inputClass} placeholder="What to work on next time" />
      </Field>
      <SaveRow pending={pending} label="Save round" status={state.kind === "saved" ? "Saved" : state.kind === "error" ? "A few things need a look." : ""} />
    </form>
  );
}
