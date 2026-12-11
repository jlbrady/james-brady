"use client";

import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useState, useTransition, type ReactNode } from "react";
import { logDay, markProblem, saveCheckin, setDesignDone, updateAttempt } from "@/app/actions";
import type { TrackerData } from "@/lib/db/queries";
import { banner, type Banner } from "@/lib/domain/calendar";
import { addDays, longDate, shortDate, weekOf } from "@/lib/domain/dates";
import { WEEKS } from "@/lib/domain/phase1";
import { latestAttempts, problemAction, redoList } from "@/lib/domain/problems";
import { checkinOpen } from "@/lib/domain/reminders";
import { stats } from "@/lib/domain/stats";
import type { Checkin, Day, LogKind, Outcome } from "@/lib/domain/types";
import { Calendar } from "./calendar";
import { band, wrap } from "./layout";
import { WeekSection } from "./week-section";

type Change =
  | { type: "log"; day: Day; kind: LogKind | "clear" }
  | { type: "problem"; itemId: string; pressed: Outcome; today: Day }
  | { type: "design"; itemId: string; done: boolean }
  | { type: "attempt"; id: number; patch: { minutes?: number | null; outLoud?: boolean | null } };

/** Mirror of the server actions, applied instantly while the save is in flight. */
function apply(d: TrackerData, c: Change): TrackerData {
  switch (c.type) {
    case "log": {
      const logs = { ...d.logs };
      if (c.kind === "clear") delete logs[c.day];
      else logs[c.day] = c.kind;
      return { ...d, logs };
    }
    case "problem": {
      const mine = d.attempts.filter((a) => a.itemId === c.itemId);
      const latest = mine.reduce<(typeof mine)[number] | null>((m, a) => (!m || a.seq > m.seq ? a : m), null);
      const action = problemAction(latest?.outcome ?? null, c.pressed);
      if (action === "undo") return { ...d, attempts: d.attempts.filter((a) => a !== latest) };
      const seq = Math.max(0, ...d.attempts.map((a) => a.seq)) + 1;
      return { ...d, attempts: [...d.attempts, { itemId: c.itemId, date: c.today, outcome: action.add, seq }] };
    }
    case "design": {
      const rest = d.designDone.filter((id) => id !== c.itemId);
      return { ...d, designDone: c.done ? [...rest, c.itemId] : rest };
    }
    case "attempt":
      return { ...d, attempts: d.attempts.map((a) => (a.seq === c.id ? { ...a, ...c.patch } : a)) };
  }
}

/** Calm notes shown under the headline. "logged" needs none: the log panel says it. */
const BANNER: Partial<Record<Exclude<Banner, null>, string>> = {
  prestart:
    "Starts Monday, Dec 14. Before then: make a LeetCode account, pick Python, and skim the first page of the design guide.",
  nudge: "Last planned day slipped. That is fine once. Today is the one that counts, and 25 minutes is enough.",
  done: "Phase 1 is done. Book the mock and see where you stand.",
};

/** "Thursday, December 17" for a YYYY-MM-DD day. */
const fullDate = (day: Day) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

type Props = { data: TrackerData; today: Day; children?: ReactNode };

