-- =====================================================================
-- Search + admin moderation
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Then make yourself an admin (see the very bottom of this file).
-- =====================================================================

-- =====================================================================
-- PART 1: SEARCH
-- =====================================================================

-- 1. A search index for every story -------------------------------------
-- `search` is filled in by Postgres itself whenever a story is saved
-- ("generated always ... stored"). It holds the words of the title and
-- body in a searchable form ('english' rules: "running" -> "run", and
-- small words like "the" are skipped). Title words count more (weight A)
-- than body words (weight B).
alter table public.stories
  add column if not exists search tsvector
  generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(body, '')), 'B')
  ) stored;

-- GIN index = fast word lookups, even with thousands of stories.
create index if not exists stories_search_idx
  on public.stories using gin (search);

-- 2. The search function ------------------------------------------------
-- websearch_to_tsquery understands what people type in search boxes:
--   zombie dog        -> both words
--   "last bus"        -> that exact phrase
--   zombie -romance   -> without "romance"
--   zombie or ghoul   -> either word
-- A search that is exactly a tag name (e.g. "outbreak") also finds
-- stories with that tag. Best matches first, newest first on ties.
-- Runs with the visitor's permissions, so RLS still applies.
create or replace function public.search_stories(
  q text,
  page_size int default 10,
  page_offset int default 0
)
returns setof public.stories
language sql
stable
set search_path = ''
as $$
  with query as (
    select
      websearch_to_tsquery('english', left(coalesce(q, ''), 100)) as tsq,
      lower(btrim(coalesce(q, ''))) as raw
  )
  select s.*
  from public.stories s, query
  where s.status = 'published'
    and not s.hidden
    and (s.search @@ query.tsq or query.raw = any (s.tags))
  order by
    ts_rank(s.search, query.tsq) desc,
    s.published_at desc,
    s.id
  limit least(greatest(page_size, 1), 50)
  offset greatest(page_offset, 0);
$$;

grant execute on function public.search_stories(text, int, int) to anon, authenticated;

-- =====================================================================
-- PART 2: ADMINS
-- =====================================================================

-- 3. Who is an admin ----------------------------------------------------
-- Nobody can read or change this table through the website or API (RLS
-- on, no policies). You add admins in the SQL Editor (see the bottom).
create table if not exists public.admins (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz default now()
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

-- 4. "Am I an admin?" -----------------------------------------------------
-- security definer: it may look in the admins table on your behalf, but
-- it only ever answers yes/no about YOU (auth.uid()).
-- Signed-out visitors also need to run it (it is used in a read policy
-- below); for them it simply returns false.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a where a.user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- 5. Admins can read hidden stories (to review them) ---------------------
-- Drafts stay private: admins still can't read other people's drafts.
drop policy if exists "Read published or own stories" on public.stories;
create policy "Read published or own stories"
  on public.stories for select
  to anon, authenticated
  using (
    (status = 'published' and (not hidden or (select public.is_admin())))
    or author_id = (select auth.uid())
  );

-- 6. The moderation queue -------------------------------------------------
-- Every story that has reports or is hidden, with its report count and
-- the reasons people gave. Hidden ones first, then most reported.
create or replace function public.admin_report_queue()
returns table (
  story_id uuid,
  title text,
  author_id uuid,
  author_name text,
  status text,
  hidden boolean,
  report_count bigint,
  last_reported_at timestamptz,
  reasons text[]
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception 'Not allowed';
  end if;

  return query
  select
    s.id,
    s.title,
    s.author_id,
    p.display_name,
    s.status,
    s.hidden,
    count(r.id),
    max(r.created_at),
    coalesce(
      array_agg(r.reason order by r.created_at desc) filter (where r.reason is not null),
      '{}'
    )
  from public.stories s
  left join public.reports r on r.story_id = s.id
  left join public.profiles p on p.id = s.author_id
  where s.hidden
     or exists (select 1 from public.reports x where x.story_id = s.id)
  group by s.id, p.display_name
  order by s.hidden desc, count(r.id) desc, max(r.created_at) desc nulls last
  limit 200;
end;
$$;

revoke execute on function public.admin_report_queue() from public, anon;
grant execute on function public.admin_report_queue() to authenticated;

-- 7. Moderation actions -----------------------------------------------------
--   'hide'    -> hide the story
--   'restore' -> unhide it AND clear its reports (otherwise the next
--                report would hide it again straight away)
--   'dismiss' -> clear its reports, keep it as it is (it was fine)
create or replace function public.admin_moderate(story uuid, action text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed';
  end if;

  if action = 'hide' then
    update public.stories set hidden = true where id = story;
  elsif action = 'restore' then
    update public.stories set hidden = false where id = story;
    delete from public.reports where story_id = story;
  elsif action = 'dismiss' then
    delete from public.reports where story_id = story;
  else
    raise exception 'Unknown action: %', action;
  end if;
end;
$$;

revoke execute on function public.admin_moderate(uuid, text) from public, anon;
grant execute on function public.admin_moderate(uuid, text) to authenticated;

-- Delete a story for good (its likes and reports go with it). Returns the
-- cover image URL so the website can delete that file too.
create or replace function public.admin_delete_story(story uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  cover text;
begin
  if not public.is_admin() then
    raise exception 'Not allowed';
  end if;
  delete from public.stories where id = story returning cover_url into cover;
  return cover;
end;
$$;

revoke execute on function public.admin_delete_story(uuid) from public, anon;
grant execute on function public.admin_delete_story(uuid) to authenticated;

-- 8. Admins may delete any cover image -------------------------------------
-- (Normal users can still only touch files in their own folder.)
drop policy if exists "Admins see all cover files" on storage.objects;
create policy "Admins see all cover files"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'covers' and (select public.is_admin()));

drop policy if exists "Admins delete any cover" on storage.objects;
create policy "Admins delete any cover"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'covers' and (select public.is_admin()));

-- =====================================================================
-- MAKE YOURSELF AN ADMIN (run once, separately, with YOUR user id)
-- Find your id: Supabase -> Authentication -> Users -> your row -> "UID".
--
--   insert into public.admins (user_id) values ('PASTE-YOUR-UID-HERE');
--
-- To remove an admin:
--   delete from public.admins where user_id = '...';
-- =====================================================================
