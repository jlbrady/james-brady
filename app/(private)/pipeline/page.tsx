import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/form-bits";
import { band, wrap } from "@/components/layout";
import { AddApplicationForm, Phase2Checklist, StageSelect } from "@/components/pipeline-bits";
import { loadEvidence } from "@/lib/db/evidence";
import { loadApplications, loadCompanies, loadPhase2Tasks } from "@/lib/db/pipeline";
import { loadSettings } from "@/lib/db/queries";
import { longDate, shortDate, todayET } from "@/lib/domain/dates";
import { appliedThisWeek, nextStepState, recruiterProgress, STAGES } from "@/lib/domain/pipeline";

export const metadata: Metadata = { title: "Pipeline · Prep tracker" };

export default async function PipelinePage() {
  const today = todayET(new Date());
  const [apps, companies, tasks, evidence, s] = await Promise.all([
    loadApplications(),
    loadCompanies(),
    loadPhase2Tasks(),
    loadEvidence(today),
    loadSettings(),
  ]);
  const gateA = evidence.gates.find((g) => g.id === "A")!;
  const week = appliedThisWeek(apps.map((a) => a.app), today);
  const target = s?.weeklyAppTarget ?? 5;

  return (
    <main className={band}>
      <div className={`${wrap} grid gap-6`}>
        <PageTitle lead="Every application from first look to a decision. Moving a card out of Target dates it today.">Pipeline</PageTitle>

        <section className="card" aria-label="This week">
          {gateA.open ? (
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-display text-4xl leading-none text-full">
                {week.count} of {target}
              </span>
              <span className="text-mut">
                applications sent this week, {shortDate(week.from)} to {shortDate(week.to)}
              </span>
            </p>
          ) : (
            <p className="text-mut">
              The weekly application target shows here once Gate A opens.{" "}
              <Link href="/evidence">
                Gate A: {gateA.criteria.filter((c) => c.met).length} of {gateA.criteria.length} met
              </Link>
              .
            </p>
          )}
        </section>

        <details className="card" open={apps.length === 0}>
          <summary className="cursor-pointer font-display text-[22px] tracking-tight">Add an application</summary>
          <div className="mt-3">
            <AddApplicationForm companies={companies} />
            <p className="mt-3 text-sm text-mut">
              Not on the list? Add it on <Link href="/companies">Companies</Link>.
            </p>
          </div>
        </details>

        <section aria-label="Applications board" className="flex gap-3 overflow-x-auto pb-2 max-[700px]:flex-col max-[700px]:overflow-visible">
          {STAGES.map((stage) => {
            const cards = apps.filter((a) => a.app.stage === stage.id);
            return (
              <div
                key={stage.id}
                className={`w-[250px] flex-none rounded-[14px] border border-line bg-[#0e1a4a] p-2.5 max-[700px]:w-auto ${cards.length ? "" : "max-[700px]:hidden"}`}
              >
                <h2 className="mb-2 flex justify-between px-1 font-bold">
                  {stage.label} <span className="text-mut">{cards.length}</span>
                </h2>
                <ul className="grid gap-2">
                  {cards.map(({ app, company }) => {
                    const next = nextStepState(app.nextStepOn, today);
                    const asked = recruiterProgress(app.recruiterAnswers);
                    return (
                      <li key={app.id} className="rounded-[10px] border border-line bg-panel p-2.5">
                        <p className="flex items-baseline justify-between gap-2">
                          <Link href={`/pipeline/${app.id}`} className="font-bold text-ink">
                            {company.name}
                          </Link>
                          <span className="text-xs text-mut">Tier {company.tier}</span>
                        </p>
                        {app.role && <p className="text-sm text-mut">{app.role}</p>}
                        {app.appliedOn && <p className="text-sm text-mut">Applied {longDate(app.appliedOn)}</p>}
                        {app.nextStep && (
                          <p className="mt-1 text-sm">
                            Next: {app.nextStep}
                            {app.nextStepOn && (
                              <span className={next === "today" ? "font-bold text-full" : "text-mut"}>
                                {" "}
                                · {next === "today" ? "today" : next === "past" ? `was ${shortDate(app.nextStepOn)}` : longDate(app.nextStepOn)}
                              </span>
                            )}
                          </p>
                        )}
                        {app.stage !== "target" && app.stage !== "closed" && (
                          <p className="text-sm text-mut">
                            Recruiter questions: {asked.done} of {asked.total}
                          </p>
                        )}
                        <div className="mt-2">
                          <StageSelect id={app.id} stage={app.stage} label={company.name} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </section>
        {apps.length === 0 && <p className="-mt-3 text-mut">No applications yet. Track one from Companies, or add it above.</p>}

        <section className="card max-w-[700px]">
          <h2 className="mb-1 font-display text-[22px] tracking-tight">Phase 2 tasks</h2>
          <Phase2Checklist tasks={tasks} />
        </section>
      </div>
    </main>
  );
}
