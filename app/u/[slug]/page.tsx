import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Calendar } from "@/components/calendar";
import { band, wrap } from "@/components/layout";
import { getDb } from "@/lib/db/client";
import { loadTracker } from "@/lib/db/queries";
import { settings } from "@/lib/db/schema";
import { todayET } from "@/lib/domain/dates";
import { stats } from "@/lib/domain/stats";

export const metadata: Metadata = { title: "Interview prep", robots: { index: false, follow: false } };

/** Read-only accountability page. Leads with days shown up; never shows notes or check-ins. */
export default async function PublicPage({ params }: PageProps<"/u/[slug]">) {
  await connection();
  const { slug } = await params;
  const [s] = await getDb()
    .select({ name: settings.displayName })
    .from(settings)
    .where(and(eq(settings.publicEnabled, true), eq(settings.publicSlug, slug.toLowerCase())));
  if (!s) notFound();

  // Only counts and day logs leave this function: no check-ins, notes or problem names.
  const data = await loadTracker();
  const today = todayET(new Date());
  const st = stats(today, data.logs, data.plan, data.items, data.attempts, data.designDone);

  return (
    <main className={band}>
      <div className={`${wrap} grid max-w-[900px] gap-6`}>
        <header>
          <h1 className="font-display text-[clamp(30px,5vw,44px)] leading-[1.05] tracking-tight">
            {s.name ? `${s.name}'s interview prep` : "Interview prep"}
          </h1>
          <p className="mt-2 text-mut">Six weeks of coding and system design practice, logged day by day.</p>
        </header>
        <div className="card grid gap-3">
          <p className="flex items-baseline gap-3">
            <b className="font-display text-5xl leading-none text-full">{st.shownUp}</b>
            <span className="text-lg">days shown up of {st.plannedSoFar} planned so far</span>
          </p>
          <p className="text-mut">
            {st.problemsWorked} of {st.problemsTotal} coding problems worked · {st.designDone} of {st.designTotal} design
            topics done · weekday streak {st.streak}
          </p>
        </div>
        <Calendar plan={data.plan} logs={data.logs} today={today} selected={null} />
      </div>
    </main>
  );
}
