import { describe, expect, it } from "vitest";
import { checkinEmail, eveningEmail, morningAfterEmail, partnerEmail } from "./templates.ts";

const next = {
  reason: "new" as const,
  item: {
    id: "two-sum",
    kind: "problem" as const,
    week: 1,
    position: 2,
    title: "Two Sum <&>",
    difficulty: "E" as const,
    url: "https://leetcode.com/problems/two-sum/",
  },
};
const APP = "https://prep.example.com";
const LINK = `${APP}/m/token123`;

// Calm and factual: a miss is a fact, never an alarm.
const ALARM = /\b(fail|failed|failure|broke|broken|lost|shame|bad|warning|urgent|don't break)\b|!{2,}/i;

describe("email templates", () => {
  const all = [
    eveningEmail({ appUrl: APP, logLink: LINK, next }),
    eveningEmail({ appUrl: APP, logLink: LINK, next: null }),
    morningAfterEmail({ appUrl: APP, logLink: LINK, next, missedDay: "2026-12-15" }),
    checkinEmail({ appUrl: APP, week: 2 }),
    partnerEmail({
      summary: {
        week: 2,
        from: "2026-12-21",
        to: "2026-12-27",
        shownUp: 3,
        planned: 3,
        problemsThisWeek: 4,
        problemsWorked: 15,
        problemsTotal: 58,
        designDone: 4,
        designTotal: 14,
      },
    }),
  ];

  it("never uses alarm words", () => {
    for (const e of all) {
      expect(e.subject).not.toMatch(ALARM);
      expect(e.text).not.toMatch(ALARM);
    }
  });
  it("escapes titles in HTML", () => {
    expect(all[0].html).toContain("Two Sum &lt;&amp;&gt;");
    expect(all[0].html).not.toContain("Two Sum <&>");
  });
  it("puts the one-tap link and the next problem in the evening nudge", () => {
    expect(all[0].subject).toBe("25 minutes still counts");
    expect(all[0].text).toContain(LINK);
    expect(all[0].text).toContain("https://leetcode.com/problems/two-sum/");
  });
  it("names the smallest next step the morning after", () => {
    expect(all[2].text).toContain("Two Sum");
    expect(all[2].text).toContain(LINK);
  });
  it("links the check-in to the tracker", () => {
    expect(all[3].text).toContain(APP);
    expect(all[3].subject).toContain("Week 2");
  });
  it("gives the partner counts only, never notes", () => {
    expect(all[4].text).toContain("3 of 3");
    expect(all[4].text).toContain("15 of 58");
    expect(all[4].text).not.toMatch(/check-in|stuck|went well/i);
  });
});
