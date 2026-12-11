import { weekOf } from "./dates.ts";
import type { Attempt, Checkin, Day, Plan, PlanItem } from "./types.ts";

export type MockKind = "coding" | "design" | "behavioral";
export type MockSource = "self" | "peer" | "interviewing.io" | "formation" | "other";

/** The rubric rows for each kind of round, scored 1 to 4. */
export const RUBRIC: Record<MockKind, readonly string[]> = {
  coding: ["Communication", "Problem solving", "Code quality", "Testing"],
  design: ["Requirements", "High-level design", "Deep dive", "Tradeoffs"],
  behavioral: ["Structure (STAR)", "Specifics", "Impact", "Reflection"],
};

/** Mean of the four rubric rows, to one decimal; null unless all four are 1 to 4. */
export function mockOverall(scores: readonly number[]): number | null {
  if (scores.length !== 4 || !scores.every((s) => Number.isInteger(s) && s >= 1 && s <= 4)) return null;
  return Math.round((scores.reduce((a, b) => a + b, 0) / 4) * 10) / 10;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function mediumIds(items: readonly PlanItem[]): Set<string> {
  return new Set(items.filter((i) => i.kind === "problem" && i.difficulty === "M").map((i) => i.id));
}

/** Of the last `n` medium attempts, how many were solved without help in 25 minutes or less. */
export function mediumsUnder25(items: readonly PlanItem[], attempts: readonly Attempt[], n = 10) {
  const mediums = mediumIds(items);
  const last = attempts
    .filter((a) => mediums.has(a.itemId))
    .sort((a, b) => b.seq - a.seq)
    .slice(0, n);
  const hits = last.filter((a) => a.outcome !== "needed_help" && a.minutes != null && a.minutes <= 25).length;
  return { hits, tries: last.length };
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : round1((s[mid - 1] + s[mid]) / 2);
}

/** Median minutes of timed medium attempts, for each of the six plan weeks. */
export function medianMinutesByWeek(items: readonly PlanItem[], attempts: readonly Attempt[], plan: Plan) {
  const mediums = mediumIds(items);
  return Array.from({ length: 6 }, (_, w) => {
    const mins = attempts
      .filter((a) => mediums.has(a.itemId) && a.minutes != null && weekOf(a.date, plan) === w)
      .map((a) => a.minutes!);
    return { week: w + 1, median: median(mins), count: mins.length };
  });
}

/** Share of problems that needed help and were later solved or re-solved. */
export function redoRate(attempts: readonly Attempt[]) {
  const sorted = [...attempts].sort((a, b) => a.seq - b.seq);
  const helped = new Set<string>();
  const recovered = new Set<string>();
  for (const a of sorted) {
    if (a.outcome === "needed_help") {
      helped.add(a.itemId);
      recovered.delete(a.itemId);
    } else if (helped.has(a.itemId)) {
      recovered.add(a.itemId);
    }
  }
  const total = helped.size;
  return { resolved: recovered.size, total, pct: total ? Math.round((recovered.size / total) * 100) : null };
}

export type MockSummary = { kind: MockKind; date: Day; overall: number; source: MockSource };

/** Timed design rounds (design mocks) and their average overall score. */
export function designRounds<T extends MockSummary>(mocks: readonly T[]) {
  const rounds = mocks.filter((m) => m.kind === "design");
  const average = rounds.length ? round1(rounds.reduce((a, m) => a + m.overall, 0) / rounds.length) : null;
  return { count: rounds.length, average, rounds };
}

/** Self-rated confidence per area for weeks 1 to 6, null where not rated. */
export function confidenceByWeek(checkins: Readonly<Record<number, Checkin | undefined>>) {
  const pick = (k: "confCoding" | "confDesign" | "confBehavioral") =>
    Array.from({ length: 6 }, (_, i) => checkins[i + 1]?.[k] ?? null);
  return { coding: pick("confCoding"), design: pick("confDesign"), behavioral: pick("confBehavioral") };
}

export function storiesReady(stories: readonly { ready: boolean; keyStory: boolean }[]) {
  return {
    ready: stories.filter((s) => s.ready).length,
    keyStoryReady: stories.some((s) => s.ready && s.keyStory),
  };
}
