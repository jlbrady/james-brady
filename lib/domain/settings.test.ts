import { describe, expect, it } from "vitest";
import { parseGateForm, parseSettingsForm } from "./settings.ts";

const base = {
  reminderEmail: "me@example.com",
  remindersEnabled: "on",
  eveningTime: "19:30",
  morningTime: "08:00",
  checkinTime: "18:00",
  publicSlug: "",
  partnerEmail: "",
  partnerTime: "20:00",
};

describe("parseSettingsForm", () => {
  it("accepts a complete form and reads checkboxes", () => {
    const r = parseSettingsForm(base);
    expect(r).toEqual({
      ok: true,
      value: {
        displayName: null,
        reminderEmail: "me@example.com",
        remindersEnabled: true,
        eveningTime: "19:30",
        morningTime: "08:00",
        checkinTime: "18:00",
        publicEnabled: false,
        publicSlug: null,
        partnerEnabled: false,
        partnerEmail: null,
        partnerTime: "20:00",
      },
    });
  });
  it("trims and lowercases emails and slugs", () => {
    const r = parseSettingsForm({
      ...base,
      reminderEmail: "  Me@Example.com ",
      publicEnabled: "on",
      publicSlug: " James-B ",
    });
    expect(r.ok && r.value.reminderEmail).toBe("me@example.com");
    expect(r.ok && r.value.publicSlug).toBe("james-b");
  });
  it("keeps an optional display name", () => {
    const r = parseSettingsForm({ ...base, displayName: "  James " });
    expect(r.ok && r.value.displayName).toBe("James");
  });
  it("lets reminders be off with no address", () => {
    const r = parseSettingsForm({ ...base, reminderEmail: "", remindersEnabled: undefined });
    expect(r.ok && r.value).toMatchObject({ reminderEmail: null, remindersEnabled: false });
  });
  it("needs an address when reminders are on", () => {
    expect(parseSettingsForm({ ...base, reminderEmail: "" })).toEqual({
      ok: false,
      errors: { reminderEmail: "Add an address for reminders, or switch them off." },
    });
  });
  it("checks emails, times and slugs", () => {
    const r = parseSettingsForm({
      ...base,
      reminderEmail: "nope",
      eveningTime: "7pm",
      publicEnabled: "on",
      publicSlug: "a",
      partnerEnabled: "on",
      partnerEmail: "",
    });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(Object.keys(r.errors).sort()).toEqual(["eveningTime", "partnerEmail", "publicSlug", "reminderEmail"]);
  });
  it("rejects slugs with spaces or symbols", () => {
    for (const slug of ["has space", "bad_slug", "-edge", "edge-", "x".repeat(41)]) {
      const r = parseSettingsForm({ ...base, publicEnabled: "on", publicSlug: slug });
      expect(r.ok).toBe(false);
    }
  });
  it("keeps a slug while the page is off, so switching back on reuses it", () => {
    const r = parseSettingsForm({ ...base, publicSlug: "james" });
    expect(r.ok && r.value).toMatchObject({ publicEnabled: false, publicSlug: "james" });
  });
});

describe("parseGateForm", () => {
  it("reads thresholds and the two manual checks", () => {
    expect(
      parseGateForm({ aDays: "10", aStories: "5", bProblems: "40", bDesignRounds: "2", bDesignAverage: "3.5", weeklyAppTarget: "5", resumeUpdated: "on" }),
    ).toEqual({
      ok: true,
      value: {
        gateThresholds: { aDays: 10, aStories: 5, bProblems: 40, bDesignRounds: 2, bDesignAverage: 3.5 },
        resumeUpdated: true,
        phase2Started: false,
        weeklyAppTarget: 5,
      },
    });
  });
  it("keeps numbers in range", () => {
    const r = parseGateForm({ aDays: "40", aStories: "x", bProblems: "59", bDesignRounds: "0", bDesignAverage: "4.5", weeklyAppTarget: "5" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["aDays", "aStories", "bDesignAverage", "bDesignRounds", "bProblems"]);
  });
});

describe("parseGateForm weekly target", () => {
  const ok = { aDays: "12", aStories: "5", bProblems: "45", bDesignRounds: "2", bDesignAverage: "3" };
  it("reads the weekly application target", () => {
    const r = parseGateForm({ ...ok, weeklyAppTarget: "4" });
    expect(r.ok && r.value.weeklyAppTarget).toBe(4);
  });
  it("keeps it between 1 and 30", () => {
    const r = parseGateForm({ ...ok, weeklyAppTarget: "0" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors)).toEqual(["weeklyAppTarget"]);
  });
});
