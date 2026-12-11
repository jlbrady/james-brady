import type { Tier } from "./pipeline.ts";
import type { Day } from "./types.ts";

/** Editable in settings. */
export type GateThresholds = {
  aDays: number;
  aStories: number;
  bProblems: number;
  bDesignRounds: number;
  bDesignAverage: number;
};

export const DEFAULT_THRESHOLDS: GateThresholds = {
  aDays: 12,
  aStories: 5,
  bProblems: 45,
  bDesignRounds: 2,
  bDesignAverage: 3,
};

export type GateInput = {
  today: Day;
  planEnd: Day;
  shownUp: number;
  /** The one-page write-up of a system you built (design topic sd3). */
  designWriteupDone: boolean;
  storiesReady: number;
  /** The story marked as the key story is ready. */
  keyStoryReady: boolean;
  resumeUpdated: boolean;
  /** Problems whose latest attempt is solved (without help) or re-solved. */
  problemsSolved: number;
  designRounds: number;
  designAverage: number | null;
  /** Mocks with anyone but yourself. */
  outsideMocks: number;
  phase2Started: boolean;
  thresholds: GateThresholds;
  /** Company names per tier, from the companies table (never named in source). */
  companiesByTier: Readonly<Record<Tier, readonly string[]>>;
};

export type Criterion = { label: string; progress: string; met: boolean };
export type Gate = { id: "A" | "B" | "C"; title: string; opensTo: string; earliest: string; criteria: Criterion[]; open: boolean };

const flag = (label: string, met: boolean): Criterion => ({ label, progress: met ? "Done" : "Not yet", met });
const count = (label: string, n: number, target: number): Criterion => ({
  label,
  progress: `${n} of ${target}`,
  met: n >= target,
});

/** "Acme, Globex" from the companies table, or "Tier A companies" while the tier is empty. */
const opensTo = (names: readonly string[], tier: Tier) => (names.length ? names.join(", ") : `Tier ${tier} companies`);

/** The three apply gates, each opening a tier of companies. */
export function gates(x: GateInput): Gate[] {
  const t = x.thresholds;
  const c = x.companiesByTier;
  const rounds: Criterion = {
    label: `Timed design rounds: ${t.bDesignRounds} or more, averaging ${t.bDesignAverage} or more`,
    progress: `${x.designRounds} ${x.designRounds === 1 ? "round" : "rounds"}${x.designAverage !== null ? `, average ${x.designAverage}` : ""}`,
    met: x.designRounds >= t.bDesignRounds && x.designAverage !== null && x.designAverage >= t.bDesignAverage,
  };
  const list: Omit<Gate, "open">[] = [
    {
      id: "A",
      title: "Loops with no LeetCode",
      opensTo: opensTo(c.A, "A"),
      earliest: "Week 4, about Jan 4",
      criteria: [
        count("Days shown up", x.shownUp, t.aDays),
        flag("Design write-up of a system you built", x.designWriteupDone),
        count("Behavioral stories ready", x.storiesReady, t.aStories),
        flag("Key story ready", x.keyStoryReady),
        flag("Resume updated", x.resumeUpdated),
      ],
    },
    {
      id: "B",
      title: "Light algorithm content",
      opensTo: opensTo(c.B, "B"),
      earliest: "Late January",
      criteria: [
        flag("Phase 1 done", x.today > x.planEnd),
        count("Problems solved without help or re-solved", x.problemsSolved, t.bProblems),
        rounds,
        flag("One outside mock done", x.outsideMocks >= 1),
      ],
    },
    {
      id: "C",
      title: "Algorithm-heavy loops",
      opensTo: opensTo(c.C, "C"),
      earliest: "Phase 2",
      criteria: [flag("Phase 2 program under way", x.phase2Started)],
    },
  ];
  return list.map((g) => ({ ...g, open: g.criteria.every((c) => c.met) }));
}
