import type { PlanItem } from "./types.ts";

/** Minimal RFC 4180 parser: quoted fields, doubled quotes, LF or CRLF rows. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f !== ""));
}

const LEETCODE = "https://leetcode.com/problems/";

/** seed/plan.csv: week,kind,id,title,difficulty,url */
export function parsePlanCsv(text: string): PlanItem[] {
  const [header, ...rows] = parseCsv(text);
  if (header.join(",") !== "week,kind,id,title,difficulty,url") {
    throw new Error(`Unexpected plan.csv header: ${header.join(",")}`);
  }
  const positions = new Map<string, number>();
  return rows.map((r, n) => {
    const [weekRaw, kind, id, title, difficulty, url] = r;
    const week = Number(weekRaw);
    const where = `plan.csv row ${n + 2}`;
    if (!Number.isInteger(week) || week < 1 || week > 6) throw new Error(`${where}: bad week ${weekRaw}`);
    if (kind !== "problem" && kind !== "design") throw new Error(`${where}: bad kind ${kind}`);
    if (difficulty !== "" && difficulty !== "E" && difficulty !== "M") {
      throw new Error(`${where}: bad difficulty ${difficulty}`);
    }
    if (!id || !title) throw new Error(`${where}: missing id or title`);
    const key = `${week}:${kind}`;
    const position = positions.get(key) ?? 0;
    positions.set(key, position + 1);
    return {
      id,
      kind,
      week,
      position,
      title,
      difficulty: difficulty === "" ? null : difficulty,
      url: url || (kind === "problem" ? `${LEETCODE}${id}/` : null),
    };
  });
}
