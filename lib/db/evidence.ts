import { asc, desc } from "drizzle-orm";
import {
  confidenceByWeek,
  designRounds,
  medianMinutesByWeek,
  mediumsUnder25,
  redoRate,
  storiesReady,
} from "../domain/evidence.ts";
import { DEFAULT_THRESHOLDS, gates } from "../domain/gates.ts";
import { namesByTier } from "../domain/pipeline.ts";
import { problemStatuses } from "../domain/problems.ts";
import { stats } from "../domain/stats.ts";
import type { Day } from "../domain/types.ts";
import { getDb } from "./client.ts";
import { loadSettings, loadTracker } from "./queries.ts";
import { companies, mocks, stories } from "./schema.ts";

export type MockRow = typeof mocks.$inferSelect;
export type StoryRow = typeof stories.$inferSelect;

export async function loadMocks(): Promise<MockRow[]> {
  return getDb().select().from(mocks).orderBy(desc(mocks.date), desc(mocks.id));
}

export async function loadStories(): Promise<StoryRow[]> {
  return getDb().select().from(stories).orderBy(desc(stories.ready), stories.title);
}

/** Every number on the evidence board, plus the three gates. */
export async function loadEvidence(today: Day) {
  const [data, s, mockRows, storyRows, companyRows] = await Promise.all([
    loadTracker(),
    loadSettings(),
    loadMocks(),
    loadStories(),
    getDb().select({ name: companies.name, tier: companies.tier }).from(companies).orderBy(asc(companies.name)),
  ]);
  const st = stats(today, data.logs, data.plan, data.items, data.attempts, data.designDone);
  const statuses = problemStatuses(data.attempts);
  const problemsSolved = data.items.filter(
    (i) => i.kind === "problem" && (statuses[i.id] === "solved" || statuses[i.id] === "resolved"),
  ).length;
  const rounds = designRounds(mockRows);
  const ready = storiesReady(storyRows);
  const thresholds = s?.gateThresholds ?? DEFAULT_THRESHOLDS;

  return {
    stats: st,
    mediums: mediumsUnder25(data.items, data.attempts),
    medians: medianMinutesByWeek(data.items, data.attempts, data.plan),
    redo: redoRate(data.attempts),
    rounds,
    confidence: confidenceByWeek(data.checkins),
    stories: { ...ready, total: storyRows.length, target: thresholds.aStories },
    gates: gates({
      today,
      planEnd: data.plan.end,
      shownUp: st.shownUp,
      designWriteupDone: data.designDone.includes("sd3"),
      storiesReady: ready.ready,
      keyStoryReady: ready.keyStoryReady,
      resumeUpdated: s?.resumeUpdated ?? false,
      problemsSolved,
      designRounds: rounds.count,
      designAverage: rounds.average,
      outsideMocks: mockRows.filter((m) => m.source !== "self").length,
      phase2Started: s?.phase2Started ?? false,
      thresholds,
      companiesByTier: namesByTier(companyRows),
    }),
  };
}
