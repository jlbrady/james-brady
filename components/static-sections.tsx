import Link from "next/link";
import { signOut } from "@/lib/auth";
import { band, wrap } from "./layout";

const RULES: [string, string][] = [
  [
    "25 minutes counts.",
    "On a bad day, do one problem or one section of reading and log it as a minimum. The point is to not break the chain.",
  ],
  ["Never miss twice.", "One missed weekday is normal. The page will nudge you the day after."],
  [
    "Stuck for 25 minutes? Read the solution.",
    'Mark it "needed help" and it goes on your redo list. Re-solve it from scratch two or three days later. That is how patterns stick.',
  ],
  ["Talk out loud.", "Interviewers grade your reasoning, not just the answer. Narrate even when practising alone."],
  ["Sunday check-in.", "Open that week under “The six weeks” and add one line on what went well and what is stuck."],
];


export function Rules() {
  return (
    <section className={`${band} bg-panel`}>
      <div className={wrap}>
        <h2 className="mb-5 font-display text-[22px] font-semibold tracking-tight">How this stays on track</h2>
        <ol className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-x-10 gap-y-5">
          {RULES.map(([lead, rest]) => (
            <li key={lead} className="border-t border-ink pt-3">
              <b className="block font-display text-lg font-semibold">{lead}</b>
              <span className="text-mut">{rest}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className={`${band} text-[15px] text-mut`}>
      <div className={`${wrap} border-t border-line pt-6`}>
        <p>
          Problem order follows the{" "}
          <a href="https://neetcode.io/roadmap" target="_blank" rel="noopener">
            NeetCode roadmap
          </a>
          , with tries, advanced graphs and 2-D DP left for later. Design reading:{" "}
          <a
            href="https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction"
            target="_blank"
            rel="noopener"
          >
            System Design in a Hurry
          </a>{" "}
          (free). Next step after week 6: a real mock interview.
        </p>
        <div className="mt-4 flex gap-5">
          <Link href="/import">Import from the old tracker</Link>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button className="cursor-pointer text-mut underline underline-offset-[3px]">Sign out</button>
          </form>
        </div>
      </div>
    </footer>
  );
}
