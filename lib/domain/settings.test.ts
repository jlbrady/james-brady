import { describe, expect, it } from "vitest";
import { parseSettingsForm } from "./settings.ts";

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
