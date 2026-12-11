import { isValidDay } from "./dates.ts";
import type { Day, ItemKind, LogKind, Outcome } from "./types.ts";

export type ImportResult =
  | {
      ok: true;
      days: { date: Day; kind: LogKind }[];
      attempts: { itemId: string; outcome: Outcome; date: Day }[];
      design: { itemId: string; doneOn: Day }[];
      checkins: { week: number; text: string }[];
      /** "section.key" for every entry that could not be placed. */
      skipped: string[];
    }
  | { ok: false; error: string };

const PROB_OUTCOME: Record<number, Outcome> = { 1: "solved", 2: "needed_help", 3: "resolved" };
const STATE_SCRIPT = /<script[^>]*\bid=["']state["'][^>]*>([\s\S]*?)<\/script>/i;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Parse the Phase 1 artifact tracker's state, `{days, probs, sd, notes}`.
 * Accepts the raw JSON or the whole saved tracker HTML.
 */
export function parseTrackerJson(
  input: string,
  items: readonly { id: string; kind: ItemKind }[],
  importDay: Day,
): ImportResult {
  let text = input.trim();
  if (text.startsWith("<")) {
    const m = STATE_SCRIPT.exec(text);
    if (!m) return { ok: false, error: "That HTML has no tracker state in it." };
    text = m[1];
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "That is not valid JSON." };
  }
  if (!isRecord(data)) return { ok: false, error: "Expected an object with days, probs, sd and notes." };

  const kindOf = new Map(items.map((i) => [i.id, i.kind]));
  const section = (k: string) => (isRecord(data[k]) ? data[k] : {});
  const skipped: string[] = [];

  const days: { date: Day; kind: LogKind }[] = [];
  for (const [date, v] of Object.entries(section("days"))) {
    if (isValidDay(date) && (v === "full" || v === "min")) days.push({ date, kind: v });
    else skipped.push(`days.${date}`);
  }

  const attempts: { itemId: string; outcome: Outcome; date: Day }[] = [];
  for (const [id, v] of Object.entries(section("probs"))) {
    const outcome = typeof v === "number" ? PROB_OUTCOME[v] : undefined;
    if (kindOf.get(id) === "problem" && outcome) attempts.push({ itemId: id, outcome, date: importDay });
    else skipped.push(`probs.${id}`);
  }

  const design: { itemId: string; doneOn: Day }[] = [];
  for (const [id, v] of Object.entries(section("sd"))) {
    if (!v) continue;
    if (kindOf.get(id) === "design") design.push({ itemId: id, doneOn: importDay });
    else skipped.push(`sd.${id}`);
  }

  const checkins: { week: number; text: string }[] = [];
  for (const [k, v] of Object.entries(section("notes"))) {
    const m = /^w([1-6])$/.exec(k);
    if (!m || typeof v !== "string") {
      skipped.push(`notes.${k}`);
      continue;
    }
    if (v.trim()) checkins.push({ week: Number(m[1]), text: v.slice(0, 2000) });
  }

  return { ok: true, days, attempts, design, checkins, skipped };
}
