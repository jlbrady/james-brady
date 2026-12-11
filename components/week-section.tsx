import { useState } from "react";
import { shortDate, addDays } from "@/lib/domain/dates";
import type { Day, Outcome, PlanItem } from "@/lib/domain/types";

type Props = {
  index: number;
  title: string;
  note: string;
  firstDay: Day;
  items: PlanItem[];
  statuses: Record<string, Outcome>;
  designDone: Set<string>;
  checkin: string;
  open: boolean;
  onToggle: (open: boolean) => void;
  onProblem: (itemId: string, pressed: Outcome) => void;
  onDesign: (itemId: string, done: boolean) => void;
  onCheckin: (text: string) => Promise<boolean>;
};

export function WeekSection(p: Props) {
  const problems = p.items.filter((i) => i.kind === "problem");
  const design = p.items.filter((i) => i.kind === "design");
  const done = problems.filter((i) => p.statuses[i.id]).length + design.filter((i) => p.designDone.has(i.id)).length;

  return (
    <details
      className="mb-2.5 rounded-[14px] border border-line bg-panel"
      open={p.open}
      onToggle={(e) => p.onToggle(e.currentTarget.open)}
    >
      <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto_auto] items-baseline gap-x-4 gap-y-1.5 px-[18px] py-3.5 max-[600px]:grid-cols-[auto_minmax(0,1fr)_auto] [&::-webkit-details-marker]:hidden">
        <span className="font-display text-full">Week {p.index + 1}</span>
        <span className="font-bold">{p.title}</span>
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
            {problems.map((item) => (
              <ProblemRow key={item.id} item={item} status={p.statuses[item.id] ?? null} onPress={p.onProblem} />
            ))}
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
          <Checkin week={p.index + 1} initial={p.checkin} onSave={p.onCheckin} />
        </div>
      </div>
    </details>
  );
}

function ProblemRow({
  item,
  status,
  onPress,
}: {
  item: PlanItem;
  status: Outcome | null;
  onPress: (itemId: string, pressed: Outcome) => void;
}) {
  const solved = status === "solved" || status === "resolved";
  return (
    <li className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-t border-line py-[7px]">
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
    </li>
  );
}

function Checkin({ week, initial, onSave }: { week: number; initial: string; onSave: (text: string) => Promise<boolean> }) {
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [note, setNote] = useState("");
  const id = `checkin-${week}`;

  async function save() {
    if (text === saved) return;
    setNote("Saving…");
    if (await onSave(text)) {
      setSaved(text);
      setNote("Saved");
    } else {
      setNote("Not saved yet. Try again in a moment.");
    }
  }

  return (
    <>
      <label className="mt-4 mb-1.5 block font-bold" htmlFor={id}>
        Sunday check-in
      </label>
      <textarea
        id={id}
        rows={3}
        maxLength={2000}
        placeholder="What went well, what is stuck"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={save}
        className="w-full rounded-[10px] border-[1.5px] border-line bg-bg p-2.5 text-base leading-snug text-ink"
      />
      <p className="min-h-[1.2em] text-[13px] text-mut" aria-live="polite">
        {note}
      </p>
    </>
  );
}
