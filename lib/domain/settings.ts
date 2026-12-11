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

export type GateSettings = {
  gateThresholds: { aDays: number; aStories: number; bProblems: number; bDesignRounds: number; bDesignAverage: number };
  resumeUpdated: boolean;
  phase2Started: boolean;
  /** Applications a week, shown on /pipeline once Gate A opens. */
  weeklyAppTarget: number;
};

/** The apply-gates part of /settings. Ranges follow the plan: 26 planned days, 58 problems, rubric 1 to 4. */
export function parseGateForm(form: Form): { ok: true; value: GateSettings } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const num = (k: string, min: number, max: number, integer = true) => {
    const v = Number((form[k] ?? "").trim() || NaN);
    if (!Number.isFinite(v) || v < min || v > max || (integer && !Number.isInteger(v))) {
      errors[k] = `A number from ${min} to ${max}.`;
    }
    return v;
  };
  const gateThresholds = {
    aDays: num("aDays", 1, 26),
    aStories: num("aStories", 1, 20),
    bProblems: num("bProblems", 1, 58),
    bDesignRounds: num("bDesignRounds", 1, 14),
    bDesignAverage: num("bDesignAverage", 1, 4, false),
  };
  const weeklyAppTarget = num("weeklyAppTarget", 1, 30);
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { gateThresholds, resumeUpdated: form.resumeUpdated === "on", phase2Started: form.phase2Started === "on", weeklyAppTarget },
  };
}
