import { describe, expect, it } from "vitest";
import { etMidnightAfter, nowET } from "./dates.ts";
import { signLink, verifyLink } from "./links.ts";

const SECRET = "test-secret";

describe("nowET", () => {
  it("gives the Eastern day and minutes after midnight", () => {
    expect(nowET(new Date("2026-12-16T00:30:00Z"))).toEqual({ day: "2026-12-15", minutes: 19 * 60 + 30 });
    expect(nowET(new Date("2026-12-15T05:00:00Z"))).toEqual({ day: "2026-12-15", minutes: 0 });
    expect(nowET(new Date("2026-07-01T23:30:00Z"))).toEqual({ day: "2026-07-01", minutes: 19 * 60 + 30 });
  });
});

describe("etMidnightAfter", () => {
  it("is the next midnight in New York, standard time", () => {
    expect(new Date(etMidnightAfter("2026-12-15")).toISOString()).toBe("2026-12-16T05:00:00.000Z");
    expect(new Date(etMidnightAfter("2026-12-31")).toISOString()).toBe("2027-01-01T05:00:00.000Z");
  });
  it("follows daylight time", () => {
    expect(new Date(etMidnightAfter("2026-07-01")).toISOString()).toBe("2026-07-02T04:00:00.000Z");
  });
  it("handles the days the clocks change", () => {
    // DST starts 2am Mar 8 2026, ends 2am Nov 1 2026
    expect(new Date(etMidnightAfter("2026-03-08")).toISOString()).toBe("2026-03-09T04:00:00.000Z");
    expect(new Date(etMidnightAfter("2026-03-07")).toISOString()).toBe("2026-03-08T05:00:00.000Z");
    expect(new Date(etMidnightAfter("2026-11-01")).toISOString()).toBe("2026-11-02T05:00:00.000Z");
    expect(new Date(etMidnightAfter("2026-10-31")).toISOString()).toBe("2026-11-01T04:00:00.000Z");
  });
});

describe("signed links", () => {
  const payload = { a: "log_min" as const, d: "2026-12-15", n: "abc123", e: Date.parse("2026-12-16T05:00:00Z") };
  const before = Date.parse("2026-12-15T23:00:00Z");

  it("round-trips a valid link", () => {
    expect(verifyLink(signLink(payload, SECRET), SECRET, before)).toEqual({ ok: true, payload });
  });
  it("uses URL-safe characters only", () => {
    expect(signLink(payload, SECRET)).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  });
  it("rejects a link once midnight has passed", () => {
    expect(verifyLink(signLink(payload, SECRET), SECRET, payload.e)).toEqual({ ok: false, reason: "expired" });
  });
  it("rejects a tampered payload or signature", () => {
    const token = signLink(payload, SECRET);
    const [, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...payload, d: "2026-12-16" })).toString("base64url");
    expect(verifyLink(`${forged}.${sig}`, SECRET, before)).toEqual({ ok: false, reason: "bad" });
    expect(verifyLink(`${token}x`, SECRET, before)).toEqual({ ok: false, reason: "bad" });
    expect(verifyLink(token, "other-secret", before)).toEqual({ ok: false, reason: "bad" });
  });
  it("rejects junk", () => {
    expect(verifyLink("", SECRET, before)).toEqual({ ok: false, reason: "bad" });
    expect(verifyLink("a.b.c", SECRET, before)).toEqual({ ok: false, reason: "bad" });
    expect(verifyLink("not-a-token", SECRET, before)).toEqual({ ok: false, reason: "bad" });
  });
});
