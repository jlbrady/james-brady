"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/(private)/mocks/actions";
import { saveStory } from "@/app/(private)/stories/actions";
import { Check, Field, inputClass, SaveRow } from "./form-bits";

export type StoryInitial = {
  id?: number;
  title: string;
  tags: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  ready: boolean;
  timeAway: boolean;
};

const STAR = [
  ["situation", "Situation", "Where you were and what was going on"],
  ["task", "Task", "What you were responsible for"],
  ["action", "Action", "What you did, in your own words"],
  ["result", "Result", "What changed, with a number if you have one"],
] as const;

export function StoryForm({ initial }: { initial: StoryInitial }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveStory, { kind: "idle" });
  const isNew = initial.id === undefined;
  const err = (k: string) => (state.kind === "error" ? state.errors[k] : undefined);

  return (
    <form action={action} key={isNew && state.kind === "saved" ? state.at : "form"} className="grid gap-3">
      {!isNew && <input type="hidden" name="id" value={initial.id} />}
      <Field label="Title" error={err("title")}>
        <input name="title" required defaultValue={initial.title} maxLength={120} className={inputClass} placeholder="Kafka consumer lag incident" />
      </Field>
      <Field label="Tags" hint="Comma separated, e.g. conflict, ownership, failure">
        <input name="tags" defaultValue={initial.tags} className={inputClass} />
      </Field>
      {STAR.map(([name, label, placeholder]) => (
        <Field key={name} label={label}>
          <textarea name={name} rows={2} defaultValue={initial[name]} placeholder={placeholder} className={inputClass} />
        </Field>
      ))}
      <Check name="ready" defaultChecked={initial.ready}>
        Ready: I can tell this in two minutes without notes
      </Check>
      <Check name="timeAway" defaultChecked={initial.timeAway}>
        This is the story for my time away from work
      </Check>
      <SaveRow
        pending={pending}
        label={isNew ? "Add story" : "Save story"}
        status={state.kind === "saved" ? "Saved" : state.kind === "error" ? "A few things need a look." : ""}
      />
    </form>
  );
}
