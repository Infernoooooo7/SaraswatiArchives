import "server-only";

import { and, asc, count, desc, eq, ilike, ne, or, sql, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/db";
import {
  bookmark,
  comment,
  story,
  storyLike,
  storyMedia,
  storyTranslation,
  user,
} from "@/db/schema";
import { PAGE_SIZE, type SortValue } from "@/lib/constants";
import { excerpt, toPrefixTsQuery } from "@/lib/text";

/* -------------------------------------------------------------------------- */
/* Shapes                                                                      */
/* -------------------------------------------------------------------------- */

const cardColumns = {
  id: story.id,
  slug: story.slug,
  title: story.title,
  summary: story.summary,
  textStart: sql<string>`left(${story.contentText}, 320)`,
  category: story.category,
  language: story.language,
  region: story.region,
  place: story.place,
  coverImageUrl: story.coverImageUrl,
  hasAudio: story.hasAudio,
  readingMinutes: story.readingMinutes,
  likesCount: story.likesCount,
  commentsCount: story.commentsCount,
  views: story.views,
  featured: story.featured,
  publishedAt: story.publishedAt,
  createdAt: story.createdAt,
  status: story.status,
  authorId: user.id,
  authorName: user.name,
  authorImage: user.image,
};

type CardRow = Awaited<ReturnType<typeof cardQuery>>[number];

export type StoryCard = {
  id: string;
  slug: string;
  title: string;
  blurb: string;
  category: string;
  language: string;
  region: string | null;
  place: string | null;
  coverImageUrl: string | null;
  hasAudio: boolean;
  readingMinutes: number;
  likesCount: number;
  commentsCount: number;
  views: number;
  featured: boolean;
  status: string;
  publishedAt: Date | null;
  createdAt: Date;
  author: { id: string; name: string; image: string | null };
};

function toCard(row: CardRow): StoryCard {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    blurb: row.summary?.trim() || excerpt(row.textStart ?? "", 200),
    category: row.category,
    language: row.language,
    region: row.region,
    place: row.place,
    coverImageUrl: row.coverImageUrl,
    hasAudio: row.hasAudio,
    readingMinutes: row.readingMinutes,
    likesCount: row.likesCount,
    commentsCount: row.commentsCount,
    views: row.views,
    featured: row.featured,
    status: row.status,
    publishedAt: row.publishedAt,
    createdAt: row.createdAt,
    author: { id: row.authorId, name: row.authorName, image: row.authorImage },
  };
}

function cardQuery() {
  return db
    .select(cardColumns)
    .from(story)
    .innerJoin(user, eq(story.authorId, user.id));
}

const published = eq(story.status, "published");

/* -------------------------------------------------------------------------- */
/* Public, cached reads                                                        */
/* -------------------------------------------------------------------------- */

export async function getFeaturedStories(limit = 5): Promise<StoryCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("stories");

  const rows = await cardQuery()
    .where(published)
    .orderBy(desc(story.featured), desc(story.likesCount), desc(story.publishedAt))
    .limit(limit);
  return rows.map(toCard);
}

export async function getRecentStories(limit = 8): Promise<StoryCard[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("stories");

  const rows = await cardQuery()
    .where(published)
    .orderBy(desc(story.publishedAt))
    .limit(limit);
  return rows.map(toCard);
}

export async function getStoriesWithAudio(limit = 4): Promise<StoryCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("stories");

  const rows = await cardQuery()
    .where(and(published, eq(story.hasAudio, true)))
    .orderBy(desc(story.publishedAt))
    .limit(limit);
  return rows.map(toCard);
}

export type SearchParams = {
  q?: string;
  category?: string;
  region?: string;
  language?: string;
  tag?: string;
  audio?: boolean;
  sort?: SortValue;
  page?: number;
};

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (m) => `\\${m}`);
}

