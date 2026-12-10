-- =====================================================================
-- Phase 5: author stats + reports
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- =====================================================================

-- 1. Author stats ------------------------------------------------------
-- Number of published stories and total likes for one author, used on
-- their public author page. Runs with the visitor's permissions (RLS
-- applies), and only counts published stories.
create or replace function public.author_stats(author uuid)
returns table (story_count bigint, total_likes bigint)
language sql
stable
set search_path = ''
as $$
  select count(*), coalesce(sum(s.likes_count), 0)
  from public.stories s
  where s.author_id = author
    and s.status = 'published';
$$;

grant execute on function public.author_stats(uuid) to anon, authenticated;

-- 2. Reports -----------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  story_id uuid references public.stories(id) on delete cascade,
  reporter_id uuid references public.profiles(id) on delete set null,
  reason text check (char_length(reason) <= 600),
  created_at timestamptz default now()
);

-- One report per person per story (stops people flooding the table).
-- (If a reporter deletes their account, reporter_id becomes null, and
-- nulls never clash, so old reports are kept.)
create unique index if not exists reports_story_reporter_idx
  on public.reports (story_id, reporter_id);

alter table public.reports enable row level security;

-- Signed-in users can send a report, as themselves, about a published story.
drop policy if exists "Users can report stories" on public.reports;
create policy "Users can report stories"
  on public.reports for insert
  to authenticated
  with check (
    reporter_id = (select auth.uid())
    and exists (
      select 1 from public.stories s
      where s.id = story_id and s.status = 'published'
    )
  );

-- There is deliberately NO select, update or delete policy: nobody can read
-- or change reports through the website or the public API. You read them
-- in the Supabase dashboard (Table Editor -> reports), which bypasses RLS.

-- Extra safety: users may only fill in these columns.
revoke insert, update, delete on public.reports from anon, authenticated;
grant insert (story_id, reporter_id, reason) on public.reports to authenticated;
