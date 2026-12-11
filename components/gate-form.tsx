"use client";

import { useActionState } from "react";
import { saveGateSettings, type SettingsState } from "@/app/(private)/settings/actions";
import { Check, Field, inputClass, SaveRow, Section } from "./form-bits";

type Initial = {
  aDays: number;
  aStories: number;
  bProblems: number;
  bDesignRounds: number;
  bDesignAverage: number;
  resumeUpdated: boolean;
  phase2Started: boolean;
  weeklyAppTarget: number;
};

const NUMBERS = [
  ["aDays", "Gate A: days shown up", 1, 26, 1],
  ["aStories", "Gate A: stories ready", 1, 20, 1],
  ["bProblems", "Gate B: problems solved", 1, 58, 1],
  ["bDesignRounds", "Gate B: design rounds", 1, 14, 1],
  ["bDesignAverage", "Gate B: design average", 1, 4, 0.1],
  ["weeklyAppTarget", "Applications a week, once Gate A opens", 1, 30, 1],
] as const;

export function GateForm({ initial }: { initial: Initial }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveGateSettings, { kind: "idle" });
  const err = (k: string) => (state.kind === "error" ? state.errors[k] : undefined);
  return (
    <form action={action} className="grid gap-5">
      <Section title="Apply gates">
        <div className="grid grid-cols-2 gap-3 max-[520px]:grid-cols-1">
          {NUMBERS.map(([name, label, min, max, step]) => (
            <Field key={name} label={label} error={err(name)}>
              <input name={name} type="number" min={min} max={max} step={step} required defaultValue={initial[name]} className={inputClass} />
            </Field>
          ))}
        </div>
        <Check name="resumeUpdated" defaultChecked={initial.resumeUpdated}>
          Resume updated (Gate A)
        </Check>
        <Check name="phase2Started" defaultChecked={initial.phase2Started}>
          Phase 2 program under way (Gate C)
        </Check>
      </Section>
      <SaveRow pending={pending} label="Save gates" status={state.kind === "saved" ? "Saved" : state.kind === "error" ? "A few things need a look." : ""} />
    </form>
  );
}