export function Tracker({ data, today, children }: Props) {
  const router = useRouter();
  const [view, change] = useOptimistic(data, apply);
  const [, startTransition] = useTransition();
  const [status, setStatus] = useState("");
  const { plan } = view;
  const inPlan = today >= plan.start && today <= plan.end;
  const [selected, setSelected] = useState<Day>(inPlan ? today : plan.start);
  const currentWeek = today < plan.start ? 0 : today > plan.end ? 5 : weekOf(today, plan);
  const [openWeeks, setOpenWeeks] = useState(() => new Set([currentWeek]));

  // Phones keep tabs open for days: refetch when the page comes back so "today" is right.
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);

  function run(c: Change, save: () => Promise<void>) {
    startTransition(async () => {
      change(c);
      setStatus("Saving…");
      try {
        await save();
        setStatus("Saved");
      } catch {
        setStatus("Not saved yet. Try again in a moment.");
      }
    });
  }

  const st = stats(today, view.logs, plan, view.items, view.attempts, view.designDone);
  const latest = latestAttempts(view.attempts);
  const savedIds = new Set(data.attempts.map((a) => a.seq));
  const redo = redoList(view.items, view.attempts, today);
  const designDone = new Set(view.designDone);
  const bannerKind = banner(today, view.logs, plan);
  const selectedLog = view.logs[selected];
  const holiday = plan.holidays[selected];

  const log = (kind: LogKind | "clear") =>
    run({ type: "log", day: selected, kind }, () => logDay(selected, kind));
  const pressProblem = (itemId: string, pressed: Outcome) =>
    run({ type: "problem", itemId, pressed, today }, () => markProblem(itemId, pressed));
  const tickDesign = (itemId: string, done: boolean) =>
    run({ type: "design", itemId, done }, () => setDesignDone(itemId, done));
  const editAttempt = (id: number, patch: { minutes?: number | null; outLoud?: boolean | null }) =>
    run({ type: "attempt", id, patch }, () => updateAttempt(id, patch));
  const saveNote = async (week: number, c: Checkin) => {
    try {
      await saveCheckin(week, c);
      return true;
    } catch {
      return false;
    }
  };

  const phase = today < plan.start ? "before" : today > plan.end ? "after" : "during";
  const week = WEEKS[currentWeek];
  const headline =
    phase === "before" ? "Phase 1: rebuild coding and design" : phase === "after" ? "Phase 1 is done" : week.title;
  const eyebrow =
    phase === "during"
      ? `${fullDate(today)} · Week ${currentWeek + 1} of 6`
      : phase === "before"
        ? `Starts ${fullDate(plan.start)}`
        : `${shortDate(plan.start)} to ${shortDate(plan.end)}`;
  const lead =
    phase === "during"
      ? week.note
      : `Six weeks, ${shortDate(plan.start)} to ${shortDate(plan.end)}. Coding by pattern, system design by framework, about two hours on weekdays.`;
  const note = bannerKind ? BANNER[bannerKind] : undefined;
  const dayName = selected === today ? "today" : longDate(selected);
  const otherKind: LogKind = selectedLog === "full" ? "min" : "full";

  return (
    <>
      <header className={`${band} pb-0`}>
        <div className={wrap}>
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-7 border-b border-line pb-8">
            <div className="flex-[1_1_480px]">
              <p className="mb-3 text-sm font-medium text-mut">{eyebrow}</p>
              <h1 className="font-display text-[clamp(36px,6vw,60px)] leading-[1.02] font-semibold tracking-[-0.03em] text-balance">
                {headline}.
              </h1>
              <p className="mt-3.5 max-w-[50ch] text-mut">{lead}</p>
            </div>

            <section aria-label={`Log ${dayName}`} className="w-full flex-[0_1_380px]">
              <p className="kicker mb-2.5">
                Log {dayName}
                {holiday && <span className="font-medium tracking-normal text-mut normal-case"> · {holiday}</span>}
              </p>
              {selectedLog ? (
                <div className="border-t-[3px] border-accent pt-3">
                  <p className="font-display text-[22px] font-semibold">
                    Logged: {selectedLog === "full" ? "full session" : "minimum"}.
                  </p>
                  <div className="mt-1 flex flex-wrap gap-x-5">
                    <button type="button" className="min-h-11 cursor-pointer font-semibold text-accent underline underline-offset-4" onClick={() => log(otherKind)}>
                      Change to {otherKind === "full" ? "full session" : "minimum"}
                    </button>
                    <button type="button" className="min-h-11 cursor-pointer font-semibold text-mut underline underline-offset-4" onClick={() => log("clear")}>
                      Clear
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-2">
                  <button type="button" className="btn primary h-[52px] justify-between px-[18px] text-base" onClick={() => log("full")}>
                    Full session <span aria-hidden="true">→</span>
                  </button>
                  <button type="button" className="btn h-[52px] justify-between px-[18px] text-base" onClick={() => log("min")}>
                    Minimum, 25 minutes <span aria-hidden="true">→</span>
                  </button>
                </div>
              )}
              <p className="mt-2 flex min-h-[1.4em] justify-between gap-3 text-[13px] text-mut">
                <span aria-live="polite">{status}</span>
                {selected !== today && inPlan && (
                  <button type="button" className="cursor-pointer font-semibold text-accent underline" onClick={() => setSelected(today)}>
                    Back to today
                  </button>
                )}
              </p>
            </section>
          </div>

          {note && (
            <p className="mt-6 flex flex-wrap gap-x-3 border-t-[3px] border-ink pt-3">
              <span className="kicker pt-0.5">Note</span>
              <span className="flex-1">{note}</span>
            </p>
          )}

          <dl className="grid grid-cols-4 border-b border-line max-[700px]:grid-cols-2">
            <Big label="Weekday streak" value={st.streak} />
            <Big label={`Days shown up of ${st.plannedSoFar} so far`} value={st.shownUp} />
            <Big label="Problems worked" value={st.problemsWorked} total={st.problemsTotal} />
            <Big label="Design topics done" value={st.designDone} total={st.designTotal} />
          </dl>
        </div>
      </header>

      <section className={band}>
        <div className={`${wrap} grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-start gap-x-12 gap-y-10 max-[960px]:grid-cols-1`}>
          <div>
            <h2 className="mb-4 font-display text-[22px] font-semibold tracking-tight">Six weeks</h2>
            <Calendar plan={plan} logs={view.logs} today={today} selected={selected} onSelect={setSelected} />
          </div>
          <div>
            <h2 className="mb-4 flex items-baseline justify-between font-display text-[22px] font-semibold tracking-tight">
              Redo list <span className="font-sans text-sm font-normal text-mut">{redo.length} waiting</span>
            </h2>
            <ul className="border-t-[3px] border-ink">
              {redo.map((r) => (
                <li key={r.item.id} className="flex items-center gap-3 border-b border-line py-3">
                  <span className="flex-1">
                    <a href={r.item.url ?? undefined} target="_blank" rel="noopener" className="font-medium text-ink no-underline hover:underline">
                      {r.item.title}
                    </a>
                    <span className={`block text-[13px] ${r.isDue ? "font-semibold text-warn" : "text-mut"}`}>
                      {r.isDue ? "Ready to redo" : `Redo from ${shortDate(r.due)}`}
                    </span>
                  </span>
                  <button type="button" className="btn-sm" onClick={() => pressProblem(r.item.id, "resolved")}>
                    Re-solved it
                  </button>
                </li>
              ))}
            </ul>
            {!redo.length && (
              <p className="pt-3 text-mut">Empty for now. Problems you mark &ldquo;needed help&rdquo; land here.</p>
            )}
          </div>
        </div>
      </section>

      <section className={`${band} pt-0`}>
        <div className={wrap}>
          <h2 className="mb-4 font-display text-[22px] font-semibold tracking-tight">The six weeks</h2>
          <div className="border-t-[3px] border-ink">
            {WEEKS.map((w, i) => (
              <WeekSection
                key={i}
                index={i}
                title={w.title}
                note={w.note}
                firstDay={addDays(plan.start, i * 7)}
                items={view.items.filter((it) => it.week === i + 1)}
                latest={latest}
                savedIds={savedIds}
                designDone={designDone}
                checkin={view.checkins[i + 1]}
                checkinOpen={checkinOpen(i + 1, today, plan, view.checkins[i + 1])}
                open={openWeeks.has(i)}
                onToggle={(open) =>
                  setOpenWeeks((s) => {
                    const next = new Set(s);
                    if (open) next.add(i);
                    else next.delete(i);
                    return next;
                  })
                }
                onProblem={pressProblem}
                onAttempt={editAttempt}
                onDesign={tickDesign}
                onCheckin={(c) => saveNote(i + 1, c)}
              />
            ))}
          </div>
        </div>
      </section>

      {children}
    </>
  );
}

function Big({ label, value, total }: { label: string; value: number; total?: number }) {
  return (
    <div className="flex flex-col-reverse justify-end border-line py-6 pr-6 not-first:pl-6 not-last:border-r max-[700px]:nth-2:border-r-0 max-[700px]:nth-3:pl-0 max-[700px]:nth-[n+3]:border-t">
      <dt className="mt-2.5 text-sm text-mut">{label}</dt>
      <dd className="font-display text-[clamp(36px,5vw,48px)] leading-none font-semibold tracking-[-0.03em]">
        {value}
        {total !== undefined && <span className="text-xl text-faint"> / {total}</span>}
      </dd>
    </div>
  );
}
