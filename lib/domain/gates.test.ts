import { describe, expect, it } from "vitest";
import { DEFAULT_THRESHOLDS, gates, type GateInput } from "./gates.ts";

const base: GateInput = {
  today: "2027-01-05",
  planEnd: "2027-01-24",
  shownUp: 0,
  wayfairWriteupDone: false,
  storiesReady: 0,
  timeAwayReady: false,
  resumeUpdated: false,
  problemsSolved: 0,
  designRounds: 0,
  designAverage: null,
  outsideMocks: 0,
  phase2Started: false,
  thresholds: DEFAULT_THRESHOLDS,
};

const byId = (input: GateInput) => Object.fromEntries(gates(input).map((g) => [g.id, g]));

describe("gates", () => {
  it("starts with every gate closed and progress shown per criterion", () => {
    const g = byId(base);
    expect(g.A.open).toBe(false);
    expect(g.A.criteria.map((c) => [c.label, c.progress, c.met])).toEqual([
      ["Days shown up", "0 of 12", false],
      ["Wayfair Kafka design write-up", "Not yet", false],
      ["Behavioral stories ready", "0 of 5", false],
      ["Story for the time away is ready", "Not yet", false],
      ["Resume updated", "Not yet", false],
    ]);
    expect(g.B.open).toBe(false);
    expect(g.C.open).toBe(false);
  });

  it("opens Gate A when all five criteria are met", () => {
    const g = byId({
      ...base,
      shownUp: 12,
      wayfairWriteupDone: true,
      storiesReady: 5,
      timeAwayReady: true,
      resumeUpdated: true,
    });
    expect(g.A.open).toBe(true);
    expect(g.A.criteria.every((c) => c.met)).toBe(true);
    expect(g.B.open).toBe(false);
  });

  it("keeps Gate B closed until Phase 1 has ended", () => {
    const ready = { ...base, problemsSolved: 45, designRounds: 2, designAverage: 3, outsideMocks: 1 };
    expect(byId(ready).B.open).toBe(false);
    expect(byId({ ...ready, today: "2027-01-25" }).B.open).toBe(true);
  });

  it("needs two design rounds averaging 3 or more", () => {
    const g = byId({ ...base, today: "2027-01-25", problemsSolved: 45, designRounds: 2, designAverage: 2.9, outsideMocks: 1 });
    const c = g.B.criteria.find((x) => x.label.startsWith("Timed design rounds"))!;
    expect(c).toMatchObject({ progress: "2 rounds, average 2.9", met: false });
    expect(g.B.open).toBe(false);
  });

  it("uses the thresholds from settings", () => {
    const g = byId({ ...base, shownUp: 8, thresholds: { ...DEFAULT_THRESHOLDS, aDays: 8 } });
    expect(g.A.criteria[0]).toMatchObject({ progress: "8 of 8", met: true });
  });

  it("opens Gate C once Phase 2 is under way", () => {
    expect(byId({ ...base, phase2Started: true }).C.open).toBe(true);
  });
});
