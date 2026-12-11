import type { ReactNode } from "react";

export const inputClass = "mt-1 w-full rounded-[10px] border-[1.5px] border-line bg-bg px-2.5 py-2 text-base text-ink";

export function PageTitle({ children, lead }: { children: ReactNode; lead?: ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="font-display text-[clamp(32px,5vw,48px)] leading-[1.05] tracking-tight">{children}</h1>
      {lead && <p className="mt-2 max-w-[65ch] text-mut">{lead}</p>}
    </header>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="card grid gap-3">
      <legend className="sr-only">{title}</legend>
      <h2 className="font-display text-[22px] tracking-tight">{title}</h2>
      {children}
    </fieldset>
  );
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-bold">{label}</span>
      {hint && <span className="block text-sm text-mut">{hint}</span>}
      {children}
      {error && <span className="mt-1 block text-sm text-[#ffd27a]">{error}</span>}
    </label>
  );
}

export function Check({ name, defaultChecked, children }: { name: string; defaultChecked: boolean; children: ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input name={name} type="checkbox" defaultChecked={defaultChecked} className="size-5 accent-[#4fc1c6]" />
      <span>{children}</span>
    </label>
  );
}

export function SaveRow({ pending, label, status }: { pending: boolean; label: string; status: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <button type="submit" className="btn on-full" disabled={pending}>
        {pending ? "Saving…" : label}
      </button>
      <span aria-live="polite" className="text-mut">
        {status}
      </span>
    </div>
  );
}
