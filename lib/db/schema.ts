import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  real,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** Days are YYYY-MM-DD strings in America/New_York, never timestamps. */
const isDay = (col: unknown) => sql`${col} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'`;

export const itemKind = pgEnum("item_kind", ["problem", "design"]);
export const dayKind = pgEnum("day_kind", ["full", "min"]);
export const outcome = pgEnum("outcome", ["solved", "needed_help", "resolved"]);
export const mockKind = pgEnum("mock_kind", ["coding", "design", "behavioral"]);
export const mockSource = pgEnum("mock_source", ["self", "peer", "interviewing.io", "formation", "other"]);
export const companyTier = pgEnum("company_tier", ["A", "B", "C"]);
export const leetcodeRisk = pgEnum("leetcode_risk", ["low", "medium", "high"]);
export const appStage = pgEnum("app_stage", ["target", "applied", "recruiter_call", "technical", "onsite", "offer", "closed"]);
export const emailKind = pgEnum("email_kind", ["evening", "morning_after", "checkin", "partner"]);
export const readingEventKind = pgEnum("reading_event_kind", ["shown", "click", "dismiss"]);

export const planItems = pgTable(
  "plan_items",
  {
    id: text("id").primaryKey(),
    kind: itemKind("kind").notNull(),
    week: smallint("week").notNull(),
    position: smallint("position").notNull(),
    title: text("title").notNull(),
    difficulty: text("difficulty").$type<"E" | "M">(),
    url: text("url"),
  },
  (t) => [
    check("plan_items_week", sql`${t.week} between 1 and 6`),
    check("plan_items_difficulty", sql`${t.difficulty} in ('E', 'M')`),
  ],
);

export const dayLogs = pgTable(
  "day_logs",
  {
    date: text("date").primaryKey(),
    kind: dayKind("kind").notNull(),
    minutes: integer("minutes"),
    note: text("note"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("day_logs_date", isDay(t.date))],
);

export const attempts = pgTable(
  "attempts",
  {
    /** Also the attempt order: the highest id per item is its status. */
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    planItemId: text("plan_item_id")
      .notNull()
      .references(() => planItems.id),
    date: text("date").notNull(),
    outcome: outcome("outcome").notNull(),
    minutes: smallint("minutes"),
    outLoud: boolean("out_loud"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("attempts_item_idx").on(t.planItemId, t.id),
    check("attempts_date", isDay(t.date)),
    check("attempts_minutes", sql`${t.minutes} between 1 and 600`),
  ],
);

export const designDone = pgTable(
  "design_done",
  {
    planItemId: text("plan_item_id")
      .primaryKey()
      .references(() => planItems.id),
    doneOn: text("done_on").notNull(),
  },
  (t) => [check("design_done_date", isDay(t.doneOn))],
);

export const checkins = pgTable(
  "checkins",
  {
    week: smallint("week").primaryKey(),
    /** M0's single free-text field. Copied into went_well by migration 0001; no longer written. */
    text: text("text").notNull().default(""),
    wentWell: text("went_well").notNull().default(""),
    stuck: text("stuck").notNull().default(""),
    nextWeek: text("next_week").notNull().default(""),
    confCoding: smallint("conf_coding"),
    confDesign: smallint("conf_design"),
    confBehavioral: smallint("conf_behavioral"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("checkins_week", sql`${t.week} between 1 and 6`),
    check(
      "checkins_conf",
      sql`coalesce(${t.confCoding}, 1) between 1 and 5 and coalesce(${t.confDesign}, 1) between 1 and 5 and coalesce(${t.confBehavioral}, 1) between 1 and 5`,
    ),
  ],
);

/** One row (id = 1). Times are "HH:MM" in America/New_York. */
export const settings = pgTable(
  "settings",
  {
    id: smallint("id").primaryKey().default(1),
    startDate: text("start_date").notNull(),
    endDate: text("end_date").notNull(),
    holidays: jsonb("holidays").$type<Record<string, string>>().notNull().default({}),
    timezone: text("timezone").notNull().default("America/New_York"),
    displayName: text("display_name"),
    reminderEmail: text("reminder_email"),
    remindersEnabled: boolean("reminders_enabled").notNull().default(true),
    eveningTime: text("evening_time").notNull().default("19:30"),
    morningTime: text("morning_time").notNull().default("08:00"),
    checkinTime: text("checkin_time").notNull().default("18:00"),
    publicEnabled: boolean("public_enabled").notNull().default(false),
    publicSlug: text("public_slug"),
    partnerEnabled: boolean("partner_enabled").notNull().default(false),
    partnerEmail: text("partner_email"),
    partnerTime: text("partner_time").notNull().default("20:00"),
    gateThresholds: jsonb("gate_thresholds")
      .$type<{ aDays: number; aStories: number; bProblems: number; bDesignRounds: number; bDesignAverage: number }>()
      .notNull()
      .default({ aDays: 12, aStories: 5, bProblems: 45, bDesignRounds: 2, bDesignAverage: 3 }),
    resumeUpdated: boolean("resume_updated").notNull().default(false),
    phase2Started: boolean("phase2_started").notNull().default(false),
    weeklyAppTarget: smallint("weekly_app_target").notNull().default(5),
  },
  (t) => [check("settings_single_row", sql`${t.id} = 1`), uniqueIndex("settings_public_slug").on(t.publicSlug)],
);

/** One row per email sent: makes each reminder at-most-once per day, even if a cron tick repeats. */
export const emailLog = pgTable(
  "email_log",
  {
    kind: emailKind("kind").notNull(),
    day: text("day").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.kind, t.day] }), check("email_log_day", isDay(t.day))],
);

