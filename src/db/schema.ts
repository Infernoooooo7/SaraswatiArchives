import { relations, sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Everything lives in its own Postgres schema so that, on Supabase, none of it
 * is exposed through the auto-generated Data API (which only serves `public`).
 */
export const appSchema = pgSchema("saraswati");

const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/* -------------------------------------------------------------------------- */
/* Better Auth tables                                                          */
/* -------------------------------------------------------------------------- */

export const user = appSchema.table("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role").notNull().default("user"),
  bio: text("bio"),
  ...timestamps,
});

export const session = appSchema.table(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = appSchema.table(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    ...timestamps,
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = appSchema.table(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

export const rateLimit = appSchema.table("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* -------------------------------------------------------------------------- */
/* Archive tables                                                              */
/* -------------------------------------------------------------------------- */

export const storyStatus = appSchema.enum("story_status", [
  "draft",
  "pending",
  "published",
  "rejected",
]);

export const storyCategory = appSchema.enum("story_category", [
  "folklore",
  "tradition",
  "song",
  "dance",
  "festival",
  "ritual",
  "craft",
  "cuisine",
  "other",
]);

export const mediaKind = appSchema.enum("media_kind", ["image", "audio", "video"]);

export type AiReview = {
  verdict: "publish" | "review" | "reject";
  isHeritage: boolean;
  isSafe: boolean;
  reasons: string[];
  model?: string;
  at: string;
};

export const story = appSchema.table(
  "story",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary"),
    /** Sanitized HTML from the editor. */
    content: text("content").notNull(),
    /** Plain-text projection of `content`, used for search and AI. */
    contentText: text("content_text").notNull().default(""),
    category: storyCategory("category").notNull().default("other"),
    language: text("language").notNull().default("en"),
    region: text("region"),
    place: text("place"),
    coverImageUrl: text("cover_image_url"),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: storyStatus("status").notNull().default("draft"),
    moderationNote: text("moderation_note"),
    aiReview: jsonb("ai_review").$type<AiReview>(),
    featured: boolean("featured").notNull().default(false),
    views: integer("views").notNull().default(0),
    likesCount: integer("likes_count").notNull().default(0),
    commentsCount: integer("comments_count").notNull().default(0),
    readingMinutes: integer("reading_minutes").notNull().default(1),
    hasAudio: boolean("has_audio").notNull().default(false),
    /** Maintained by the `story_search_vector` trigger (see migrations). */
    searchVector: tsvector("search_vector"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("story_status_published_idx").on(t.status, t.publishedAt),
    index("story_author_idx").on(t.authorId),
    index("story_category_idx").on(t.category),
    index("story_region_idx").on(t.region),
    index("story_search_idx").using("gin", t.searchVector),
  ],
);

export const storyMedia = appSchema.table(
  "story_media",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    storyId: text("story_id")
      .notNull()
      .references(() => story.id, { onDelete: "cascade" }),
    kind: mediaKind("kind").notNull(),
    url: text("url").notNull(),
    pathname: text("pathname"),
    contentType: text("content_type"),
    size: integer("size"),
    caption: text("caption"),
    transcript: text("transcript"),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("story_media_story_idx").on(t.storyId, t.position)],
);

export const storyTranslation = appSchema.table(
  "story_translation",
  {
    storyId: text("story_id")
      .notNull()
      .references(() => story.id, { onDelete: "cascade" }),
    language: text("language").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    model: text("model"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.storyId, t.language] })],
);

export const storyLike = appSchema.table(
  "story_like",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    storyId: text("story_id")
      .notNull()
      .references(() => story.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.storyId] }),
    index("story_like_story_idx").on(t.storyId),
  ],
);

export const bookmark = appSchema.table(
  "bookmark",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    storyId: text("story_id")
      .notNull()
      .references(() => story.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.storyId] }),
    index("bookmark_story_idx").on(t.storyId),
  ],
);

export const comment = appSchema.table(
  "comment",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    storyId: text("story_id")
      .notNull()
      .references(() => story.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    ...timestamps,
  },
  (t) => [index("comment_story_idx").on(t.storyId, t.createdAt)],
);

export const aiUsage = appSchema.table(
  "ai_usage",
  {
    id: serial("id").primaryKey(),
    subject: text("subject").notNull(),
    action: text("action").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("ai_usage_subject_idx").on(t.subject, t.action, t.createdAt)],
);

/* -------------------------------------------------------------------------- */
/* Relations                                                                   */
/* -------------------------------------------------------------------------- */

export const userRelations = relations(user, ({ many }) => ({
  stories: many(story),
  sessions: many(session),
  accounts: many(account),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const storyRelations = relations(story, ({ one, many }) => ({
  author: one(user, { fields: [story.authorId], references: [user.id] }),
  media: many(storyMedia),
  translations: many(storyTranslation),
  comments: many(comment),
}));

export const storyMediaRelations = relations(storyMedia, ({ one }) => ({
  story: one(story, { fields: [storyMedia.storyId], references: [story.id] }),
}));

export const storyTranslationRelations = relations(
  storyTranslation,
  ({ one }) => ({
    story: one(story, {
      fields: [storyTranslation.storyId],
      references: [story.id],
    }),
  }),
);

export const commentRelations = relations(comment, ({ one }) => ({
  story: one(story, { fields: [comment.storyId], references: [story.id] }),
  user: one(user, { fields: [comment.userId], references: [user.id] }),
}));

export type User = typeof user.$inferSelect;
export type Story = typeof story.$inferSelect;
export type NewStory = typeof story.$inferInsert;
export type StoryMedia = typeof storyMedia.$inferSelect;
export type Comment = typeof comment.$inferSelect;
