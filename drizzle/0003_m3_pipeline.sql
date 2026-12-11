CREATE TYPE "public"."app_stage" AS ENUM('target', 'applied', 'recruiter_call', 'technical', 'onsite', 'offer', 'closed');--> statement-breakpoint
CREATE TYPE "public"."company_tier" AS ENUM('A', 'B', 'C');--> statement-breakpoint
CREATE TYPE "public"."leetcode_risk" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TABLE "applications" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "applications_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"company_id" integer NOT NULL,
	"role" text DEFAULT '' NOT NULL,
	"url" text DEFAULT '' NOT NULL,
	"source" text DEFAULT '' NOT NULL,
	"stage" "app_stage" DEFAULT 'target' NOT NULL,
	"applied_on" text,
	"next_step" text DEFAULT '' NOT NULL,
	"next_step_on" text,
	"recruiter_answers" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "applications_applied_on" CHECK ("applications"."applied_on" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
	CONSTRAINT "applications_next_step_on" CHECK ("applications"."next_step_on" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
);
--> statement-breakpoint
CREATE TABLE "companies" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "companies_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"tier" "company_tier" NOT NULL,
	"leetcode_risk" "leetcode_risk" NOT NULL,
	"format" text DEFAULT '' NOT NULL,
	"evidence" text DEFAULT '' NOT NULL,
	"url" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "companies_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "phase2_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"position" smallint NOT NULL,
	"title" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"done_on" text,
	CONSTRAINT "phase2_tasks_done_on" CHECK ("phase2_tasks"."done_on" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
);
--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "weekly_app_target" smallint DEFAULT 5 NOT NULL;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "applications_company_idx" ON "applications" USING btree ("company_id");