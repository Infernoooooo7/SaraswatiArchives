# Saraswati Archives

A community archive of India's living heritage: folk tales, songs, dances,
festivals, rituals, crafts and food, told by the people who carry them, with
their photographs and recordings, and readable in any Indian language.

**Live:** https://saraswati-archives.vercel.app

## What you can do

- **Read and listen.** Stories are typeset for long reading, with matched
  fonts for every major Indian script and a waveform player for recordings.
- **Read in your language.** Any story can be translated into 16 languages
  (Hindi, Bengali, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Odia,
  Punjabi, Assamese, Urdu, Sanskrit and more). Translations stream in, are
  saved once for everyone, and are always marked as machine-made.
- **Find stories.** Full-text search in any script, filters for tradition,
  region, language and recordings, and pages for every state and territory.
- **Share a story.** A focused editor with photos, audio and video uploads,
  draft saving and recovery. Optional AI helpers transcribe recordings, suggest
  a summary and tags, and offer a gently polished version of the text.
- **Take part.** Appreciate and save stories, join the conversation under
  each one, and keep a profile of what you've shared.
- **Keep it trustworthy.** Every submission gets an AI first-pass check; clear
  passes publish immediately, anything uncertain waits in a moderator queue.
  Admins assign moderators.

## Built with

Everything is assembled from maintained open-source projects rather than
written from scratch.

| Concern | Project |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Cache Components, React Compiler), React 19 |
| UI | [Tailwind CSS 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) on [Radix](https://www.radix-ui.com), [lucide](https://lucide.dev), [sonner](https://sonner.emilkowal.ski), [next-themes](https://github.com/pacocoursey/next-themes), [@tailwindcss/typography](https://github.com/tailwindlabs/tailwindcss-typography) |
| Type | [Anek](https://github.com/EkType/Anek) (Ek Type, every Indian script), [Eczar](https://github.com/rosettatype/eczar), Noto Nastaliq Urdu |
| Auth | [Better Auth](https://www.better-auth.com) (email and password; Google and GitHub when configured) |
| Database | Postgres via [Drizzle ORM](https://orm.drizzle.team) and [node-postgres](https://node-postgres.com), pooled the way Vercel documents for Fluid Compute; full-text search and `pg_trgm` |
| Editor | [Tiptap 3](https://tiptap.dev), sanitized with [sanitize-html](https://github.com/apostrophecms/sanitize-html) |
| Media | [Vercel Blob](https://vercel.com/docs/vercel-blob) client uploads, [wavesurfer.js](https://wavesurfer.xyz), [yet-another-react-lightbox](https://yet-another-react-lightbox.com) |
| AI | [AI SDK 7](https://ai-sdk.dev) through [Vercel AI Gateway](https://vercel.com/ai-gateway) (Gemini models) |
| URL state | [nuqs](https://nuqs.dev) |
| Tests | [Vitest](https://vitest.dev), [Playwright](https://playwright.dev) |

## How it fits together

```
Browser ──► Next.js on Vercel (Fluid Compute, Node.js)
              ├─ Pages: static shells + cached reads ("use cache", tagged),
              │         session-dependent parts streamed behind <Suspense>
              ├─ Server Actions: save/submit story, likes, saves, comments,
              │                  moderation, profile (each re-checks the session)
              ├─ Route handlers: /api/auth (Better Auth), /api/upload (Blob tokens),
              │                  /api/ai/* (translate, polish, insights, transcribe)
              └─ Postgres (schema "saraswati")   Vercel Blob   AI Gateway
```

- All tables live in a dedicated `saraswati` Postgres schema, so on Supabase
  nothing is exposed through the auto-generated Data API.
- Public pages are prerendered and invalidated by tag when stories change;
  likes, saves and other per-person state stream in separately.
- Story HTML is sanitized on write and on render. AI output travels as plain
  text and is escaped before it becomes HTML.
- AI calls are rate limited per person and site-wide per day.

## Run it locally

Requirements: Node.js 22+, Postgres 16+.

```bash
npm install
cp .env.example .env.local            # set DATABASE_URL and BETTER_AUTH_SECRET
npm run db:migrate                     # create the schema
npm run db:seed                        # optional: 17 starter stories
npm run dev
```

Without a Vercel Blob token or AI Gateway key, add `UPLOADS_MODE=local`,
`NEXT_PUBLIC_UPLOADS_MODE=local` and `AI_MOCK=1` to `.env.local`: uploads are
kept on disk and the AI helpers return deterministic sample output.

### Tests

```bash
npm test                               # unit tests (sanitizing, search, parsing)
npm run build && npm run test:e2e      # browser tests against the production build
```

The end-to-end suite signs up, writes and publishes a story with a photo,
translates, likes, saves, comments, edits, claims admin and moderates. It only
runs against a local database and cleans up after itself.

## Deploy

1. **Database.** Create a Postgres database (for example Supabase or Neon) and
   apply `drizzle/0000_init.sql`, `drizzle/0001_search_and_triggers.sql`, and
   optionally `drizzle/seed.sql`. On Supabase, create a dedicated login role
   for the app instead of using the owner password:

   ```sql
   create role app_user login password '<strong password>';
   grant usage on schema saraswati to app_user;
   grant select, insert, update, delete on all tables in schema saraswati to app_user;
   grant usage, select on all sequences in schema saraswati to app_user;
   grant usage on schema extensions to app_user;
   ```

   Connect through the transaction pooler (port 6543) as
   `app_user.<project-ref>`.
2. **Vercel project.** Import the repository. Set `DATABASE_URL`,
   `BETTER_AUTH_SECRET`, `ADMIN_BOOTSTRAP_TOKEN` and `CRON_SECRET`.
3. **Media.** Create a public Blob store and connect it to the project.
4. **AI.** Nothing to configure: the AI Gateway authenticates with the
   deployment's OIDC token. Adjust `AI_GLOBAL_DAILY_LIMIT` to cap spend.
5. **Admin.** Sign up on the live site, then open
   `/admin/claim?token=<ADMIN_BOOTSTRAP_TOKEN>`.

`vercel.json` schedules a daily housekeeping call that keeps free-tier
databases from pausing, prunes old AI usage rows and deletes uploads that never
made it into a saved story (after a 14-day grace period, since an unsaved
draft in the browser can still point at them). Files are also removed as soon
as their story is deleted or they are taken out of a story or profile, but only
files in the uploader's own folder that nothing else still uses.

## Project layout

```
src/app            routes (pages, route handlers, sitemap, robots)
src/actions        server actions
src/components     ui/ (shadcn), story/, editor/, explore/, layout/, moderation/
src/db             Drizzle schema, client, cached queries
src/lib            auth, AI, sanitizing, validation, text helpers
drizzle            SQL migrations and seed data
scripts            seed builder
tests              unit and end-to-end tests
```

## Contributing stories

See the [guidelines on the About page](src/app/about/page.tsx): credit your
teller, ask before sharing someone's voice or photo, describe every community
with respect, and keep private details out.
