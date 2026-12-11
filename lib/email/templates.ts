import { longDate, shortDate } from "../domain/dates.ts";
import type { NextProblem, WeekSummary } from "../domain/reminders.ts";

export type Email = { subject: string; text: string; html: string };

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Block = string | { link: string; label: string } | { button: string; label: string };

/** Plain text plus a simple HTML version in the tracker's navy, yellow and teal. */
function compose(subject: string, blocks: Block[]): Email {
  const text = blocks
    .map((b) => (typeof b === "string" ? b : "link" in b ? `${b.label}: ${b.link}` : `${b.label}: ${b.button}`))
    .join("\n\n");
  const body = blocks
    .map((b) => {
      if (typeof b === "string") return `<p style="margin:0 0 14px">${esc(b)}</p>`;
      if ("button" in b) {
        return `<p style="margin:0 0 18px"><a href="${esc(b.button)}" style="display:inline-block;background:#111111;color:#ffffff;font-weight:600;text-decoration:none;padding:14px 20px">${esc(b.label)}</a></p>`;
      }
      return `<p style="margin:0 0 14px"><a href="${esc(b.link)}" style="color:#1f44d6">${esc(b.label)}</a></p>`;
    })
    .join("");
  const html = `<!doctype html><html><body style="margin:0;background:#ffffff;color:#111111;font:16px/1.55 system-ui,sans-serif"><div style="max-width:520px;margin:0 auto;padding:28px 20px"><p style="margin:0 0 20px;padding-bottom:12px;border-bottom:1px solid #111111;font-weight:700">Prep / Phase 1</p>${body}</div></body></html>`;
  return { subject, text, html };
}

function nextBlocks(next: NextProblem | null): Block[] {
  if (!next) return ["Every problem has been worked. A design topic or a redo counts just as well."];
  const label = next.reason === "redo" ? `Redo: ${next.item.title}` : `Next problem: ${next.item.title}`;
  return next.item.url ? [{ link: next.item.url, label }] : [label];
}

export function eveningEmail(o: { appUrl: string; logLink: string; next: NextProblem | null }): Email {
  return compose("25 minutes still counts", [
    "Today is not logged yet. One problem or one section of reading is enough for a minimum.",
    ...nextBlocks(o.next),
    { button: o.logLink, label: "Log a 25-minute minimum" },
    "That link works once, until midnight.",
    { link: o.appUrl, label: "Open the tracker" },
  ]);
}

export function morningAfterEmail(o: {
  appUrl: string;
  logLink: string;
  next: NextProblem | null;
  missedDay: string;
}): Email {
  return compose("One small step today", [
    `${longDate(o.missedDay)} slipped. That is fine once. Today is the one that counts.`,
    "The smallest next step is to open this and read it through:",
    ...nextBlocks(o.next),
    { button: o.logLink, label: "Log today's minimum when you are done" },
    { link: o.appUrl, label: "Open the tracker" },
  ]);
}

export function checkinEmail(o: { appUrl: string; week: number }): Email {
  return compose(`Week ${o.week} check-in`, [
    `Time for the week ${o.week} check-in: what went well, what is stuck, what is next, and three quick confidence ratings.`,
    "Two minutes is plenty.",
    { link: o.appUrl, label: "Open the tracker" },
  ]);
}

export function partnerEmail(o: { summary: WeekSummary; ownerName?: string }): Email {
  const s = o.summary;
  const who = o.ownerName ? `${o.ownerName}'s interview prep` : "Interview prep";
  return compose(`Week ${s.week} prep summary`, [
    `${who}, week ${s.week} (${shortDate(s.from)} to ${shortDate(s.to)}):`,
    `Days shown up: ${s.shownUp} of ${s.planned} planned`,
    `Problems worked this week: ${s.problemsThisWeek}`,
    `Problems worked so far: ${s.problemsWorked} of ${s.problemsTotal}`,
    `Design topics done: ${s.designDone} of ${s.designTotal}`,
    "You are getting this because you agreed to be an accountability partner. Reply any time.",
  ]);
}
