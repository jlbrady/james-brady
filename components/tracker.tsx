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

const BANNER: Record<Exclude<Banner, null>, { text: string; tone: string }> = {
  prestart: {
    text: "Starts Monday, Dec 14. Before then: make a LeetCode account, pick Python, and skim the first page of the design guide.",
    tone: "bg-[#1a2766]",
  },
  nudge: {
    text: "Last planned day slipped. That is fine once. Today is the one that counts, and 25 minutes is enough.",
    tone: "bg-[#1a2766]",
  },
  logged: { text: "Today is logged. Nice.", tone: "bg-[#3a3a12] text-[#fff6b0]" },
  done: { text: "Phase 1 is done. Book the mock and see where you stand.", tone: "bg-[#1a2766]" },
};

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

  return (
    <>
      <section className={band}>
        {/* Laptop: calendar left, today panel and stats right.
            Phone: title, today panel, calendar, stats, so logging today needs no scrolling. */}
        <div
          className={`${wrap} grid grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] items-start gap-[clamp(20px,3vw,40px)] max-[860px]:flex max-[860px]:flex-col max-[860px]:items-stretch`}
        >
          <div className="max-[860px]:contents">
            <div className="order-1">
              <h1 className="font-display text-[clamp(32px,5vw,48px)] leading-[1.05] tracking-tight text-balance">
                Phase 1: rebuild coding and design
              </h1>
              <p className="mt-2 mb-5 max-w-[60ch] text-mut max-[860px]:mb-0">
                Six weeks, {shortDate(plan.start)} to {shortDate(plan.end)}. Coding by pattern, system design by
                framework, about two hours on weekdays. Tap a day to log it.
              </p>
            </div>
            <div className="order-3">
              <Calendar plan={plan} logs={view.logs} today={today} selected={selected} onSelect={setSelected} />
            </div>
          </div>

          <aside className="grid gap-3.5 max-[860px]:contents">
            {bannerKind && (
              <p className={`order-2 rounded-xl px-3.5 py-3 font-medium ${BANNER[bannerKind].tone}`}>
                {BANNER[bannerKind].text}
              </p>
            )}
            <div className="card order-2">
              <h2 className="mb-3 font-display text-[22px] leading-tight tracking-tight">
                {longDate(selected)}
                {selected === today && " (today)"}
                {holiday && ` · ${holiday}`}
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={selectedLog === "full"}
                  className={`btn ${selectedLog === "full" ? "on-full" : ""}`}
                  onClick={() => log("full")}
                >
                  Full session
                </button>
                <button
                  type="button"
                  aria-pressed={selectedLog === "min"}
                  className={`btn ${selectedLog === "min" ? "on-min" : ""}`}
                  onClick={() => log("min")}
                >
                  Minimum, 25 min
                </button>
                {selectedLog && (
                  <button type="button" className="btn text-mut" onClick={() => log("clear")}>
                    Clear
                  </button>
                )}
              </div>
              {selected !== today && inPlan && (
                <button
                  type="button"
                  className="mt-3 cursor-pointer text-sm text-min underline"
                  onClick={() => setSelected(today)}
                >
                  Back to today
                </button>
              )}
            </div>
            <div className="card order-4">
              <Big value={st.streak}>weekday streak</Big>
              <Big value={st.shownUp}>days shown up of {st.plannedSoFar} planned so far</Big>
              <Bar label="Coding problems worked" value={st.problemsWorked} total={st.problemsTotal} />
              <Bar label="Design topics done" value={st.designDone} total={st.designTotal} />
              <p className="mt-3 min-h-[1.2em] text-[13px] text-mut" aria-live="polite">
                {status}
              </p>
            </div>
          </aside>
        </div>
      </section>

      {children}

      <section className={band}>
        <div className={wrap}>
          <h2 className="mb-3.5 font-display text-[28px] leading-none tracking-tight">
            Redo list <span className="text-mut">{redo.length}</span>
          </h2>
          {redo.length ? (
            <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-2">
              {redo.map((r) => (
                <li
                  key={r.item.id}
                  className="flex items-center justify-between gap-2.5 rounded-[10px] border border-line bg-panel px-3 py-2"
                >
                  <span>
                    <a href={r.item.url ?? undefined} target="_blank" rel="noopener">
                      {r.item.title}
                    </a>
                    <span className="block text-[13px] text-mut">
                      {r.isDue ? "Ready to redo" : `Redo from ${shortDate(r.due)}`}
                    </span>
                  </span>
                  <button type="button" className="btn-sm" onClick={() => pressProblem(r.item.id, "resolved")}>
                    Re-solved it
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-mut">Empty for now. Problems you mark &ldquo;needed help&rdquo; land here.</p>
          )}
        </div>
      </section>

      <section className={band}>
        <div className={wrap}>
          <h2 className="mb-3.5 font-display text-[28px] leading-none tracking-tight">The six weeks</h2>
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
      </section>
    </>
  );
}

function Big({ value, children }: { value: number; children: ReactNode }) {
  return (
    <div className="mb-2 flex items-baseline gap-2.5">
      <b className="font-display text-4xl leading-none text-full">{value}</b>
      <span className="text-mut">{children}</span>
    </div>
  );
}

function Bar({ label, value, total }: { label: string; value: number; total: number }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="mt-3">
      <div className="flex justify-between gap-2 text-[15px]">
        <span>{label}</span>
        <b className="whitespace-nowrap">
          {value}
          <span className="font-normal text-mut"> / {total}</span>
        </b>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-md bg-bg">
        <div className="h-full rounded-md bg-min transition-[width] duration-400" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
