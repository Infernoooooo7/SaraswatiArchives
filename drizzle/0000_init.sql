CREATE SCHEMA "saraswati";
--> statement-breakpoint
CREATE TYPE "saraswati"."media_kind" AS ENUM('image', 'audio', 'video');--> statement-breakpoint
CREATE TYPE "saraswati"."story_category" AS ENUM('folklore', 'tradition', 'song', 'dance', 'festival', 'ritual', 'craft', 'cuisine', 'other');--> statement-breakpoint
CREATE TYPE "saraswati"."story_status" AS ENUM('draft', 'pending', 'published', 'rejected');--> statement-breakpoint
CREATE TABLE "saraswati"."account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saraswati"."ai_usage" (
	"id" serial PRIMARY KEY NOT NULL,
	"subject" text NOT NULL,
	"action" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saraswati"."bookmark" (
	"user_id" text NOT NULL,
	"story_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookmark_user_id_story_id_pk" PRIMARY KEY("user_id","story_id")
);
--> statement-breakpoint
CREATE TABLE "saraswati"."comment" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"story_id" text NOT NULL,
	"user_id" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saraswati"."rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "saraswati"."session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "saraswati"."story" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"content" text NOT NULL,
	"content_text" text DEFAULT '' NOT NULL,
	"category" "saraswati"."story_category" DEFAULT 'other' NOT NULL,
	"language" text DEFAULT 'en' NOT NULL,
	"region" text,
	"place" text,
	"cover_image_url" text,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"author_id" text NOT NULL,
	"status" "saraswati"."story_status" DEFAULT 'draft' NOT NULL,
	"moderation_note" text,
	"ai_review" jsonb,
	"featured" boolean DEFAULT false NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"likes_count" integer DEFAULT 0 NOT NULL,
	"comments_count" integer DEFAULT 0 NOT NULL,
	"reading_minutes" integer DEFAULT 1 NOT NULL,
	"has_audio" boolean DEFAULT false NOT NULL,
	"search_vector" "tsvector",
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "story_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "saraswati"."story_like" (
	"user_id" text NOT NULL,
	"story_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "story_like_user_id_story_id_pk" PRIMARY KEY("user_id","story_id")
);
--> statement-breakpoint
CREATE TABLE "saraswati"."story_media" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"story_id" text NOT NULL,
	"kind" "saraswati"."media_kind" NOT NULL,
	"url" text NOT NULL,
	"pathname" text,
	"content_type" text,
	"size" integer,
	"caption" text,
	"transcript" text,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saraswati"."story_translation" (
	"story_id" text NOT NULL,
	"language" text NOT NULL,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"model" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "story_translation_story_id_language_pk" PRIMARY KEY("story_id","language")
);
--> statement-breakpoint
CREATE TABLE "saraswati"."user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"role" text DEFAULT 'user' NOT NULL,
	"bio" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "saraswati"."verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "saraswati"."account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "saraswati"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saraswati"."bookmark" ADD CONSTRAINT "bookmark_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "saraswati"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saraswati"."bookmark" ADD CONSTRAINT "bookmark_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "saraswati"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saraswati"."comment" ADD CONSTRAINT "comment_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "saraswati"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saraswati"."comment" ADD CONSTRAINT "comment_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "saraswati"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saraswati"."session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "saraswati"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saraswati"."story" ADD CONSTRAINT "story_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "saraswati"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saraswati"."story_like" ADD CONSTRAINT "story_like_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "saraswati"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saraswati"."story_like" ADD CONSTRAINT "story_like_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "saraswati"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saraswati"."story_media" ADD CONSTRAINT "story_media_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "saraswati"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saraswati"."story_translation" ADD CONSTRAINT "story_translation_story_id_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "saraswati"."story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_id_idx" ON "saraswati"."account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "ai_usage_subject_idx" ON "saraswati"."ai_usage" USING btree ("subject","action","created_at");--> statement-breakpoint
CREATE INDEX "bookmark_story_idx" ON "saraswati"."bookmark" USING btree ("story_id");--> statement-breakpoint
CREATE INDEX "comment_story_idx" ON "saraswati"."comment" USING btree ("story_id","created_at");--> statement-breakpoint
CREATE INDEX "session_user_id_idx" ON "saraswati"."session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "story_status_published_idx" ON "saraswati"."story" USING btree ("status","published_at");--> statement-breakpoint
CREATE INDEX "story_author_idx" ON "saraswati"."story" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "story_category_idx" ON "saraswati"."story" USING btree ("category");--> statement-breakpoint
CREATE INDEX "story_region_idx" ON "saraswati"."story" USING btree ("region");--> statement-breakpoint
CREATE INDEX "story_search_idx" ON "saraswati"."story" USING gin ("search_vector");--> statement-breakpoint
CREATE INDEX "story_like_story_idx" ON "saraswati"."story_like" USING btree ("story_id");--> statement-breakpoint
CREATE INDEX "story_media_story_idx" ON "saraswati"."story_media" USING btree ("story_id","position");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "saraswati"."verification" USING btree ("identifier");