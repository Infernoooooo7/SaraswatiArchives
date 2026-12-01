# Saraswati Archives — rebuild design

Date: 2026-12-01 · Status: approved by request ("rebuild everything, deploy to Vercel, do it better")

## Intent

Saraswati Archives is a community archive for India's living cultural heritage:
folk tales, songs, dances, festivals, rituals, crafts and food, told by the
people who carry them, with photos and audio recordings, readable in any Indian
language through AI translation.

The original repo had an Express + MongoDB API (stories, users, comments, likes,
Gemini translate/tag/summary helpers) and a React client that was never
committed (broken submodule pointer). It also committed `node_modules` and a
live `.env`. The rebuild replaces it with one deployable full-stack app.

## Goals

- Everything the original promised, working end to end: accounts, story
  creation with media, explore/search/filter, likes, comments, translations,
  AI tags and summaries, moderation.
- Better: real auth and authorization on every mutation, media uploads,
  audio recordings with transcription, bookmarks, profiles, a moderator queue,
  AI-assisted moderation, multilingual-friendly typography, fast pages.
- Deployed on Vercel with a public production URL.

## Non-goals / anti-goals

- No hand-rolled crypto, auth, editor or UI primitives: use maintained OSS.
- No secrets in the repo. No feature that silently fails without its service;
  each optional service degrades with a clear message.
- No map of India with disputed boundaries (regions are a list of states/UTs).

## Approaches considered

1. **Next.js full-stack (chosen).** One app: React Server Components for pages,
   Server Actions for mutations, Route Handlers for auth/uploads/AI streams.
   Best fit for Vercel, one deploy, no CORS.
2. Keep Express API + separate Vite client. Two deploys, duplicated auth and
   types, and the original client would still need to be rewritten.
3. Supabase-only (client-side supabase-js + RLS). Fast to wire, but Supabase
   Auth's default mailer only emails team members, so public sign-up breaks
   without custom SMTP.

## Stack (all open source)

| Concern | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components, React Compiler) |
| UI | Tailwind CSS v4, shadcn/ui (Radix), lucide icons, sonner, next-themes |
| Auth | Better Auth (email/password, optional Google/GitHub), admin plugin for roles |
| DB | Postgres (Supabase in production, local PG 16 in dev) via Drizzle ORM + node-postgres (pg) |
| Search | Postgres full-text search (`simple` config, weighted) + `pg_trgm` |
| Media | Vercel Blob client uploads (local-disk fallback in dev) |
| Editor | Tiptap 3 (HTML, sanitized server-side with sanitize-html) |
| Audio | wavesurfer.js player; lightbox: yet-another-react-lightbox |
| AI | AI SDK 7 + Vercel AI Gateway (Gemini): translate, summary + tags, polish, transcribe, moderation |
| Tests | Vitest (units), Playwright (e2e against local PG with mocked AI) |

## Data model

Better Auth tables (`user`, `session`, `account`, `verification`, `rate_limit`)
plus `story`, `story_media`, `story_translation`, `story_like`, `bookmark`,
`comment`, `ai_usage`. Stories have `status` draft → pending → published /
rejected, a generated weighted `tsvector`, denormalized like/comment counts,
`tags text[]`, region (state/UT) and place.

## Key behaviours

- Submit → AI moderation (relevance + safety). Clear passes publish
  immediately; everything else (or AI unavailable) goes to the moderator queue.
- Translations are generated once per language and cached in the DB.
- AI calls are rate limited per user/IP per day (DB-backed).
- Roles: user, moderator, admin. The first admin claims the role with a
  one-time bootstrap token (`ADMIN_BOOTSTRAP_TOKEN`); `ADMIN_EMAILS` also works.
- Public reads are cached (`use cache` + tags) and invalidated by mutations;
  session-dependent UI streams behind Suspense.

## Left to the builder

Visual design details, copy, seed content, exact rate limits.