export async function searchStories(params: SearchParams): Promise<{
  items: StoryCard[];
  total: number;
  page: number;
  pageCount: number;
}> {
  "use cache";
  cacheLife("minutes");
  cacheTag("stories");

  const page = Math.max(1, Math.min(params.page ?? 1, 500));
  const conditions: SQL[] = [published];

  if (params.category) conditions.push(sql`${story.category} = ${params.category}`);
  if (params.region) conditions.push(eq(story.region, params.region));
  if (params.language) conditions.push(eq(story.language, params.language));
  if (params.audio) conditions.push(eq(story.hasAudio, true));
  if (params.tag) conditions.push(sql`${story.tags} @> ARRAY[${params.tag}]::text[]`);

  let rank: SQL<number> | null = null;
  const q = params.q?.trim().slice(0, 120);
  if (q) {
    const tsq = toPrefixTsQuery(q);
    const like = `%${escapeLike(q)}%`;
    const matches: SQL[] = [ilike(story.title, like), ilike(story.place, like)];
    if (tsq) {
      matches.unshift(sql`${story.searchVector} @@ to_tsquery('simple', ${tsq})`);
      rank = sql<number>`ts_rank(${story.searchVector}, to_tsquery('simple', ${tsq}))`;
    }
    conditions.push(or(...matches)!);
  }

  const where = and(...conditions);
  const order =
    params.sort === "popular"
      ? [desc(story.views), desc(story.publishedAt)]
      : params.sort === "loved"
        ? [desc(story.likesCount), desc(story.publishedAt)]
        : rank
          ? [desc(rank), desc(story.publishedAt)]
          : [desc(story.publishedAt)];

  const [rows, [{ total }]] = await Promise.all([
    cardQuery()
      .where(where)
      .orderBy(...order)
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(story).where(where),
  ]);

  return {
    items: rows.map(toCard),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getCategoryCounts(): Promise<Record<string, number>> {
  "use cache";
  cacheLife("hours");
  cacheTag("stories");

  const rows = await db
    .select({ category: story.category, n: count() })
    .from(story)
    .where(published)
    .groupBy(story.category);
  return Object.fromEntries(rows.map((r) => [r.category, r.n]));
}

export async function getRegionCounts(): Promise<
  Array<{ region: string; n: number }>
> {
  "use cache";
  cacheLife("hours");
  cacheTag("stories");

  const rows = await db
    .select({ region: story.region, n: count() })
    .from(story)
    .where(and(published, sql`${story.region} is not null`))
    .groupBy(story.region)
    .orderBy(desc(count()));
  return rows.filter((r): r is { region: string; n: number } => !!r.region);
}

export async function getArchiveStats() {
  "use cache";
  cacheLife("hours");
  cacheTag("stories");

  const [row] = await db
    .select({
      stories: count(),
      regions: sql<number>`count(distinct ${story.region})::int`,
      languages: sql<number>`count(distinct ${story.language})::int`,
      tellers: sql<number>`count(distinct ${story.authorId})::int`,
      recordings: sql<number>`count(*) filter (where ${story.hasAudio})::int`,
    })
    .from(story)
    .where(published);
  return row;
}

export type StoryDetail = NonNullable<Awaited<ReturnType<typeof loadStory>>>;

async function loadStory(slug: string) {
  return db.query.story.findFirst({
    where: eq(story.slug, slug),
    columns: { searchVector: false },
    with: {
      author: { columns: { id: true, name: true, image: true, bio: true } },
      media: { orderBy: [asc(storyMedia.position), asc(storyMedia.createdAt)] },
      translations: { columns: { language: true } },
    },
  });
}

/** Any status. Callers decide who may see non-published stories. */
export async function getStoryBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(`story-slug:${slug}`);

  const row = await loadStory(slug);
  if (row) cacheTag(`story:${row.id}`);
  return row ?? null;
}

export async function getPublishedSlugs(limit = 50) {
  "use cache";
  cacheLife("hours");
  cacheTag("stories");

  const rows = await db
    .select({ slug: story.slug, updatedAt: story.updatedAt })
    .from(story)
    .where(published)
    .orderBy(desc(story.publishedAt))
    .limit(limit);
  return rows;
}

export async function getRelatedStories(
  storyId: string,
  category: string,
  region: string | null,
  limit = 3,
): Promise<StoryCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("stories");

  const rows = await cardQuery()
    .where(
      and(
        published,
        ne(story.id, storyId),
        region
          ? or(sql`${story.category} = ${category}`, eq(story.region, region))
          : sql`${story.category} = ${category}`,
      ),
    )
    .orderBy(
      desc(
        sql`(case when ${story.region} = ${region ?? ""} then 1 else 0 end) + (case when ${story.category} = ${category} then 1 else 0 end)`,
      ),
      desc(story.likesCount),
    )
    .limit(limit);
  return rows.map(toCard);
}

