import { parseTime } from "./reminders.ts";

export type SettingsValue = {
  displayName: string | null;
  reminderEmail: string | null;
  remindersEnabled: boolean;
  eveningTime: string;
  morningTime: string;
  checkinTime: string;
  publicEnabled: boolean;
  publicSlug: string | null;
  partnerEnabled: boolean;
  partnerEmail: string | null;
  partnerTime: string;
};

export type SettingsResult = { ok: true; value: SettingsValue } | { ok: false; errors: Record<string, string> };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** 3 to 40 characters: lowercase letters, digits and inner hyphens. */
export const SLUG = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

type Form = Record<string, string | undefined>;

/** Validate the /settings form. Checkboxes arrive as "on" or not at all. */
export function parseSettingsForm(form: Form): SettingsResult {
  const errors: Record<string, string> = {};
  const text = (k: string) => (form[k] ?? "").trim();
  const box = (k: string) => form[k] === "on";

  const displayName = text("displayName").slice(0, 60) || null;

  const reminderEmail = text("reminderEmail").toLowerCase() || null;
  const remindersEnabled = box("remindersEnabled");
  if (reminderEmail && !EMAIL.test(reminderEmail)) errors.reminderEmail = "That email address does not look right.";
  else if (remindersEnabled && !reminderEmail) errors.reminderEmail = "Add an address for reminders, or switch them off.";

  const times = ["eveningTime", "morningTime", "checkinTime", "partnerTime"] as const;
  for (const k of times) if (parseTime(text(k)) === null) errors[k] = "Use a 24-hour time like 19:30.";

  const publicEnabled = box("publicEnabled");
  const publicSlug = text("publicSlug").toLowerCase() || null;
  if (publicSlug && !SLUG.test(publicSlug)) {
    errors.publicSlug = "3 to 40 lowercase letters, numbers or hyphens, not starting or ending with a hyphen.";
  } else if (publicEnabled && !publicSlug) errors.publicSlug = "Pick an address for the public page.";

  const partnerEnabled = box("partnerEnabled");
  const partnerEmail = text("partnerEmail").toLowerCase() || null;
  if (partnerEmail && !EMAIL.test(partnerEmail)) errors.partnerEmail = "That email address does not look right.";
  else if (partnerEnabled && !partnerEmail) errors.partnerEmail = "Add your partner's address, or switch the summary off.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      displayName,
      reminderEmail,
      remindersEnabled,
      eveningTime: text("eveningTime"),
      morningTime: text("morningTime"),
      checkinTime: text("checkinTime"),
      publicEnabled,
      publicSlug,
      partnerEnabled,
      partnerEmail,
      partnerTime: text("partnerTime"),
    },
  };
}
