-- =====================================================================
-- Phase 3: stories + cover image storage
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- =====================================================================

-- 1. The table ---------------------------------------------------------
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 150),
  -- Max ~100k characters (a long short-story), so nobody can fill up our
  -- free 500 MB database with one giant post.
  body text not null check (char_length(body) between 1 and 100000),
  -- At most 5 tags per story.
  tags text[] default '{}' check (cardinality(tags) <= 5),
  cover_url text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  likes_count int not null default 0,
  published_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Fast lookups for the feeds (Phase 4) and for "my stories".
create index if not exists stories_status_published_at_idx
  on public.stories (status, published_at desc);
create index if not exists stories_status_likes_count_idx
  on public.stories (status, likes_count desc);
create index if not exists stories_author_id_idx
  on public.stories (author_id);

-- 2. Automatic fields --------------------------------------------------
-- Runs before every insert/update so users can't fake these values:
--  * updated_at  = now
--  * published_at = the FIRST time the story is published (kept if the
--    author later switches back to draft and re-publishes, so nobody can
--    "bump" an old story to the top of the New feed)
--  * likes_count = 0 for new stories (only the likes trigger in Phase 4
--    may change it)
create or replace function public.stories_set_auto_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();

  if tg_op = 'INSERT' then
    new.likes_count := 0;
    new.created_at := now();
    new.published_at := case when new.status = 'published' then now() end;
  else
    new.created_at := old.created_at;
    new.published_at := old.published_at;
    if new.status = 'published' and old.published_at is null then
      new.published_at := now();
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists stories_set_auto_fields on public.stories;
create trigger stories_set_auto_fields
  before insert or update on public.stories
  for each row execute function public.stories_set_auto_fields();

-- 3. Row Level Security -------------------------------------------------
alter table public.stories enable row level security;

-- Anyone can read published stories; authors can also read their own drafts.
drop policy if exists "Read published or own stories" on public.stories;
create policy "Read published or own stories"
  on public.stories for select
  to anon, authenticated
  using (status = 'published' or author_id = (select auth.uid()));

-- Only signed-in users, and only as themselves.
drop policy if exists "Authors insert own stories" on public.stories;
create policy "Authors insert own stories"
  on public.stories for insert
  to authenticated
  with check (author_id = (select auth.uid()));

drop policy if exists "Authors update own stories" on public.stories;
create policy "Authors update own stories"
  on public.stories for update
  to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()));

drop policy if exists "Authors delete own stories" on public.stories;
create policy "Authors delete own stories"
  on public.stories for delete
  to authenticated
  using (author_id = (select auth.uid()));

-- Extra safety: users may only write these columns. likes_count, dates and
-- id are managed by the database.
revoke insert, update on public.stories from anon, authenticated;
grant insert (author_id, title, body, tags, cover_url, status)
  on public.stories to authenticated;
grant update (title, body, tags, cover_url, status)
  on public.stories to authenticated;

-- 4. Storage bucket for cover images ----------------------------------
-- Public (anyone can view covers), max 2 MB, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('covers', 'covers', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Files are stored as covers/<user id>/<random name>.jpg
-- storage.foldername(name)[1] is that first folder: it must be YOUR id.
drop policy if exists "Users upload own covers" on storage.objects;
create policy "Users upload own covers"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Needed (together with delete) so users can remove their old covers.
drop policy if exists "Users see own cover files" on storage.objects;
create policy "Users see own cover files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users delete own covers" on storage.objects;
create policy "Users delete own covers"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- (Viewing covers needs no policy: files in a public bucket are readable
-- by anyone through their public URL.)
