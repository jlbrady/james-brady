import type { Metadata } from "next";
import { ConfirmButton } from "@/components/confirm-button";
import { PageTitle } from "@/components/form-bits";
import { band, wrap } from "@/components/layout";
import { MockForm } from "@/components/mock-form";
import { loadMocks } from "@/lib/db/evidence";
import { longDate, todayET } from "@/lib/domain/dates";
import { RUBRIC } from "@/lib/domain/evidence";
import { deleteMock } from "./actions";

export const metadata: Metadata = { title: "Mocks · Prep tracker" };

const KIND = { coding: "Coding", design: "System design", behavioral: "Behavioral" } as const;
const SOURCE = { self: "Myself", peer: "Peer", "interviewing.io": "interviewing.io", formation: "Formation", other: "Someone else" } as const;

export default async function MocksPage() {
  const mocks = await loadMocks();
  return (
    <main className={band}>
      <div className={`${wrap} max-w-[860px]`}>
        <PageTitle lead="Timed rounds and mock interviews, scored 1 to 4 on each rubric row. Design rounds and outside mocks count toward the apply gates.">
          Mock interviews
        </PageTitle>
        <MockForm today={todayET(new Date())} />
        <h2 className="mt-8 mb-3 font-display text-[28px] tracking-tight">
          Rounds <span className="text-mut">{mocks.length}</span>
        </h2>
        {mocks.length === 0 && <p className="text-mut">None yet. The week 4 design rounds are a good first entry.</p>}
        <ul className="grid gap-2.5">
          {mocks.map((m) => (
            <li key={m.id} className="card">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p>
                  <b>{KIND[m.kind]}</b> <span className="text-mut">· {SOURCE[m.source]} · {longDate(m.date)}</span>
                  {m.durationMin && <span className="text-mut"> · {m.durationMin} min</span>}
                </p>
                <p className="font-display text-2xl text-full">{m.overall.toFixed(1)}</p>
              </div>
              <ul className="mt-2 grid grid-cols-2 gap-x-6 text-sm text-mut max-[520px]:grid-cols-1">
                {RUBRIC[m.kind].map((row, i) => (
                  <li key={row} className="flex justify-between border-t border-line py-1">
                    <span>{row}</span>
                    <b className="text-ink">{m.scores[i]}</b>
                  </li>
                ))}
              </ul>
              {m.notes && <p className="mt-2 whitespace-pre-line">{m.notes}</p>}
              <div className="mt-3">
                <ConfirmButton action={deleteMock.bind(null, m.id)} question="Remove this round?" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
