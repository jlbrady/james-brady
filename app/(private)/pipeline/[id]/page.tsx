import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplicationForm } from "@/components/application-form";
import { ConfirmButton } from "@/components/confirm-button";
import { PageTitle } from "@/components/form-bits";
import { band, wrap } from "@/components/layout";
import { loadApplication } from "@/lib/db/pipeline";
import { deleteApplication } from "../actions";

export const metadata: Metadata = { title: "Application · Prep tracker" };

export default async function ApplicationPage({ params }: PageProps<"/pipeline/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const row = await loadApplication(id);
  if (!row) notFound();
  const { app, company } = row;

  return (
    <main className={band}>
      <div className={`${wrap} max-w-[760px]`}>
        <p className="mb-2">
          <Link href="/pipeline">← Pipeline</Link>
        </p>
        <PageTitle
          lead={
            <>
              Tier {company.tier}
              {company.url && (
                <>
                  {" · "}
                  <a href={company.url} target="_blank" rel="noreferrer">
                    Careers page
                  </a>
                </>
              )}
              {app.url && (
                <>
                  {" · "}
                  <a href={app.url} target="_blank" rel="noreferrer">
                    Job posting
                  </a>
                </>
              )}
            </>
          }
        >
          {company.name}
          {app.role && <span className="block text-[0.55em] text-mut">{app.role}</span>}
        </PageTitle>
        <ApplicationForm initial={app} />
        <div className="mt-6">
          <ConfirmButton action={deleteApplication.bind(null, app.id)} label="Remove application" question={`Remove the ${company.name} application?`} />
        </div>
      </div>
    </main>
  );
}
