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
  wayfairWriteupDone: boolean;
  storiesReady: number;
  timeAwayReady: boolean;
  resumeUpdated: boolean;
  /** Problems whose latest attempt is solved (without help) or re-solved. */
  problemsSolved: number;
  designRounds: number;
  designAverage: number | null;
  /** Mocks with anyone but yourself. */
  outsideMocks: number;
  phase2Started: boolean;
  thresholds: GateThresholds;
};

export type Criterion = { label: string; progress: string; met: boolean };
export type Gate = { id: "A" | "B" | "C"; title: string; opensTo: string; earliest: string; criteria: Criterion[]; open: boolean };

const flag = (label: string, met: boolean): Criterion => ({ label, progress: met ? "Done" : "Not yet", met });
const count = (label: string, n: number, target: number): Criterion => ({
  label,
  progress: `${n} of ${target}`,
  met: n >= target,
});

/** The three apply gates, each opening a tier of companies. */
export function gates(x: GateInput): Gate[] {
  const t = x.thresholds;
  const rounds: Criterion = {
    label: `Timed design rounds: ${t.bDesignRounds} or more, averaging ${t.bDesignAverage} or more`,
    progress: `${x.designRounds} ${x.designRounds === 1 ? "round" : "rounds"}${x.designAverage !== null ? `, average ${x.designAverage}` : ""}`,
    met: x.designRounds >= t.bDesignRounds && x.designAverage !== null && x.designAverage >= t.bDesignAverage,
  };
  const list: Omit<Gate, "open">[] = [
    {
      id: "A",
      title: "Loops with no LeetCode",
      opensTo: "PostHog, Hightouch, Fly.io, Automattic, Doist, and December HN listings",
      earliest: "Week 4, about Jan 4",
      criteria: [
        count("Days shown up", x.shownUp, t.aDays),
        flag("Wayfair Kafka design write-up", x.wayfairWriteupDone),
        count("Behavioral stories ready", x.storiesReady, t.aStories),
        flag("Story for the time away is ready", x.timeAwayReady),
        flag("Resume updated", x.resumeUpdated),
      ],
    },
    {
      id: "B",
      title: "Light algorithm content",
      opensTo: "Shopify, Stripe, GitLab, Zapier, Grafana Labs, Nava",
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
      opensTo: "Big Tech, Ramp, Plaid and similar",
      earliest: "Phase 2",
      criteria: [flag("Phase 2 program under way", x.phase2Started)],
    },
  ];
  return list.map((g) => ({ ...g, open: g.criteria.every((c) => c.met) }));
}
