import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { appUrl, linkSecret } from "./config.ts";
import { getDb } from "./db/client.ts";
import { loadTracker, loadSettings } from "./db/queries.ts";
import { emailLog, magicLinks } from "./db/schema.ts";
import { etMidnightAfter, nowET } from "./domain/dates.ts";
import { signLink } from "./domain/links.ts";
import { dueJobs, nextProblem, weekSummary, type Job } from "./domain/reminders.ts";
import { sendEmail } from "./email/send.ts";
import { checkinEmail, eveningEmail, morningAfterEmail, partnerEmail, type Email } from "./email/templates.ts";

export type TickResult = { now: string; jobs: { kind: Job["kind"]; status: "sent" | "skipped" | "failed"; detail?: string }[] };

/** A fresh single-use link that logs a minimum for `day`, valid until midnight ET. */
async function oneTapLink(day: string): Promise<string> {
  const nonce = randomBytes(16).toString("base64url");
  const expires = etMidnightAfter(day);
  await getDb().insert(magicLinks).values({ nonce, day, expiresAt: new Date(expires) });
  return `${appUrl()}/m/${signLink({ a: "log_min", d: day, n: nonce, e: expires }, linkSecret())}`;
}

/** Run by Vercel Cron every hour: send whatever reminders are due, each at most once a day. */
export async function runTick(at: Date): Promise<TickResult> {
  const db = getDb();
  const now = nowET(at);
  const s = await loadSettings();
  if (!s) return { now: `${now.day} ${now.minutes}`, jobs: [] };

  const data = await loadTracker();
  const sentRows = await db.select({ kind: emailLog.kind, day: emailLog.day }).from(emailLog).where(eq(emailLog.day, now.day));
  const sent = new Set(sentRows.map((r) => `${r.kind}:${r.day}`));
  const jobs = dueJobs(now, s, data.plan, data.logs, data.checkins, sent);
  const results: TickResult["jobs"] = [];

  for (const job of jobs) {
    // Claim first, so a duplicate tick running at the same time cannot send it again.
    const claimed = await db.insert(emailLog).values({ kind: job.kind, day: job.day }).onConflictDoNothing().returning();
    if (!claimed.length) {
      results.push({ kind: job.kind, status: "skipped", detail: "already sent" });
      continue;
    }

    let to: string;
    let email: Email;
    const next = nextProblem(data.items, data.attempts, now.day);
    if (job.kind === "evening") {
      to = s.reminderEmail!;
      email = eveningEmail({ appUrl: appUrl(), logLink: await oneTapLink(job.day), next });
    } else if (job.kind === "morning_after") {
      to = s.reminderEmail!;
      email = morningAfterEmail({ appUrl: appUrl(), logLink: await oneTapLink(job.day), next, missedDay: job.missedDay });
    } else if (job.kind === "checkin") {
      to = s.reminderEmail!;
      email = checkinEmail({ appUrl: appUrl(), week: job.week });
    } else {
      to = s.partnerEmail!;
      const summary = weekSummary(job.week, data.plan, data.logs, data.items, data.attempts, data.designDone);
      email = partnerEmail({ summary, ownerName: s.displayName ?? undefined });
    }

    const res = await sendEmail(to, email);
    if (res.ok) {
      results.push({ kind: job.kind, status: "sent" });
    } else {
      // Release the claim so the next hourly tick tries again.
      await db.delete(emailLog).where(and(eq(emailLog.kind, job.kind), eq(emailLog.day, job.day)));
      results.push({ kind: job.kind, status: "failed", detail: `${email.subject}: ${res.error}` });
    }
  }
  return { now: `${now.day} ${Math.floor(now.minutes / 60)}:${String(now.minutes % 60).padStart(2, "0")} ET`, jobs: results };
}
