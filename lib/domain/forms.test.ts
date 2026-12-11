import { describe, expect, it } from "vitest";
import { parseMockForm, parseStoryForm } from "./forms.ts";

describe("parseMockForm", () => {
  const ok = { date: "2027-01-05", kind: "design", source: "self", durationMin: "45", s0: "3", s1: "3", s2: "4", s3: "2", notes: " Rate limiter " };
  it("reads a scored round and computes the overall", () => {
    expect(parseMockForm(ok)).toEqual({
      ok: true,
      value: { date: "2027-01-05", kind: "design", source: "self", durationMin: 45, scores: [3, 3, 4, 2], overall: 3, notes: "Rate limiter" },
    });
  });
  it("allows no duration", () => {
    const r = parseMockForm({ ...ok, durationMin: "" });
    expect(r.ok && r.value.durationMin).toBeNull();
  });
  it("needs a date, a known kind and source, and all four scores", () => {
    const r = parseMockForm({ ...ok, date: "Jan 5", kind: "chess", source: "friend", s3: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["date", "kind", "scores", "source"]);
  });
  it("rejects silly durations", () => {
    expect(parseMockForm({ ...ok, durationMin: "0" }).ok).toBe(false);
    expect(parseMockForm({ ...ok, durationMin: "601" }).ok).toBe(false);
  });
});

describe("parseStoryForm", () => {
  it("reads a STAR story with tags and flags", () => {
    expect(
      parseStoryForm({
        title: " Kafka outage ",
        tags: "Conflict,  ownership ,, Incident",
        situation: "S",
        task: "T",
        action: "A",
        result: "R",
        ready: "on",
      }),
    ).toEqual({
      ok: true,
      value: {
        title: "Kafka outage",
        tags: "conflict, ownership, incident",
        situation: "S",
        task: "T",
        action: "A",
        result: "R",
        ready: true,
        keyStory: false,
      },
    });
  });
  it("needs a title", () => {
    expect(parseStoryForm({ title: "  " })).toEqual({ ok: false, errors: { title: "Give the story a short title." } });
  });
});
