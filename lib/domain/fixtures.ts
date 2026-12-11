import { PHASE1 } from "./phase1.ts";

/** Tests run against the real Phase 1 plan. */
export const PLAN = PHASE1;

/** Build a logs map where every listed day is a full session. */
export function full(...days: string[]) {
  return Object.fromEntries(days.map((d) => [d, "full" as const]));
}
