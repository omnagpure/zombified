# Zombified

Zombified is a community website where people write and share zombie stories.
Users sign in with Google, publish stories, read and like other people's stories,
and the most popular stories appear at the top.

The project must run on **free tiers only** until it earns money (ads later).
Never add a service or dependency that costs money without asking first.

## Tech stack (do not change without asking)

- **Framework:** Next.js (latest stable, App Router, TypeScript, Node.js runtime only — no `runtime = "edge"`)
- **Styling:** Tailwind CSS
- **Database, auth, storage:** Supabase (free plan)
  - Postgres database
  - Supabase Auth with **Google OAuth only**
  - Supabase Storage bucket `covers` for story cover images
  - Use `@supabase/ssr` for server/client helpers
- **Hosting:** Cloudflare Workers (free plan) via the `@opennextjs/cloudflare` adapter
  - Vercel is NOT used, because its free plan forbids commercial use (ads)
- **Code hosting:** GitHub

## Core features

1. **Google sign-in.** A `profiles` row is created automatically on first login
   (name and avatar from Google). Users can sign out.
2. **Write stories.** Signed-in users can create, edit and delete their own stories:
   title, body (rich text or Markdown), genre tags, optional cover image.
   Drafts vs published.
3. **Read stories.** Anyone (even signed out) can read published stories.
4. **Likes.** Signed-in users can like/unlike a story. One like per user per story.
5. **Feeds.**
   - **Popular** (home page default): ranked by likes with time decay so new stories can rise.
     Score = `likes_count / power(hours_since_published + 2, 1.5)`
   - **New:** newest first
   - **Top all-time:** most likes
6. **Profiles.** Public author page showing their stories and total likes.
7. **Moderation basics.** "Report story" button; reports stored in a table.

Later (not in v1): comments, search, follow authors, ads.

## Database schema

```sql
-- profiles: one per auth user
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null,
  avatar_url text,
  created_at timestamptz default now()
);

create table stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 150),
  body text not null,
  tags text[] default '{}',
  cover_url text,
  status text not null default 'draft' check (status in ('draft','published')),
  likes_count int not null default 0,
  published_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table likes (
  user_id uuid references profiles(id) on delete cascade,
  story_id uuid references stories(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, story_id)
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  story_id uuid references stories(id) on delete cascade,
  reporter_id uuid references profiles(id) on delete set null,
  reason text,
  created_at timestamptz default now()
);
```

Also needed:
- Trigger on `auth.users` insert → create `profiles` row from Google metadata.
- Trigger on `likes` insert/delete → update `stories.likes_count`.
- Indexes on `stories(status, published_at desc)` and `stories(status, likes_count desc)`.
- A SQL view or function for the Popular ranking.

Keep all schema changes as SQL migration files in `supabase/migrations/`.

## Security rules (Row Level Security is mandatory on every table)

- `profiles`: anyone can read; users can update only their own row.
- `stories`: anyone can read `published` stories; authors can read their own drafts;
  only the author can insert/update/delete their stories.
- `likes`: anyone can read; users can insert/delete only rows where `user_id = auth.uid()`.
- `reports`: signed-in users can insert; nobody can read through the public API.
- Storage `covers`: public read; users can upload only into a folder named after their user id.
- Validate all input on the server. Sanitize story content before rendering (no raw HTML injection).

## Environment variables

Stored in `.env.local` (never commit it; keep `.env.example` with empty values):

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Never put the Supabase service role key in client code.

## Build order (work one phase at a time, and stop after each phase so I can test)

1. **Setup:** Next.js + TypeScript + Tailwind project, Supabase client helpers,
   Cloudflare adapter config, `.env.example`, basic layout with header.
2. **Auth:** Google sign-in/sign-out, profile auto-creation, protected routes.
3. **Stories:** schema + RLS, create/edit/delete pages, story reading page, cover upload.
4. **Feeds and likes:** like button, Popular/New/Top tabs, pagination.
5. **Profiles and reporting:** author pages, report button.
6. **Polish:** mobile-responsive design, loading/empty/error states, SEO metadata,
   Open Graph images for sharing stories.
7. **Deploy:** Cloudflare Workers deployment guide, plus a free scheduled keep-alive
   (Cloudflare Cron Trigger) that queries Supabase daily so the free project
   does not pause after a week of inactivity.

## Design direction

Dark, eerie horror theme: near-black background, blood-red / toxic-green accents,
readable serif for story text, clean sans-serif for UI. Story reading must be
comfortable on phones (good line length, font size, contrast).

## Working style

- Explain what you are about to do before each phase, in simple language.
- When I need to do something manually (Google Cloud console, Supabase dashboard,
  Cloudflare dashboard), give me exact step-by-step instructions.
- Keep code simple and well commented; I am still learning.
- Run the build and fix errors before saying a phase is done.
