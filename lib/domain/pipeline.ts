import { addDays, dayOfWeek, isValidDay } from "./dates.ts";
import type { Parsed } from "./forms.ts";
import type { Day } from "./types.ts";

export type Stage = "target" | "applied" | "recruiter_call" | "technical" | "onsite" | "offer" | "closed";
export type Tier = "A" | "B" | "C";
export type LeetcodeRisk = "low" | "medium" | "high";

/** Board columns, in order. */
export const STAGES: readonly { id: Stage; label: string }[] = [
  { id: "target", label: "Target" },
  { id: "applied", label: "Applied" },
  { id: "recruiter_call", label: "Recruiter call" },
  { id: "technical", label: "Technical" },
  { id: "onsite", label: "Onsite or trial" },
  { id: "offer", label: "Offer" },
  { id: "closed", label: "Closed" },
];
const STAGE_IDS = STAGES.map((s) => s.id);
export const stageLabel = (s: Stage) => STAGES.find((x) => x.id === s)!.label;

/**
 * Move a card. Leaving Target for any active stage dates the application today,
 * unless it already has a date; closing a target never dates it.
 */
export function moveStage(app: { stage: Stage; appliedOn: Day | null }, to: Stage, today: Day) {
  const active = to !== "target" && to !== "closed";
  return { stage: to, appliedOn: app.appliedOn ?? (active ? today : null) };
}

/** Monday of the ET week holding `day`. */
export const weekStart = (day: Day): Day => addDays(day, -dayOfWeek(day));

/** Applications sent Monday to Sunday of the week holding `today`. */
export function appliedThisWeek(apps: readonly { appliedOn: Day | null }[], today: Day) {
  const from = weekStart(today);
  const to = addDays(from, 6);
  return { count: apps.filter((a) => a.appliedOn !== null && a.appliedOn >= from && a.appliedOn <= to).length, from, to };
}

/** The five things to learn on the first recruiter call. */
export const RECRUITER_QUESTIONS = [
  { key: "stages", text: "What are the interview stages, in order?" },
  { key: "style", text: "Is the live coding LeetCode-style, or practical work like a code review or small feature?" },
  { key: "language", text: "Can I use Python in my own editor, or is there a take-home?" },
  { key: "design", text: "Is there a system design round, and at what level?" },
  { key: "timeline", text: "What is the timeline from here to a decision?" },
] as const;
export type RecruiterKey = (typeof RECRUITER_QUESTIONS)[number]["key"];
export type RecruiterAnswers = Partial<Record<string, { done: boolean; note: string }>>;

export function recruiterProgress(answers: RecruiterAnswers) {
  return { done: RECRUITER_QUESTIONS.filter((q) => answers[q.key]?.done).length, total: RECRUITER_QUESTIONS.length };
}

export function nextStepState(on: Day | null, today: Day): "upcoming" | "today" | "past" | null {
  if (!on) return null;
  return on > today ? "upcoming" : on === today ? "today" : "past";
}

type Form = Record<string, string | undefined>;
const text = (f: Form, k: string, max = 4000) => (f[k] ?? "").trim().slice(0, max);
const isUrl = (s: string) => /^https?:\/\/\S+$/i.test(s);

export type CompanyValue = {
  name: string;
  tier: Tier;
  leetcodeRisk: LeetcodeRisk;
  format: string;
  evidence: string;
  url: string;
  notes: string;
};

export function parseCompanyForm(f: Form): Parsed<CompanyValue> {
  const errors: Record<string, string> = {};
  const name = text(f, "name", 120);
  if (!name) errors.name = "Add the company name.";
  const tier = text(f, "tier") as Tier;
  if (!["A", "B", "C"].includes(tier)) errors.tier = "Pick tier A, B or C.";
  const leetcodeRisk = text(f, "leetcodeRisk") as LeetcodeRisk;
  if (!["low", "medium", "high"].includes(leetcodeRisk)) errors.leetcodeRisk = "Pick low, medium or high.";
  const url = text(f, "url", 500);
  if (url && !isUrl(url)) errors.url = "Start the address with https://";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { name, tier, leetcodeRisk, format: text(f, "format"), evidence: text(f, "evidence"), url, notes: text(f, "notes") } };
}

