import { isValidDay } from "./dates.ts";
import { mockOverall, type MockKind, type MockSource } from "./evidence.ts";

type Form = Record<string, string | undefined>;
export type Parsed<T> = { ok: true; value: T } | { ok: false; errors: Record<string, string> };

const text = (f: Form, k: string, max = 4000) => (f[k] ?? "").trim().slice(0, max);

export const MOCK_KINDS: readonly MockKind[] = ["coding", "design", "behavioral"];
export const MOCK_SOURCES: readonly MockSource[] = ["self", "peer", "interviewing.io", "formation", "other"];

export type MockValue = {
  date: string;
  kind: MockKind;
  source: MockSource;
  durationMin: number | null;
  scores: number[];
  overall: number;
  notes: string;
};

/** The /mocks form: scores arrive as s0..s3. */
export function parseMockForm(f: Form): Parsed<MockValue> {
  const errors: Record<string, string> = {};
  const date = text(f, "date");
  if (!isValidDay(date)) errors.date = "Pick the date of the round.";
  const kind = text(f, "kind") as MockKind;
  if (!MOCK_KINDS.includes(kind)) errors.kind = "Pick coding, design or behavioral.";
  const source = text(f, "source") as MockSource;
  if (!MOCK_SOURCES.includes(source)) errors.source = "Pick who ran it.";
  const rawDuration = text(f, "durationMin");
  const durationMin = rawDuration === "" ? null : Number(rawDuration);
  if (durationMin !== null && !(Number.isInteger(durationMin) && durationMin >= 1 && durationMin <= 600)) {
    errors.durationMin = "Minutes between 1 and 600.";
  }
  const scores = [0, 1, 2, 3].map((i) => Number(text(f, `s${i}`) || NaN));
  const overall = mockOverall(scores);
  if (overall === null) errors.scores = "Score all four rows, 1 to 4.";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { date, kind, source, durationMin, scores, overall: overall!, notes: text(f, "notes") } };
}

export type StoryValue = {
  title: string;
  tags: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  ready: boolean;
  timeAway: boolean;
};

/** The /stories form. Tags are comma separated and stored normalised. */
export function parseStoryForm(f: Form): Parsed<StoryValue> {
  const title = text(f, "title", 120);
  if (!title) return { ok: false, errors: { title: "Give the story a short title." } };
  const tags = text(f, "tags", 300)
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .join(", ");
  return {
    ok: true,
    value: {
      title,
      tags,
      situation: text(f, "situation"),
      task: text(f, "task"),
      action: text(f, "action"),
      result: text(f, "result"),
      ready: f.ready === "on",
      timeAway: f.timeAway === "on",
    },
  };
}
