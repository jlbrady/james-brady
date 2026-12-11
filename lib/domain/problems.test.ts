import { describe, expect, it } from "vitest";
import { problemAction, problemStatuses, redoDue, redoList } from "./problems.ts";
import type { Attempt, PlanItem } from "./types.ts";

const item = (id: string, position = 0): PlanItem => ({
  id,
  kind: "problem",
  week: 1,
  position,
  title: id,
  difficulty: "M",
  url: null,
});
const at = (itemId: string, date: string, outcome: Attempt["outcome"], seq: number): Attempt => ({
  itemId,
  date,
  outcome,
  seq,
});

describe("redoDue", () => {
  it("is two days after the attempt", () => {
    expect(redoDue("2026-12-15")).toBe("2026-12-17");
  });
  it("crosses the year end", () => {
    expect(redoDue("2026-12-30")).toBe("2027-01-01");
  });
});

describe("problemStatuses", () => {
  it("uses the latest attempt, ordered by seq not date", () => {
    const s = problemStatuses([
      at("a", "2026-12-15", "needed_help", 1),
      at("a", "2026-12-15", "solved", 2),
      at("b", "2026-12-15", "solved", 3),
      at("b", "2026-12-17", "needed_help", 4),
    ]);
    expect(s).toEqual({ a: "solved", b: "needed_help" });
  });
});

describe("redoList", () => {
  const items = [item("a", 0), item("b", 1), item("c", 2)];

  it("lists needed_help problems with the due date", () => {
    const list = redoList(items, [at("a", "2026-12-15", "needed_help", 1)], "2026-12-16");
    expect(list).toEqual([{ item: items[0], attemptedOn: "2026-12-15", due: "2026-12-17", isDue: false }]);
  });
  it("is due on the due date and after", () => {
    const attempts = [at("a", "2026-12-15", "needed_help", 1)];
    expect(redoList(items, attempts, "2026-12-17")[0].isDue).toBe(true);
    expect(redoList(items, attempts, "2026-12-21")[0].isDue).toBe(true);
  });
  it("drops a problem once a later attempt is solved", () => {
    const attempts = [at("a", "2026-12-15", "needed_help", 1), at("a", "2026-12-17", "solved", 2)];
    expect(redoList(items, attempts, "2026-12-17")).toEqual([]);
  });
  it("drops a problem once it is re-solved", () => {
    const attempts = [at("a", "2026-12-15", "needed_help", 1), at("a", "2026-12-17", "resolved", 2)];
    expect(redoList(items, attempts, "2026-12-17")).toEqual([]);
  });
  it("puts it back if a later attempt needed help again, due from that attempt", () => {
    const attempts = [at("a", "2026-12-14", "solved", 1), at("a", "2026-12-18", "needed_help", 2)];
    expect(redoList(items, attempts, "2026-12-18")[0].due).toBe("2026-12-20");
  });
  it("sorts oldest due first", () => {
    const attempts = [
      at("c", "2026-12-17", "needed_help", 1),
      at("b", "2026-12-14", "needed_help", 2),
      at("a", "2026-12-16", "needed_help", 3),
    ];
    expect(redoList(items, attempts, "2026-12-18").map((r) => r.item.id)).toEqual(["b", "a", "c"]);
  });
});

describe("problemAction", () => {
  it("adds the pressed outcome when nothing is recorded", () => {
    expect(problemAction(null, "solved")).toEqual({ add: "solved" });
    expect(problemAction(null, "needed_help")).toEqual({ add: "needed_help" });
  });
  it("undoes the latest attempt when the active button is pressed again", () => {
    expect(problemAction("solved", "solved")).toBe("undo");
    expect(problemAction("needed_help", "needed_help")).toBe("undo");
    expect(problemAction("resolved", "resolved")).toBe("undo");
  });
  it("treats Solved on a re-solved problem as an undo, like the old tracker", () => {
    expect(problemAction("resolved", "solved")).toBe("undo");
  });
  it("switches outcome by adding a new attempt", () => {
    expect(problemAction("needed_help", "solved")).toEqual({ add: "solved" });
    expect(problemAction("solved", "needed_help")).toEqual({ add: "needed_help" });
    expect(problemAction("needed_help", "resolved")).toEqual({ add: "resolved" });
  });
});
