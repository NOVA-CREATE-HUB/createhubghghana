CREATE SCHEMA "app";
--> statement-breakpoint
CREATE TYPE "app"."content_status" AS ENUM('draft', 'published', 'changed', 'archived');--> statement-breakpoint
CREATE TYPE "app"."content_type" AS ENUM('page', 'programme', 'event', 'story', 'post', 'resource', 'report', 'partner', 'impact_stat', 'tour_stop', 'team_member');--> statement-breakpoint
CREATE TYPE "app"."media_kind" AS ENUM('image', 'document', 'video');--> statement-breakpoint
CREATE TYPE "app"."role" AS ENUM('admin', 'editor', 'contributor', 'viewer');--> statement-breakpoint
CREATE TYPE "app"."singleton_key" AS ENUM('homepage', 'navigation', 'site_settings');--> statement-breakpoint
CREATE TYPE "app"."submission_status" AS ENUM('new', 'in_review', 'accepted', 'declined', 'archived');--> statement-breakpoint
CREATE TYPE "app"."submission_type" AS ENUM('school_interest', 'student_application', 'volunteer', 'partnership', 'event_registration', 'contact');--> statement-breakpoint
CREATE TABLE "app"."audit_log" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "app"."audit_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"user_id" uuid,
	"actor_name" text DEFAULT '' NOT NULL,
	"actor_email" text DEFAULT '' NOT NULL,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text,
	"summary" text DEFAULT '' NOT NULL,
	"diff" jsonb,
	"ip_hash" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."audit_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."content_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "app"."content_type" NOT NULL,
	"slug" text NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"status" "app"."content_status" DEFAULT 'draft' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"draft" jsonb NOT NULL,
	"published" jsonb,
	"published_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "content_slug_format" CHECK ("app"."content_items"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
--> statement-breakpoint
ALTER TABLE "app"."content_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."form_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "app"."submission_type" NOT NULL,
	"status" "app"."submission_status" DEFAULT 'new' NOT NULL,
	"payload" jsonb NOT NULL,
	"programme_id" uuid,
	"event_id" uuid,
	"notes" text DEFAULT '' NOT NULL,
	"ip_hash" text DEFAULT '' NOT NULL,
	"user_agent" text DEFAULT '' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid
);
--> statement-breakpoint
ALTER TABLE "app"."form_submissions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"original_filename" text DEFAULT '' NOT NULL,
	"mime" text NOT NULL,
	"kind" "app"."media_kind" NOT NULL,
	"size" integer NOT NULL,
	"width" integer,
	"height" integer,
	"alt" text DEFAULT '' NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"credit" text DEFAULT '' NOT NULL,
	"licence" text DEFAULT '' NOT NULL,
	"folder" text DEFAULT '' NOT NULL,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_by" uuid,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."media" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"reset_at" timestamp (3) with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."rate_limits" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"content_id" uuid,
	"singleton_key" "app"."singleton_key",
	"slug" text,
	"payload" jsonb NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "revisions_one_owner" CHECK (("app"."revisions"."content_id" IS NULL) <> ("app"."revisions"."singleton_key" IS NULL))
);
--> statement-breakpoint
ALTER TABLE "app"."revisions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token_hash" text NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"ip_hash" text DEFAULT '' NOT NULL,
	"user_agent" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."singletons" (
	"key" "app"."singleton_key" PRIMARY KEY NOT NULL,
	"status" "app"."content_status" DEFAULT 'draft' NOT NULL,
	"draft" jsonb NOT NULL,
	"published" jsonb,
	"published_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid
);
--> statement-breakpoint
ALTER TABLE "app"."singletons" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "app"."users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "app"."role" DEFAULT 'viewer' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_login_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_lower" CHECK ("app"."users"."email" = lower("app"."users"."email"))
);
--> statement-breakpoint
ALTER TABLE "app"."users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "app"."audit_log" ADD CONSTRAINT "audit_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."content_items" ADD CONSTRAINT "content_items_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."content_items" ADD CONSTRAINT "content_items_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."form_submissions" ADD CONSTRAINT "form_submissions_programme_id_content_items_id_fk" FOREIGN KEY ("programme_id") REFERENCES "app"."content_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."form_submissions" ADD CONSTRAINT "form_submissions_event_id_content_items_id_fk" FOREIGN KEY ("event_id") REFERENCES "app"."content_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."form_submissions" ADD CONSTRAINT "form_submissions_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."media" ADD CONSTRAINT "media_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."revisions" ADD CONSTRAINT "revisions_content_id_content_items_id_fk" FOREIGN KEY ("content_id") REFERENCES "app"."content_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."revisions" ADD CONSTRAINT "revisions_singleton_key_singletons_key_fk" FOREIGN KEY ("singleton_key") REFERENCES "app"."singletons"("key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."revisions" ADD CONSTRAINT "revisions_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "app"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."singletons" ADD CONSTRAINT "singletons_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "app"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_at_idx" ON "app"."audit_log" USING btree ("at");--> statement-breakpoint
CREATE INDEX "audit_entity_idx" ON "app"."audit_log" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "content_type_slug_key" ON "app"."content_items" USING btree ("type","slug");--> statement-breakpoint
CREATE INDEX "content_type_status_idx" ON "app"."content_items" USING btree ("type","status");--> statement-breakpoint
CREATE INDEX "content_type_order_idx" ON "app"."content_items" USING btree ("type","sort_order");--> statement-breakpoint
CREATE INDEX "content_updated_idx" ON "app"."content_items" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "submissions_type_status_idx" ON "app"."form_submissions" USING btree ("type","status","created_at");--> statement-breakpoint
CREATE INDEX "submissions_created_idx" ON "app"."form_submissions" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "submissions_event_idx" ON "app"."form_submissions" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "submissions_programme_idx" ON "app"."form_submissions" USING btree ("programme_id");--> statement-breakpoint
CREATE UNIQUE INDEX "media_key_key" ON "app"."media" USING btree ("key");--> statement-breakpoint
CREATE INDEX "media_folder_idx" ON "app"."media" USING btree ("folder");--> statement-breakpoint
CREATE INDEX "media_kind_idx" ON "app"."media" USING btree ("kind");--> statement-breakpoint
CREATE INDEX "media_created_idx" ON "app"."media" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "rate_limits_reset_idx" ON "app"."rate_limits" USING btree ("reset_at");--> statement-breakpoint
CREATE INDEX "revisions_content_idx" ON "app"."revisions" USING btree ("content_id","created_at");--> statement-breakpoint
CREATE INDEX "revisions_singleton_idx" ON "app"."revisions" USING btree ("singleton_key","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "app"."sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "app"."sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_expires_idx" ON "app"."sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_key" ON "app"."users" USING btree ("email");