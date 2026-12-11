import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageTitle } from "@/components/form-bits";
import { band, wrap } from "@/components/layout";
import { LineChart } from "@/components/line-chart";
import { loadEvidence } from "@/lib/db/evidence";
import { longDate, todayET } from "@/lib/domain/dates";

export const metadata: Metadata = { title: "Evidence · Prep tracker" };

/** Cobalt, orange and aqua: validated for colour blindness and contrast on white. */
const SERIES = { blue: "#1f44d6", orange: "#e76624", aqua: "#00a888" };
const WEEKS = ["W1", "W2", "W3", "W4", "W5", "W6"];

export default async function EvidencePage() {
  const today = todayET(new Date());
  const e = await loadEvidence(today);

  return (
    <main className={band}>
      <div className={`${wrap} grid gap-6`}>
        <PageTitle lead="Confidence from evidence you can see. Each gate opens a tier of companies, so applying starts on a schedule instead of waiting until it feels right.">
          Evidence and gates
        </PageTitle>

        <section aria-label="Headline numbers" className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
          <Tile value={`${e.mediums.hits} of ${e.mediums.tries}`} label="Mediums solved without help in 25 minutes or less, last 10 tries" />
          <Tile
            value={e.redo.pct === null ? "–" : `${e.redo.pct}%`}
            label={`Redo re-solve rate (${e.redo.resolved} of ${e.redo.total} problems that needed help)`}
          />
          <Tile
            value={`${e.rounds.count}`}
            label={`Timed design rounds${e.rounds.average !== null ? `, average ${e.rounds.average} of 4` : ""}`}
          />
          <Tile value={`${e.stories.ready} of ${e.stories.target}`} label="Behavioral stories ready" />
        </section>

        {/* Each chart spans four subgrid rows (title, legend, plot, table) so the two line up. */}
        <div className="grid grid-cols-2 gap-3 max-[900px]:grid-cols-1">
          <LineChart
            title="Median minutes per medium, by week"
            series={[{ name: "Median minutes", color: SERIES.blue, values: e.medians.map((m) => m.median) }]}
            xLabels={WEEKS}
            yMin={0}
            yMax={Math.max(60, ...e.medians.map((m) => m.median ?? 0))}
            yTicks={[0, 15, 30, 45, 60]}
            suffix=" min"
            empty="Add minutes to medium attempts to see this."
          />
          <LineChart
            title="Self-rated confidence, 1 to 5, by week"
            series={[
              { name: "Coding", color: SERIES.blue, values: e.confidence.coding },
              { name: "Design", color: SERIES.orange, values: e.confidence.design },
              { name: "Behavioral", color: SERIES.aqua, values: e.confidence.behavioral },
            ]}
            xLabels={WEEKS}
            yMin={1}
            yMax={5}
            yTicks={[1, 2, 3, 4, 5]}
            empty="Ratings from the Sunday check-ins show up here."
          />
        </div>

        <section className="card">
          <h2 className="mb-2 font-display text-[22px] tracking-tight">Timed design rounds</h2>
          {e.rounds.count === 0 ? (
            <p className="text-mut">
              None yet. Log them on <Link href="/mocks">Mocks</Link>.
            </p>
          ) : (
            <ul>
              {e.rounds.rounds.map((r) => (
                <li key={r.id} className="flex justify-between border-t border-line py-1.5">
                  <span>
                    {longDate(r.date)} <span className="text-mut">· {r.source === "self" ? "self" : r.source}</span>
                  </span>
                  <b>{r.overall.toFixed(1)}</b>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="gates">
          <h2 id="gates" className="mb-3 font-display text-[28px] tracking-tight">
            Apply gates
          </h2>
          {/* Each gate spans four subgrid rows (name, title, companies, criteria) so the lists line up. */}
          <div className="grid grid-cols-3 gap-3 max-[1000px]:grid-cols-1">
            {e.gates.map((g) => {
              const met = g.criteria.filter((c) => c.met).length;
              return (
                <article key={g.id} className="card row-span-4 grid grid-rows-subgrid gap-y-0">
                  <p className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-2xl text-ink">Gate {g.id}</span>
                    <span className={`px-2 py-0.5 text-sm font-semibold ${g.open ? "bg-accent text-white" : "bg-panel text-mut"}`}>
                      {g.open ? "Open" : `${met} of ${g.criteria.length}`}
                    </span>
                  </p>
                  <h3 className="mt-1 font-semibold">{g.title}</h3>
                  <p className="text-sm text-mut">
                    {g.opensTo}. Earliest: {g.earliest}.
                  </p>
                  <ul className="mt-3">
                    {g.criteria.map((c) => (
                      <li key={c.label} className="flex items-start gap-2 border-t border-line py-1.5 text-sm">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 size-4 flex-none border-2 ${c.met ? "border-ink bg-ink" : "border-faint"}`}
                        />
                        <span className="flex-1">{c.label}</span>
                        <span className="whitespace-nowrap text-mut">
                          <span className="sr-only">{c.met ? "met: " : "not met yet: "}</span>
                          {c.progress}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
          <p className="mt-3 text-sm text-mut">
            Thresholds, the resume check and Phase 2 live in <Link href="/settings">Settings</Link>.
          </p>
        </section>
      </div>
    </main>
  );
}

function Tile({ value, label }: { value: string; label: ReactNode }) {
  return (
    <div className="card">
      <p className="font-display text-4xl leading-none text-ink">{value}</p>
      <p className="mt-2 text-sm text-mut">{label}</p>
    </div>
  );
}
