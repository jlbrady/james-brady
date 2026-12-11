import { Footer, Rules } from "@/components/static-sections";
import { Tracker } from "@/components/tracker";
import { requireOwnerPage } from "@/lib/auth";
import { loadTracker } from "@/lib/db/queries";
import { todayET } from "@/lib/domain/dates";

export default async function Home() {
  await requireOwnerPage();
  const data = await loadTracker();
  const today = todayET(new Date());
  return (
    <main>
      {/* key: a new day remounts the tracker so the selected day moves to the new today */}
      <Tracker key={today} data={data} today={today}>
        <Rules />
      </Tracker>
      <Footer />
    </main>
  );
}
