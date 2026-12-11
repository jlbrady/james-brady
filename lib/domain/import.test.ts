import { describe, expect, it } from "vitest";
import { parseTrackerJson } from "./import.ts";

const items = [
  { id: "two-sum", kind: "problem" as const },
  { id: "3sum", kind: "problem" as const },
  { id: "valid-anagram", kind: "problem" as const },
  { id: "sd1", kind: "design" as const },
  { id: "sd2", kind: "design" as const },
];
const DAY = "2026-12-20";

const sample = {
  days: { "2026-12-14": "full", "2026-12-15": "min" },
  probs: { "two-sum": 1, "3sum": 2, "valid-anagram": 3 },
  sd: { sd1: true },
  notes: { w1: "Went fine. Stuck on 3Sum.", w2: "" },
};

describe("parseTrackerJson", () => {
  it("maps days, problems, design and notes", () => {
    const r = parseTrackerJson(JSON.stringify(sample), items, DAY);
    if (!r.ok) throw new Error(r.error);
    expect(r.days).toEqual([
      { date: "2026-12-14", kind: "full" },
      { date: "2026-12-15", kind: "min" },
    ]);
    expect(r.attempts).toEqual([
      { itemId: "two-sum", outcome: "solved", date: DAY },
      { itemId: "3sum", outcome: "needed_help", date: DAY },
      { itemId: "valid-anagram", outcome: "resolved", date: DAY },
    ]);
    expect(r.design).toEqual([{ itemId: "sd1", doneOn: DAY }]);
    expect(r.checkins).toEqual([{ week: 1, text: "Went fine. Stuck on 3Sum." }]);
    expect(r.skipped).toEqual([]);
  });

  it("reads the state out of the saved tracker HTML", () => {
    const json = JSON.stringify(sample).replace(/</g, "\\u003c");
    const html = `<!DOCTYPE html><html><body><main id="root"></main>
<script type="application/json" id="state">${json}</script>
<script id="app">{ const x = 1; }</script></body></html>`;
    const r = parseTrackerJson(html, items, DAY);
    if (!r.ok) throw new Error(r.error);
    expect(r.days).toHaveLength(2);
    expect(r.attempts).toHaveLength(3);
  });

  it("skips what it cannot place and says so", () => {
    const r = parseTrackerJson(
      JSON.stringify({
        days: { "2026-12-16": "half", "2026-02-31": "full", "not-a-day": "min" },
        probs: { "made-up": 1, "two-sum": 7, sd1: 1 },
        sd: { "two-sum": true, sd9: true, sd2: false },
        notes: { w9: "x" },
      }),
      items,
      DAY,
    );
    if (!r.ok) throw new Error(r.error);
    expect(r.days).toEqual([]);
    expect(r.attempts).toEqual([]);
    expect(r.design).toEqual([]);
    expect(r.checkins).toEqual([]);
    expect(r.skipped).toEqual([
      "days.2026-12-16",
      "days.2026-02-31",
      "days.not-a-day",
      "probs.made-up",
      "probs.two-sum",
      "probs.sd1",
      "sd.two-sum",
      "sd.sd9",
      "notes.w9",
    ]);
  });

  it("tolerates missing sections", () => {
    const r = parseTrackerJson('{"days":{"2026-12-14":"full"}}', items, DAY);
    expect(r.ok && r.days.length).toBe(1);
  });

  it("rejects input that is not tracker JSON", () => {
    expect(parseTrackerJson("hello", items, DAY).ok).toBe(false);
    expect(parseTrackerJson("[1,2]", items, DAY).ok).toBe(false);
    expect(parseTrackerJson("<html>no state here</html>", items, DAY).ok).toBe(false);
  });
});
