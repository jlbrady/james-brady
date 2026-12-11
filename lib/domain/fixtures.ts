import type { Plan } from "./types";

/** The Phase 1 plan as seeded: Mon Dec 14 2026 to Sun Jan 24 2027, four days off. */
export const PLAN: Plan = {
  start: "2026-12-14",
  end: "2027-01-24",
  holidays: {
    "2026-12-24": "Christmas Eve",
    "2026-12-25": "Christmas",
    "2026-12-31": "New Year's Eve",
    "2027-01-01": "New Year's Day",
  },
};

/** Build a logs map where every listed day is a full session. */
export function full(...days: string[]) {
  return Object.fromEntries(days.map((d) => [d, "full" as const]));
}
