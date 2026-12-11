import { Fragment } from "react";
import { dayStatus, type DayStatus } from "@/lib/domain/calendar";
import { longDate, planDays, shortDate, WEEKDAYS } from "@/lib/domain/dates";
import type { Day, Logs, Plan } from "@/lib/domain/types";

const LABEL: Record<DayStatus, string> = {
  full: "Full",
  min: "25 min",
  missed: "Missed",
  holiday: "Off",
  weekend: "Optional",
  open: "",
};

type Props = {
  plan: Plan;
  logs: Logs;
  today: Day;
  selected: Day | null;
  /** Leave out for a read-only calendar (the public page). */
  onSelect?: (day: Day) => void;
};

export function Calendar({ plan, logs, today, selected, onSelect }: Props) {
  return (
    <div>
      <div
        role="group"
        aria-label="Six week calendar"
        className="grid grid-cols-[4.2em_repeat(7,minmax(0,1fr))] gap-[3px] max-[520px]:grid-cols-[2.4em_repeat(7,minmax(0,1fr))]"
      >
        <div />
        {WEEKDAYS.map((d) => (
          <div key={d} className="pb-1 text-center text-xs font-semibold text-mut">
            {d}
          </div>
        ))}
        {planDays(plan).map(({ day, week, dow }) => {
          const status = dayStatus(day, today, logs, plan);
          const holiday = plan.holidays[day];
          const cls = ["cell", status, day === today && "today", day === selected && "selected"]
            .filter(Boolean)
            .join(" ");
          const label = `${longDate(day)}${holiday ? `, ${holiday}` : ""}: ${LABEL[status] || "not logged"}`;
          return (
            <Fragment key={day}>
              {dow === 0 && (
                <div className="flex flex-col justify-center text-xs leading-tight text-mut">
                  <b className="font-display text-[13px] font-semibold text-ink">
                    <span className="max-[520px]:hidden">Week </span>
                    <span className="min-[521px]:hidden">W</span>
                    {week + 1}
                  </b>
                  <span className="max-[520px]:hidden">{shortDate(day)}</span>
                </div>
              )}
              {onSelect ? (
                <button
                  type="button"
                  className={cls}
                  aria-pressed={day === selected}
                  aria-label={label}
                  onClick={() => onSelect(day)}
                >
                  <span>{Number(day.slice(8))}</span>
                  <small>{LABEL[status]}</small>
                </button>
              ) : (
                <div className={`${cls} cursor-default`} aria-label={label} role="img">
                  <span>{Number(day.slice(8))}</span>
                  <small>{LABEL[status]}</small>
                </div>
              )}
            </Fragment>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-mut">
        <Swatch className="bg-accent">Full session</Swatch>
        <Swatch className="bg-tint">Minimum, 25 min</Swatch>
        <Swatch className="swatch-holiday">Planned day off</Swatch>
        <Swatch className="outline-1 -outline-offset-1 outline-faint outline-dashed">Missed weekday</Swatch>
      </div>
    </div>
  );
}

function Swatch({ className, children }: { className: string; children: string }) {
  return (
    <span>
      <i className={`mr-1.5 inline-block size-3 align-[-1px] ${className}`} />
      {children}
    </span>
  );
}