/** Nonces for one-tap email links. A link works once: used_at is set on first use. */
export const magicLinks = pgTable("magic_links", {
  nonce: text("nonce").primaryKey(),
  day: text("day").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
});

/** Mock interviews and timed rounds, scored 1 to 4 on four rubric rows. */
export const mocks = pgTable(
  "mocks",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    date: text("date").notNull(),
    kind: mockKind("kind").notNull(),
    source: mockSource("source").notNull().default("self"),
    durationMin: smallint("duration_min"),
    /** Four rubric rows in RUBRIC order, each 1 to 4. */
    scores: jsonb("scores").$type<number[]>().notNull(),
    overall: real("overall").notNull(),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("mocks_date", isDay(t.date)), check("mocks_overall", sql`${t.overall} between 1 and 4`)],
);

/** Behavioral answers in STAR form. */
export const stories = pgTable("stories", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  title: text("title").notNull(),
  tags: text("tags").notNull().default(""),
  situation: text("situation").notNull().default(""),
  task: text("task").notNull().default(""),
  action: text("action").notNull().default(""),
  result: text("result").notNull().default(""),
  ready: boolean("ready").notNull().default(false),
  /** The key story, which Gate A asks for. The column keeps its original name. */
  keyStory: boolean("time_away").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Target companies. Seeded from private/seed.json (git-ignored) and edited on the site. */
export const companies = pgTable("companies", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull().unique(),
  tier: companyTier("tier").notNull(),
  leetcodeRisk: leetcodeRisk("leetcode_risk").notNull(),
  format: text("format").notNull().default(""),
  evidence: text("evidence").notNull().default(""),
  url: text("url").notNull().default(""),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** One card on the applications board. */
export const applications = pgTable(
  "applications",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    companyId: integer("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "restrict" }),
    role: text("role").notNull().default(""),
    url: text("url").notNull().default(""),
    source: text("source").notNull().default(""),
    stage: appStage("stage").notNull().default("target"),
    appliedOn: text("applied_on"),
    nextStep: text("next_step").notNull().default(""),
    nextStepOn: text("next_step_on"),
    /** Keyed by RECRUITER_QUESTIONS key. */
    recruiterAnswers: jsonb("recruiter_answers").$type<Record<string, { done: boolean; note: string }>>().notNull().default({}),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("applications_applied_on", isDay(t.appliedOn)),
    check("applications_next_step_on", isDay(t.nextStepOn)),
    index("applications_company_idx").on(t.companyId),
  ],
);

/** Phase 2 set-up tasks, seeded with fixed ids. */
export const phase2Tasks = pgTable(
  "phase2_tasks",
  {
    id: text("id").primaryKey(),
    position: smallint("position").notNull(),
    title: text("title").notNull(),
    note: text("note").notNull().default(""),
    doneOn: text("done_on"),
  },
  (t) => [check("phase2_tasks_done_on", isDay(t.doneOn))],
);

/** "Picked for you" on the homepage: articles from the feeds in lib/site/reading.ts, kept 14 days. */
export const readingArticles = pgTable(
  "reading_articles",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    url: text("url").notNull().unique(),
    source: text("source").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),
    /** Hacker News only. */
    points: integer("points"),
    commentsUrl: text("comments_url"),
    /** Set on every refresh that sees the article; the newest one decides when to refetch. */
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("reading_articles_published_idx").on(t.publishedAt)],
);

/**
 * What I did with each article, each kind at most once. No foreign key on purpose: source and
 * tokens are copied here, so what was learned survives the article being pruned.
 */
export const readingEvents = pgTable(
  "reading_events",
  {
    articleId: integer("article_id").notNull(),
    kind: readingEventKind("kind").notNull(),
    source: text("source").notNull(),
    tokens: jsonb("tokens").$type<string[]>().notNull().default([]),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.articleId, t.kind] })],
);