export async function getTranslation(storyId: string, language: string) {
  "use cache";
  cacheLife("days");
  cacheTag(`translation:${storyId}:${language}`);

  const row = await db.query.storyTranslation.findFirst({
    where: and(
      eq(storyTranslation.storyId, storyId),
      eq(storyTranslation.language, language),
    ),
  });
  return row ?? null;
}

export type CommentView = {
  id: string;
  body: string;
  createdAt: Date;
  user: { id: string; name: string; image: string | null };
};

export async function getComments(storyId: string): Promise<CommentView[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`comments:${storyId}`);

  const rows = await db
    .select({
      id: comment.id,
      body: comment.body,
      createdAt: comment.createdAt,
      userId: user.id,
      userName: user.name,
      userImage: user.image,
    })
    .from(comment)
    .innerJoin(user, eq(comment.userId, user.id))
    .where(eq(comment.storyId, storyId))
    .orderBy(desc(comment.createdAt))
    .limit(200);
  return rows.map((r) => ({
    id: r.id,
    body: r.body,
    createdAt: r.createdAt,
    user: { id: r.userId, name: r.userName, image: r.userImage },
  }));
}

export async function getPublicProfile(userId: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(`user:${userId}`);

  const row = await db.query.user.findFirst({
    where: eq(user.id, userId),
    columns: { id: true, name: true, image: true, bio: true, role: true, createdAt: true },
  });
  return row ?? null;
}

export async function getAuthorStories(userId: string): Promise<StoryCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("stories", `user:${userId}`);

  const rows = await cardQuery()
    .where(and(published, eq(story.authorId, userId)))
    .orderBy(desc(story.publishedAt))
    .limit(60);
  return rows.map(toCard);
}

/* -------------------------------------------------------------------------- */
/* Request-time reads (never cached: depend on who is asking)                  */
/* -------------------------------------------------------------------------- */

export async function getViewerState(storyId: string, userId: string | null) {
  const [counts] = await db
    .select({
      likesCount: story.likesCount,
      commentsCount: story.commentsCount,
      views: story.views,
    })
    .from(story)
    .where(eq(story.id, storyId));

  if (!userId) {
    return { ...counts, liked: false, bookmarked: false };
  }

  const [[liked], [saved]] = await Promise.all([
    db
      .select({ one: sql<number>`1` })
      .from(storyLike)
      .where(and(eq(storyLike.storyId, storyId), eq(storyLike.userId, userId))),
    db
      .select({ one: sql<number>`1` })
      .from(bookmark)
      .where(and(eq(bookmark.storyId, storyId), eq(bookmark.userId, userId))),
  ]);

  return { ...counts, liked: Boolean(liked), bookmarked: Boolean(saved) };
}

export async function getOwnStories(userId: string): Promise<StoryCard[]> {
  const rows = await cardQuery()
    .where(eq(story.authorId, userId))
    .orderBy(desc(story.updatedAt))
    .limit(100);
  return rows.map(toCard);
}

export async function getBookmarkedStories(userId: string): Promise<StoryCard[]> {
  const rows = await db
    .select(cardColumns)
    .from(bookmark)
    .innerJoin(story, eq(bookmark.storyId, story.id))
    .innerJoin(user, eq(story.authorId, user.id))
    .where(and(eq(bookmark.userId, userId), published))
    .orderBy(desc(bookmark.createdAt))
    .limit(200);
  return rows.map(toCard);
}

export async function getModerationQueue() {
  const rows = await db.query.story.findMany({
    where: eq(story.status, "pending"),
    columns: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      contentText: true,
      category: true,
      region: true,
      language: true,
      aiReview: true,
      createdAt: true,
      updatedAt: true,
    },
    with: { author: { columns: { id: true, name: true, email: true } } },
    orderBy: [asc(story.updatedAt)],
    limit: 100,
  });
  return rows;
}

export async function getRecentlyModerated() {
  return db.query.story.findMany({
    where: or(eq(story.status, "rejected"), sql`${story.aiReview} is not null`),
    columns: {
      id: true,
      slug: true,
      title: true,
      status: true,
      moderationNote: true,
      aiReview: true,
      updatedAt: true,
    },
    orderBy: [desc(story.updatedAt)],
    limit: 20,
  });
}

export async function getStoryForEdit(slug: string) {
  return db.query.story.findFirst({
    where: eq(story.slug, slug),
    columns: { searchVector: false },
    with: {
      media: { orderBy: [asc(storyMedia.position), asc(storyMedia.createdAt)] },
    },
  });
}
