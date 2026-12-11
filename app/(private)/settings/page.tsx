import type { Metadata } from "next";
import { GateForm } from "@/components/gate-form";
import { band, wrap } from "@/components/layout";
import { SettingsForm } from "@/components/settings-form";
import { appUrl } from "@/lib/config";
import { loadSettings } from "@/lib/db/queries";

export const metadata: Metadata = { title: "Settings · Phase 1 prep tracker" };

export default async function SettingsPage() {
  const s = await loadSettings();
  if (!s) return <main className={band}>Run the seed first: settings are missing.</main>;
  return (
    <main className={band}>
      <div className={`${wrap} max-w-[760px]`}>
        <h1 className="font-display text-[clamp(32px,5vw,48px)] leading-[1.05] tracking-tight">Settings</h1>
        <SettingsForm
          appUrl={appUrl()}
          emailReady={!!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM}
          initial={{
            displayName: s.displayName ?? "",
            reminderEmail: s.reminderEmail ?? "",
            remindersEnabled: s.remindersEnabled,
            eveningTime: s.eveningTime,
            morningTime: s.morningTime,
            checkinTime: s.checkinTime,
            publicEnabled: s.publicEnabled,
            publicSlug: s.publicSlug ?? "",
            partnerEnabled: s.partnerEnabled,
            partnerEmail: s.partnerEmail ?? "",
            partnerTime: s.partnerTime,
          }}
        />
        <div className="mt-8">
          <GateForm initial={{ ...s.gateThresholds, resumeUpdated: s.resumeUpdated, phase2Started: s.phase2Started, weeklyAppTarget: s.weeklyAppTarget }} />
        </div>
      </div>
    </main>
  );
}
