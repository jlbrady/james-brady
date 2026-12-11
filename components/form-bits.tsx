import type { ReactNode } from "react";

export const inputClass = "mt-1 w-full border border-faint bg-bg px-3 py-2.5 text-base text-ink focus:border-ink";

export function PageTitle({ children, lead }: { children: ReactNode; lead?: ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="font-display text-[clamp(36px,6vw,56px)] leading-[1.02] font-semibold tracking-[-0.03em] text-balance">{children}</h1>
      {lead && <p className="mt-3 max-w-[60ch] text-mut">{lead}</p>}
    </header>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="card grid gap-3">
      <legend className="sr-only">{title}</legend>
      <h2 className="font-display text-[22px] font-semibold tracking-tight">{title}</h2>
      {children}
    </fieldset>
  );
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-[15px] font-semibold">{label}</span>
      {hint && <span className="block text-sm text-mut">{hint}</span>}
      {children}
      {error && <span className="mt-1 block text-sm font-medium text-warn">{error}</span>}
    </label>
  );
}

export function Check({ name, defaultChecked, children }: { name: string; defaultChecked: boolean; children: ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input name={name} type="checkbox" defaultChecked={defaultChecked} className="size-5 accent-accent" />
      <span>{children}</span>
    </label>
  );
}

export function SaveRow({ pending, label, status }: { pending: boolean; label: string; status: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <button type="submit" className="btn primary" disabled={pending}>
        {pending ? "Saving…" : label}
      </button>
      <span aria-live="polite" className="text-mut">
        {status}
      </span>
    </div>
  );
}
