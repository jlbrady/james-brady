"use client";

import { useActionState, useState } from "react";
import { saveSettings, type SettingsState } from "@/app/(private)/settings/actions";
import { Check, Field, inputClass as input, Section } from "./form-bits";

type Values = {
  displayName: string;
  reminderEmail: string;
  remindersEnabled: boolean;
  eveningTime: string;
  morningTime: string;
  checkinTime: string;
  publicEnabled: boolean;
  publicSlug: string;
  partnerEnabled: boolean;
  partnerEmail: string;
  partnerTime: string;
};


export function SettingsForm({ initial, appUrl, emailReady }: { initial: Values; appUrl: string; emailReady: boolean }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveSettings, { kind: "idle" });
  const [slug, setSlug] = useState(initial.publicSlug);
  const err = (k: string) => (state.kind === "error" ? state.errors[k] : undefined);

  return (
    <form action={action} className="mt-6 grid gap-5">
      {!emailReady && (
        <p className="rounded-xl bg-[#1a2766] px-3.5 py-3">
          Email is not set up on this deployment yet (RESEND_API_KEY and EMAIL_FROM), so reminders are saved but not sent.
        </p>
      )}

      <Section title="You">
        <Field label="Your name" hint="Used in the partner email and on the public page." error={err("displayName")}>
          <input name="displayName" defaultValue={initial.displayName} maxLength={60} className={input} />
        </Field>
      </Section>

      <Section title="Reminders">
        <Check name="remindersEnabled" defaultChecked={initial.remindersEnabled}>
          Email me reminders
        </Check>
        <Field label="Send reminders to" error={err("reminderEmail")}>
          <input name="reminderEmail" type="email" defaultValue={initial.reminderEmail} className={input} />
        </Field>
        <div className="grid grid-cols-3 gap-3 max-[520px]:grid-cols-1">
          <Field label="Evening nudge" error={err("eveningTime")}>
            <input name="eveningTime" type="time" required defaultValue={initial.eveningTime} className={input} />
          </Field>
          <Field label="Morning after a miss" error={err("morningTime")}>
            <input name="morningTime" type="time" required defaultValue={initial.morningTime} className={input} />
          </Field>
          <Field label="Sunday check-in" error={err("checkinTime")}>
            <input name="checkinTime" type="time" required defaultValue={initial.checkinTime} className={input} />
          </Field>
        </div>
        <p className="text-sm text-mut">
          Times are New York time. Emails go out within about an hour after each time. The evening nudge only comes on a
          planned weekday that is not logged yet; the morning email only after a planned weekday with no log.
        </p>
      </Section>

      <Section title="Public page">
        <Check name="publicEnabled" defaultChecked={initial.publicEnabled}>
          Show a read-only public page
        </Check>
        <Field label="Page address" error={err("publicSlug")}>
          <input
            name="publicSlug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="your-name"
            className={input}
          />
        </Field>
        <p className="text-sm break-all text-mut">
          {appUrl}/u/{slug.trim().toLowerCase() || "your-name"} shows the calendar, days shown up, problems and design
          counts. Never notes or check-ins.
        </p>
      </Section>

      <Section title="Accountability partner">
        <Check name="partnerEnabled" defaultChecked={initial.partnerEnabled}>
          Send a weekly summary on Sunday evening
        </Check>
        <Field label="Partner's email" error={err("partnerEmail")}>
          <input name="partnerEmail" type="email" defaultValue={initial.partnerEmail} className={input} />
        </Field>
        <Field label="Send at" error={err("partnerTime")}>
          <input name="partnerTime" type="time" required defaultValue={initial.partnerTime} className={`${input} max-w-40`} />
        </Field>
        <p className="text-sm text-mut">Days shown up, problems worked and design topics done. Never notes or check-ins.</p>
      </Section>

      <div className="flex items-center gap-3">
        <button type="submit" className="btn on-full" disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </button>
        <span aria-live="polite" className="text-mut">
          {state.kind === "saved" && "Saved"}
          {state.kind === "error" && "A few things need a look."}
        </span>
      </div>
    </form>
  );
}
