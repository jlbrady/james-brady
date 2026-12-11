import { useState } from "react";
import { addDays, shortDate } from "@/lib/domain/dates";
import type { Attempt, Checkin, Day, Outcome, PlanItem } from "@/lib/domain/types";

type Props = {
  index: number;
  title: string;
  note: string;
  firstDay: Day;
  items: PlanItem[];
  latest: ReadonlyMap<string, Attempt>;
  /** Attempt ids the server has confirmed (optimistic ones cannot be edited yet). */
  savedIds: ReadonlySet<number>;
  designDone: Set<string>;
  checkin: Checkin | undefined;
  checkinOpen: boolean;
  open: boolean;
  onToggle: (open: boolean) => void;
  onProblem: (itemId: string, pressed: Outcome) => void;
  onAttempt: (id: number, patch: { minutes?: number | null; outLoud?: boolean | null }) => void;
  onDesign: (itemId: string, done: boolean) => void;
  onCheckin: (c: Checkin) => Promise<boolean>;
};

export function WeekSection(p: Props) {
  const problems = p.items.filter((i) => i.kind === "problem");
  const design = p.items.filter((i) => i.kind === "design");
  const done = problems.filter((i) => p.latest.has(i.id)).length + design.filter((i) => p.designDone.has(i.id)).length;

  return (
    <details
      id={`week-${p.index + 1}`}
      className="mb-2.5 rounded-[14px] border border-line bg-panel"
      open={p.open}
      onToggle={(e) => p.onToggle(e.currentTarget.open)}
    >
      <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto_auto] items-baseline gap-x-4 gap-y-1.5 px-[18px] py-3.5 max-[600px]:grid-cols-[auto_minmax(0,1fr)_auto] [&::-webkit-details-marker]:hidden">
        <span className="font-display text-full">Week {p.index + 1}</span>
        <span className="font-bold">
          {p.title}
          {p.checkinOpen && (
            <span className="ml-2 rounded-md bg-[#1a2766] px-2 py-0.5 text-[13px] font-medium whitespace-nowrap text-min">
              Check-in open
            </span>
          )}
        </span>
        <span className="whitespace-nowrap text-sm text-mut max-[600px]:col-[2/4] max-[600px]:row-[2]">
          {shortDate(p.firstDay)} to {shortDate(addDays(p.firstDay, 6))}
        </span>
        <span className="whitespace-nowrap text-sm font-bold">
          {done}/{problems.length + design.length}
        </span>
      </summary>
      <p className="mx-[18px] mb-2 text-mut">{p.note}</p>
      <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-x-8 gap-y-5 px-[18px] pt-1 pb-[18px] max-[760px]:grid-cols-1">
        <div>
          <h3 className="my-2 font-display text-lg">Coding</h3>
          <ul>
            {problems.map((item) => {
              const a = p.latest.get(item.id);
              return (
                <ProblemRow
                  key={item.id}
                  item={item}
                  attempt={a ?? null}
                  editable={!!a && p.savedIds.has(a.seq)}
                  onPress={p.onProblem}
                  onAttempt={p.onAttempt}
                />
              );
            })}
          </ul>
        </div>
        <div>
          <h3 className="my-2 font-display text-lg">System design</h3>
          <ul>
            {design.map((item) => {
              const on = p.designDone.has(item.id);
              return (
                <li key={item.id} className="flex items-start gap-2 border-t border-line py-1.5">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => p.onDesign(item.id, !on)}
                    className={`flex min-h-9 flex-1 cursor-pointer items-start gap-2.5 py-1 text-left ${on ? "text-mut" : ""}`}
                  >
                    <span
                      className={`mt-0.5 size-5 flex-none rounded-[5px] border-2 ${on ? "border-min bg-min" : "border-mut"}`}
                    />
                    <span>{item.title}</span>
                  </button>
                  {item.url && (
                    <a className="pt-1.5 text-sm whitespace-nowrap" href={item.url} target="_blank" rel="noopener">
                      Read
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          <CheckinForm week={p.index + 1} initial={p.checkin} onSave={p.onCheckin} />
        </div>
      </div>
    </details>
  );
}

function ProblemRow({
  item,
  attempt,
  editable,
  onPress,
  onAttempt,
}: {
  item: PlanItem;
  attempt: Attempt | null;
  editable: boolean;
  onPress: (itemId: string, pressed: Outcome) => void;
  onAttempt: Props["onAttempt"];
}) {
  const status = attempt?.outcome ?? null;
  const solved = status === "solved" || status === "resolved";
  return (
    <li className="border-t border-line py-[7px]">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        <span className={`w-[3.2em] text-[13px] ${item.difficulty === "M" ? "text-[#ffd27a]" : "text-mut"}`}>
          {item.difficulty === "E" ? "Easy" : "Med"}
        </span>
        <a
          href={item.url ?? undefined}
          target="_blank"
          rel="noopener"
          className={`flex-[1_1_12em] decoration-line ${status ? "text-mut" : "text-ink"}`}
        >
          {item.title}
        </a>
        <span className="flex gap-1.5">
          <button
            type="button"
            aria-pressed={solved}
            className={`btn-sm ${solved ? "on-full" : ""}`}
            onClick={() => onPress(item.id, "solved")}
          >
            {status === "resolved" ? "Re-solved" : "Solved"}
          </button>
          <button
            type="button"
            aria-pressed={status === "needed_help"}
            className={`btn-sm ${status === "needed_help" ? "on-min" : ""}`}
            onClick={() => onPress(item.id, "needed_help")}
          >
            Needed help
          </button>
        </span>
      </div>
      {attempt && <AttemptDetails key={attempt.seq} attempt={attempt} editable={editable} onAttempt={onAttempt} />}
    </li>
  );
}

/** Minutes taken and whether it was talked through out loud, for the latest attempt. */
function AttemptDetails({
  attempt,
  editable,
  onAttempt,
}: {
  attempt: Attempt;
  editable: boolean;
  onAttempt: Props["onAttempt"];
}) {
  const [minutes, setMinutes] = useState(attempt.minutes ? String(attempt.minutes) : "");
  const outLoud = !!attempt.outLoud;
  const id = `min-${attempt.seq}`;

  function saveMinutes(raw: string) {
    const n = raw.trim() === "" ? null : Number(raw);
    if (n !== null && !(Number.isInteger(n) && n >= 1 && n <= 600)) return;
    if (n === (attempt.minutes ?? null)) return;
    onAttempt(attempt.seq, { minutes: n });
  }

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 pl-[calc(3.2em+10px)] text-[13px] text-mut">
      <label htmlFor={id} className="flex items-center gap-1.5">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={600}
          placeholder="–"
          disabled={!editable}
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          onBlur={(e) => saveMinutes(e.currentTarget.value)}
          className="w-14 rounded-md border border-line bg-bg px-1.5 py-1 text-ink disabled:opacity-50"
        />
        min
      </label>
      <button
        type="button"
        aria-pressed={outLoud}
        disabled={!editable}
        onClick={() => onAttempt(attempt.seq, { outLoud: !outLoud })}
        className={`btn-sm min-h-7 px-2 text-[13px] disabled:opacity-50 ${outLoud ? "on-min" : ""}`}
      >
        Out loud
      </button>
    </div>
  );
}

const EMPTY: Checkin = { wentWell: "", stuck: "", nextWeek: "", confCoding: null, confDesign: null, confBehavioral: null };

const RATINGS = [
  ["confCoding", "Coding"],
  ["confDesign", "System design"],
  ["confBehavioral", "Behavioral"],
] as const;

const FIELDS = [
  ["wentWell", "What went well"],
  ["stuck", "What is stuck"],
  ["nextWeek", "Next week"],
] as const;

function CheckinForm({
  week,
  initial,
  onSave,
}: {
  week: number;
  initial: Checkin | undefined;
  onSave: (c: Checkin) => Promise<boolean>;
}) {
  const [c, setC] = useState<Checkin>(initial ?? EMPTY);
  const [saved, setSaved] = useState<Checkin>(initial ?? EMPTY);
  const [note, setNote] = useState("");
  const dirty = JSON.stringify(c) !== JSON.stringify(saved);

  async function save() {
    setNote("Saving…");
    if (await onSave(c)) {
      setSaved(c);
      setNote("Saved");
    } else {
      setNote("Not saved yet. Try again in a moment.");
    }
  }

  return (
    <fieldset className="mt-4">
      <legend className="mb-1 font-bold">Sunday check-in</legend>
      {FIELDS.map(([key, label]) => (
        <label key={key} className="mt-2 block text-sm text-mut">
          {label}
          <textarea
            rows={2}
            maxLength={2000}
            value={c[key]}
            onChange={(e) => {
              const v = e.target.value;
              setC((prev) => ({ ...prev, [key]: v }));
              setNote("");
            }}
            className="mt-1 w-full rounded-[10px] border-[1.5px] border-line bg-bg p-2.5 text-base leading-snug text-ink"
          />
        </label>
      ))}
      <p className="mt-3 text-sm text-mut">Confidence, 1 to 5</p>
      {RATINGS.map(([key, label]) => (
        <div key={key} className="mt-1.5 flex flex-wrap items-center gap-2" role="group" aria-label={`${label} confidence`}>
          <span className="w-28 text-sm">{label}</span>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={c[key] === n}
              onClick={() => {
                setC((prev) => ({ ...prev, [key]: prev[key] === n ? null : n }));
                setNote("");
              }}
              className={`btn-sm min-w-9 ${c[key] === n ? "on-full" : ""}`}
            >
              {n}
            </button>
          ))}
        </div>
      ))}
      <div className="mt-3 flex items-center gap-3">
        <button type="button" className="btn on-min" disabled={!dirty} onClick={save}>
          Save check-in
        </button>
        <span className="text-[13px] text-mut" aria-live="polite">
          {note}
        </span>
      </div>
      <span className="sr-only">Week {week}</span>
    </fieldset>
  );
}
