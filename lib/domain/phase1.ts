import type { Plan } from "./types.ts";

/** Phase 1: Mon Dec 14 2026 to Sun Jan 24 2027, with four planned days off. */
export const PHASE1: Plan = {
  start: "2026-12-14",
  end: "2027-01-24",
  holidays: {
    "2026-12-24": "Christmas Eve",
    "2026-12-25": "Christmas",
    "2026-12-31": "New Year's Eve",
    "2027-01-01": "New Year's Day",
  },
};

/** Week titles and notes, as shown on each week in the old tracker. */
export const WEEKS = [
  { title: "Arrays, hashing and two pointers", note: "Easy ones first. This week is about showing up, not speed." },
  { title: "Sliding window and stacks", note: "Holiday week. Three sessions is a win." },
  { title: "Binary search and linked lists", note: "Holiday week. Three sessions is a win." },
  { title: "Trees and heaps", note: "Back to full weeks. Start timing yourself: 25 minutes per problem." },
  { title: "Graphs and backtracking", note: "The hardest week. Lean on the redo list and do not skip the minimum days." },
  { title: "Intervals, greedy, first DP, full mock", note: "Finish line: one timed coding round and one timed design round, out loud." },
] as const;
