import type { Metadata } from "next";
import Link from "next/link";
import { ImportForm } from "@/components/import-form";
import { band, wrap } from "@/components/layout";
import { requireOwnerPage } from "@/lib/auth";

export const metadata: Metadata = { title: "Import · Phase 1 prep tracker" };

export default async function ImportPage() {
  await requireOwnerPage();
  return (
    <main className={band}>
      <div className={`${wrap} max-w-[760px]`}>
        <Link href="/" className="text-sm">
          ← Back to the tracker
        </Link>
        <h1 className="mt-3 font-display text-[clamp(32px,5vw,48px)] leading-[1.05] tracking-tight">
          Import from the old tracker
        </h1>
        <p className="mt-2 text-mut">
          Brings over logged days, problem statuses, design ticks and Sunday check-ins. Problems are dated today.
          Running it again is safe: nothing is counted twice, and check-ins you have already written here are kept.
        </p>

        <div className="card mt-6">
          <h2 className="mb-2 font-display text-[22px] tracking-tight">Getting the data out</h2>
          <ol className="list-decimal space-y-2 pl-5 text-mut">
            <li>
              <b className="text-ink">Saved HTML:</b> open the old tracker&rsquo;s source (download it, or copy it from
              the artifact) and paste the whole thing. The page finds the saved state inside it.
            </li>
            <li>
              <b className="text-ink">Browser storage:</b> if it says &ldquo;Saved in this browser only&rdquo;, open the
              browser console on that page and run{" "}
              <code className="rounded bg-bg px-1.5 py-0.5 break-all text-ink">copy(localStorage.getItem(&apos;phase1-tracker&apos;))</code>
              , then paste here.
            </li>
          </ol>
        </div>

        <div className="mt-6">
          <ImportForm />
        </div>
      </div>
    </main>
  );
}
