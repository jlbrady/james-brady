/** A calendar day in America/New_York, as YYYY-MM-DD. */
export type Day = string;

export type LogKind = "full" | "min";
export type Logs = Readonly<Record<Day, LogKind>>;

export type Plan = {
  start: Day;
  end: Day;
  /** Planned days off, day to label. */
  holidays: Readonly<Record<Day, string>>;
};

export type ItemKind = "problem" | "design";

export type PlanItem = {
  id: string;
  kind: ItemKind;
  week: number;
  position: number;
  title: string;
  difficulty: "E" | "M" | null;
  url: string | null;
};

export type Outcome = "solved" | "needed_help" | "resolved";

export type Attempt = {
  itemId: string;
  date: Day;
  outcome: Outcome;
  /** Monotonic order (the row id). The highest seq is the latest attempt. */
  seq: number;
  minutes?: number | null;
  outLoud?: boolean | null;
};

export type Checkin = {
  wentWell: string;
  stuck: string;
  nextWeek: string;
  confCoding: number | null;
  confDesign: number | null;
  confBehavioral: number | null;
};