export type ApplicationValue = {
  role: string;
  url: string;
  source: string;
  stage: Stage;
  appliedOn: Day | null;
  nextStep: string;
  nextStepOn: Day | null;
  notes: string;
};

export function parseApplicationForm(f: Form): Parsed<ApplicationValue> {
  const errors: Record<string, string> = {};
  const stage = text(f, "stage") as Stage;
  if (!STAGE_IDS.includes(stage)) errors.stage = "Pick a stage.";
  const day = (k: string) => {
    const v = text(f, k);
    if (v && !isValidDay(v)) errors[k] = "Pick a date.";
    return v || null;
  };
  const appliedOn = day("appliedOn");
  const nextStepOn = day("nextStepOn");
  const url = text(f, "url", 500);
  if (url && !isUrl(url)) errors.url = "Start the address with https://";
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      role: text(f, "role", 160),
      url,
      source: text(f, "source", 160),
      stage,
      appliedOn,
      nextStep: text(f, "nextStep", 300),
      nextStepOn,
      notes: text(f, "notes"),
    },
  };
}

const RISK: Record<Tier, LeetcodeRisk> = { A: "low", B: "medium", C: "high" };
const TIERS: readonly Tier[] = ["A", "B", "C"];

export type CompanySeed = { name: string; tier: Tier; leetcodeRisk: LeetcodeRisk; evidence: string };
export type Phase2TaskSeed = { id: string; position: number; title: string; note: string };
export type PrivateSeed = { companies: CompanySeed[]; phase2Tasks: Phase2TaskSeed[] };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, where: string): string => {
  if (typeof v !== "string") throw new Error(`${where} must be a string`);
  return v;
};

/**
 * The owner's target companies and Phase 2 tasks, from private/seed.json (git-ignored, so the
 * public repo never names them). Risk follows the tier; formats are left blank until checked.
 * Throws on a malformed file so a bad seed fails the build instead of seeding junk.
 */
export function parsePrivateSeed(json: unknown): PrivateSeed {
  if (!isObject(json)) throw new Error("private/seed.json must be an object");
  const companies = (Array.isArray(json.companies) ? json.companies : []).map((c, i): CompanySeed => {
    const where = `companies[${i}]`;
    if (!isObject(c)) throw new Error(`${where} must be an object`);
    const tier = c.tier as Tier;
    if (!TIERS.includes(tier)) throw new Error(`${where}.tier must be A, B or C`);
    const name = str(c.name, `${where}.name`).trim();
    if (!name) throw new Error(`${where}.name is empty`);
    return { name, tier, leetcodeRisk: RISK[tier], evidence: c.evidence === undefined ? "" : str(c.evidence, `${where}.evidence`) };
  });
  const phase2Tasks = (Array.isArray(json.phase2Tasks) ? json.phase2Tasks : []).map((t, i): Phase2TaskSeed => {
    const where = `phase2Tasks[${i}]`;
    if (!isObject(t)) throw new Error(`${where} must be an object`);
    if (typeof t.position !== "number" || !Number.isInteger(t.position)) throw new Error(`${where}.position must be an integer`);
    return {
      id: str(t.id, `${where}.id`),
      position: t.position,
      title: str(t.title, `${where}.title`),
      note: t.note === undefined ? "" : str(t.note, `${where}.note`),
    };
  });
  return { companies, phase2Tasks };
}

/** Company names per tier, for the gate cards. */
export function namesByTier(rows: readonly { name: string; tier: Tier }[]): Record<Tier, string[]> {
  const out: Record<Tier, string[]> = { A: [], B: [], C: [] };
  for (const r of rows) out[r.tier].push(r.name);
  return out;
}
