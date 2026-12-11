"use client";

import { useTransition } from "react";

/** A small remove button that asks first, then runs a server action. */
export function ConfirmButton({ action, label = "Remove", question }: { action: () => Promise<void>; label?: string; question: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn-sm text-mut"
      disabled={pending}
      onClick={() => {
        if (confirm(question)) start(() => action());
      }}
    >
      {pending ? "Removing…" : label}
    </button>
  );
}
