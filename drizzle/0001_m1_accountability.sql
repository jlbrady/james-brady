CREATE TYPE "public"."email_kind" AS ENUM('evening', 'morning_after', 'checkin', 'partner');--> statement-breakpoint
CREATE TABLE "email_log" (
	"kind" "email_kind" NOT NULL,
	"day" text NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "email_log_kind_day_pk" PRIMARY KEY("kind","day"),
	CONSTRAINT "email_log_day" CHECK ("email_log"."day" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "magic_links" (
	"nonce" text PRIMARY KEY NOT NULL,
	"day" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "attempts" ADD COLUMN "minutes" smallint;--> statement-breakpoint
ALTER TABLE "attempts" ADD COLUMN "out_loud" boolean;--> statement-breakpoint
ALTER TABLE "checkins" ADD COLUMN "went_well" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "checkins" ADD COLUMN "stuck" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "checkins" ADD COLUMN "next_week" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "checkins" ADD COLUMN "conf_coding" smallint;--> statement-breakpoint
ALTER TABLE "checkins" ADD COLUMN "conf_design" smallint;--> statement-breakpoint
ALTER TABLE "checkins" ADD COLUMN "conf_behavioral" smallint;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "display_name" text;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "reminder_email" text;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "reminders_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "evening_time" text DEFAULT '19:30' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "morning_time" text DEFAULT '08:00' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "checkin_time" text DEFAULT '18:00' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "public_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "public_slug" text;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "partner_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "partner_email" text;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "partner_time" text DEFAULT '20:00' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "settings_public_slug" ON "settings" USING btree ("public_slug");--> statement-breakpoint
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_minutes" CHECK ("attempts"."minutes" between 1 and 600);--> statement-breakpoint
ALTER TABLE "checkins" ADD CONSTRAINT "checkins_conf" CHECK (coalesce("checkins"."conf_coding", 1) between 1 and 5 and coalesce("checkins"."conf_design", 1) between 1 and 5 and coalesce("checkins"."conf_behavioral", 1) between 1 and 5);--> statement-breakpoint
UPDATE "checkins" SET "went_well" = "text" WHERE "text" <> '' AND "went_well" = '';