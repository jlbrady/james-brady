import type { Metadata } from "next";
import { CompanyForm } from "@/components/company-form";
import { ConfirmButton } from "@/components/confirm-button";
import { PageTitle } from "@/components/form-bits";
import { band, wrap } from "@/components/layout";
import { loadEvidence } from "@/lib/db/evidence";
import { loadCompanies } from "@/lib/db/pipeline";
import { todayET } from "@/lib/domain/dates";
import { trackCompany } from "../pipeline/actions";
import { deleteCompany } from "./actions";

export const metadata: Metadata = { title: "Companies · Prep tracker" };

const TIER = {
  A: "Loops with no LeetCode",
  B: "Light algorithm content",
  C: "Algorithm-heavy loops",
} as const;
const RISK = { low: "Low", medium: "Medium", high: "High" } as const;

export default async function CompaniesPage() {
  const today = todayET(new Date());
  const [companies, evidence] = await Promise.all([loadCompanies(), loadEvidence(today)]);

  return (
    <main className={band}>
      <div className={`${wrap} max-w-[960px]`}>
        <PageTitle lead="Targets by tier. Each tier opens when its gate does; until then, tracking a company is fine, applying can wait.">
          Companies
        </PageTitle>

        <details className="card mb-6">
          <summary className="cursor-pointer font-display text-[22px] tracking-tight">Add a company</summary>
          <div className="mt-3">
            <CompanyForm initial={{ name: "", tier: "A", leetcodeRisk: "low", format: "", evidence: "", url: "", notes: "" }} />
          </div>
        </details>

        {(["A", "B", "C"] as const).map((tier) => {
          const gate = evidence.gates.find((g) => g.id === tier)!;
          const list = companies.filter((c) => c.tier === tier);
          return (
            <section key={tier} className="mb-8" aria-labelledby={`tier-${tier}`}>
              <h2 id={`tier-${tier}`} className="mb-3 flex flex-wrap items-baseline gap-x-3 font-display text-[26px] tracking-tight">
                Tier {tier}
                <span className="font-sans text-base font-normal text-mut">{TIER[tier]}</span>
                <span className={`rounded-md px-2 py-0.5 font-sans text-sm font-bold ${gate.open ? "bg-min text-[#052a30]" : "bg-[#1a2766] text-mut"}`}>
                  {gate.open ? `Gate ${tier} open` : `Gate ${tier}: ${gate.criteria.filter((c) => c.met).length} of ${gate.criteria.length}`}
                </span>
              </h2>
              <ul className="grid gap-2.5">
                {list.map((c) => (
                  <li key={c.id}>
                    <details className="card">
                      <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-2">
                        <span className="font-bold">{c.name}</span>
                        <span className="text-sm text-mut">
                          LeetCode risk: {RISK[c.leetcodeRisk]}
                          {c.applications > 0 && ` · ${c.applications} in pipeline`}
                        </span>
                      </summary>
                      <div className="mt-3 grid gap-3">
                        <div className="flex flex-wrap gap-2">
                          <form action={trackCompany.bind(null, c.id)}>
                            <button type="submit" className="btn-sm">
                              Track an application
                            </button>
                          </form>
                          {c.applications === 0 && (
                            <ConfirmButton action={deleteCompany.bind(null, c.id)} question={`Remove ${c.name} from the list?`} />
                          )}
                        </div>
                        <CompanyForm initial={c} />
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
