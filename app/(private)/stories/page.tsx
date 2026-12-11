import type { Metadata } from "next";
import { ConfirmButton } from "@/components/confirm-button";
import { PageTitle } from "@/components/form-bits";
import { band, wrap } from "@/components/layout";
import { StoryForm } from "@/components/story-form";
import { loadSettings } from "@/lib/db/queries";
import { loadStories } from "@/lib/db/evidence";
import { DEFAULT_THRESHOLDS } from "@/lib/domain/gates";
import { deleteStory } from "./actions";

export const metadata: Metadata = { title: "Stories · Prep tracker" };

const EMPTY = { title: "", tags: "", situation: "", task: "", action: "", result: "", ready: false, timeAway: false };

export default async function StoriesPage() {
  const [stories, s] = await Promise.all([loadStories(), loadSettings()]);
  const target = (s?.gateThresholds ?? DEFAULT_THRESHOLDS).aStories;
  const ready = stories.filter((x) => x.ready).length;
  const timeAway = stories.some((x) => x.ready && x.timeAway);

  return (
    <main className={band}>
      <div className={`${wrap} max-w-[860px]`}>
        <PageTitle
          lead={`Behavioral answers in STAR form. Gate A asks for ${target} ready, including the one for your time away from work.`}
        >
          Story bank
        </PageTitle>
        <p className="card mb-6 flex flex-wrap gap-x-6 gap-y-1">
          <span>
            <b className="font-display text-3xl text-ink">{ready}</b> <span className="text-mut">of {target} ready</span>
          </span>
          <span className="self-center text-mut">Time-away story: {timeAway ? "ready" : "not yet"}</span>
        </p>

        <details className="card mb-6" open={stories.length === 0}>
          <summary className="cursor-pointer font-display text-[22px] tracking-tight">New story</summary>
          <div className="mt-3">
            <StoryForm initial={EMPTY} />
          </div>
        </details>

        <ul className="grid gap-2.5">
          {stories.map((st) => (
            <li key={st.id}>
              <details className="card">
                <summary className="flex cursor-pointer flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold">{st.title}</span>
                  <span className="text-sm text-mut">
                    {[st.ready ? "Ready" : "Draft", st.timeAway && "Time away", st.tags].filter(Boolean).join(" · ")}
                  </span>
                </summary>
                <div className="mt-3">
                  <StoryForm initial={{ ...st, id: st.id }} />
                  <div className="mt-3">
                    <ConfirmButton action={deleteStory.bind(null, st.id)} question={`Remove "${st.title}"?`} />
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
