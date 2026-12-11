"use client";

import { useActionState } from "react";
import { saveCompany } from "@/app/(private)/companies/actions";
import type { FormState } from "@/app/(private)/mocks/actions";
import type { LeetcodeRisk, Tier } from "@/lib/domain/pipeline";
import { Field, inputClass, SaveRow } from "./form-bits";

export type CompanyInitial = {
  id?: number;
  name: string;
  tier: Tier;
  leetcodeRisk: LeetcodeRisk;
  format: string;
  evidence: string;
  url: string;
  notes: string;
};

export function CompanyForm({ initial }: { initial: CompanyInitial }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCompany, { kind: "idle" });
  const isNew = initial.id === undefined;
  const err = (k: string) => (state.kind === "error" ? state.errors[k] : undefined);
  return (
    <form action={action} key={isNew && state.kind === "saved" ? state.at : "form"} className="grid gap-3">
      {!isNew && <input type="hidden" name="id" value={initial.id} />}
      <div className="grid grid-cols-3 gap-3 max-[600px]:grid-cols-1">
        <Field label="Name" error={err("name")}>
          <input name="name" required maxLength={120} defaultValue={initial.name} className={inputClass} />
        </Field>
        <Field label="Tier" error={err("tier")}>
          <select name="tier" defaultValue={initial.tier} className={inputClass}>
            <option value="A">A: no LeetCode</option>
            <option value="B">B: light algorithms</option>
            <option value="C">C: algorithm-heavy</option>
          </select>
        </Field>
        <Field label="LeetCode risk" error={err("leetcodeRisk")}>
          <select name="leetcodeRisk" defaultValue={initial.leetcodeRisk} className={inputClass}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </Field>
      </div>
      <Field label="Interview format">
        <input name="format" defaultValue={initial.format} placeholder="Take-home, pairing, system design" className={inputClass} />
      </Field>
      <Field label="Evidence" hint="Where the format comes from">
        <textarea name="evidence" rows={2} defaultValue={initial.evidence} className={inputClass} />
      </Field>
      <Field label="Careers page" error={err("url")}>
        <input name="url" type="url" defaultValue={initial.url} placeholder="https://" className={inputClass} />
      </Field>
      <Field label="Notes">
        <textarea name="notes" rows={2} defaultValue={initial.notes} className={inputClass} />
      </Field>
      <SaveRow
        pending={pending}
        label={isNew ? "Add company" : "Save company"}
        status={state.kind === "saved" ? "Saved" : state.kind === "error" ? "A few things need a look." : ""}
      />
    </form>
  );
}
