"use client";

import { useActionState } from "react";
import { runImport, type ImportState } from "@/app/(private)/import/actions";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function ImportForm() {
  const [state, action, pending] = useActionState<ImportState, FormData>(runImport, { kind: "idle" });

  return (
    <form action={action} className="grid gap-3">
      <label htmlFor="json" className="font-bold">
        Tracker JSON or saved HTML
      </label>
      <textarea
        id="json"
        name="json"
        rows={10}
        required
        spellCheck={false}
        placeholder='{"days":{...},"probs":{...},"sd":{...},"notes":{...}}'
        className="w-full rounded-[10px] border-[1.5px] border-line bg-bg p-2.5 font-mono text-sm text-ink"
      />
      <div>
        <button type="submit" className="btn on-full" disabled={pending}>
          {pending ? "Importing…" : "Import"}
        </button>
      </div>

      <div aria-live="polite">
        {state.kind === "error" && <p className="rounded-xl bg-[#1a2766] px-3.5 py-3">{state.message}</p>}
        {state.kind === "done" && (
          <div className="rounded-xl bg-[#3a3a12] px-3.5 py-3 text-[#fff6b0]">
            <p className="font-bold">Imported.</p>
            <ul className="mt-1 list-disc pl-5">
              <li>{plural(state.days, "day")} logged</li>
              <li>{plural(state.attempts, "problem")} updated</li>
              <li>{plural(state.design, "design topic")} ticked</li>
              <li>
                {plural(state.checkins, "check-in")} added
                {state.checkinsKept > 0 && `, ${state.checkinsKept} kept as already written here`}
              </li>
            </ul>
            {state.skipped.length > 0 && (
              <p className="mt-2 text-sm">
                Left out because they did not match the plan: {state.skipped.join(", ")}
              </p>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
