import { describe, expect, it } from "vitest";
import {
  appliedThisWeek,
  COMPANY_SEED,
  moveStage,
  nextStepState,
  parseApplicationForm,
  parseCompanyForm,
  PHASE2_TASKS,
  RECRUITER_QUESTIONS,
  recruiterProgress,
  STAGES,
  weekStart,
} from "./pipeline.ts";

describe("stages", () => {
  it("runs from Target to Closed in board order", () => {
    expect(STAGES.map((s) => s.label)).toEqual([
      "Target",
      "Applied",
      "Recruiter call",
      "Technical",
      "Onsite or trial",
      "Offer",
      "Closed",
    ]);
  });
});

describe("moveStage", () => {
  const target = { stage: "target" as const, appliedOn: null };
  it("dates the application when it moves to Applied", () => {
    expect(moveStage(target, "applied", "2027-01-11")).toEqual({ stage: "applied", appliedOn: "2027-01-11" });
  });
  it("dates it too when Applied is skipped", () => {
    expect(moveStage(target, "recruiter_call", "2027-01-11")).toEqual({ stage: "recruiter_call", appliedOn: "2027-01-11" });
  });
  it("keeps the first applied date on later moves", () => {
    expect(moveStage({ stage: "applied", appliedOn: "2027-01-04" }, "technical", "2027-01-11")).toEqual({
      stage: "technical",
      appliedOn: "2027-01-04",
    });
    expect(moveStage({ stage: "applied", appliedOn: "2027-01-04" }, "target", "2027-01-11").appliedOn).toBe("2027-01-04");
  });
  it("does not date a target that is closed without applying", () => {
    expect(moveStage(target, "closed", "2027-01-11")).toEqual({ stage: "closed", appliedOn: null });
  });
});

describe("weekly applications", () => {
  it("weeks start on Monday", () => {
    expect(weekStart("2027-01-11")).toBe("2027-01-11");
    expect(weekStart("2027-01-17")).toBe("2027-01-11");
    expect(weekStart("2027-01-01")).toBe("2026-12-28");
  });
  it("counts applications sent Monday to Sunday of this week", () => {
    const apps = [
      { appliedOn: "2027-01-10" },
      { appliedOn: "2027-01-11" },
      { appliedOn: "2027-01-14" },
      { appliedOn: "2027-01-17" },
      { appliedOn: "2027-01-18" },
      { appliedOn: null },
    ];
    expect(appliedThisWeek(apps, "2027-01-14")).toEqual({ count: 3, from: "2027-01-11", to: "2027-01-17" });
  });
});

describe("recruiter questions", () => {
  it("has five questions about the interview format", () => {
    expect(RECRUITER_QUESTIONS).toHaveLength(5);
    expect(new Set(RECRUITER_QUESTIONS.map((q) => q.key)).size).toBe(5);
  });
  it("counts the ticked ones and ignores unknown keys", () => {
    expect(
      recruiterProgress({
        stages: { done: true, note: "4 rounds" },
        style: { done: false, note: "" },
        design: { done: true, note: "" },
        other: { done: true, note: "" },
      }),
    ).toEqual({ done: 2, total: 5 });
    expect(recruiterProgress({})).toEqual({ done: 0, total: 5 });
  });
});

describe("nextStepState", () => {
  it("compares the next-step date to today", () => {
    expect(nextStepState(null, "2027-01-11")).toBeNull();
    expect(nextStepState("2027-01-12", "2027-01-11")).toBe("upcoming");
    expect(nextStepState("2027-01-11", "2027-01-11")).toBe("today");
    expect(nextStepState("2027-01-08", "2027-01-11")).toBe("past");
  });
});

describe("parseCompanyForm", () => {
  it("reads a company", () => {
    expect(
      parseCompanyForm({ name: " PostHog ", tier: "A", leetcodeRisk: "low", format: "Take-home", evidence: "", url: "https://posthog.com/careers", notes: "" }),
    ).toEqual({
      ok: true,
      value: { name: "PostHog", tier: "A", leetcodeRisk: "low", format: "Take-home", evidence: "", url: "https://posthog.com/careers", notes: "" },
    });
  });
  it("needs a name, a tier, a risk and a web address if given", () => {
    const r = parseCompanyForm({ name: "", tier: "D", leetcodeRisk: "none", url: "posthog" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["leetcodeRisk", "name", "tier", "url"]);
  });
});

describe("parseApplicationForm", () => {
  const ok = {
    role: " Senior Engineer ",
    url: "",
    source: "HN Who is hiring",
    stage: "applied",
    appliedOn: "2027-01-11",
    nextStep: "Recruiter screen",
    nextStepOn: "2027-01-14",
    notes: "",
  };
  it("reads the detail form", () => {
    expect(parseApplicationForm(ok)).toEqual({
      ok: true,
      value: {
        role: "Senior Engineer",
        url: "",
        source: "HN Who is hiring",
        stage: "applied",
        appliedOn: "2027-01-11",
        nextStep: "Recruiter screen",
        nextStepOn: "2027-01-14",
        notes: "",
      },
    });
  });
  it("treats blank dates as none and checks the rest", () => {
    const r = parseApplicationForm({ ...ok, appliedOn: "", nextStepOn: "" });
    expect(r.ok && [r.value.appliedOn, r.value.nextStepOn]).toEqual([null, null]);
    const bad = parseApplicationForm({ ...ok, stage: "ghosted", appliedOn: "soon", url: "jobs" });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(Object.keys(bad.errors).sort()).toEqual(["appliedOn", "stage", "url"]);
  });
});

describe("seed lists", () => {
  it("has the companies named in the plan, with risk following the tier", () => {
    expect(COMPANY_SEED.map((c) => c.name)).toEqual([
      "PostHog",
      "Hightouch",
      "Fly.io",
      "Automattic",
      "Doist",
      "Brokurz",
      "Leny",
      "Shopify",
      "Stripe",
      "GitLab",
      "Zapier",
      "Grafana Labs",
      "Nava",
      "Ramp",
      "Plaid",
    ]);
    const risk = { A: "low", B: "medium", C: "high" };
    expect(COMPANY_SEED.every((c) => c.leetcodeRisk === risk[c.tier])).toBe(true);
  });
  it("has the three Phase 2 tasks", () => {
    expect(PHASE2_TASKS.map((t) => t.id)).toEqual(["calm-rocks", "formation-diagnostic", "end-of-phase-mock"]);
  });
});
