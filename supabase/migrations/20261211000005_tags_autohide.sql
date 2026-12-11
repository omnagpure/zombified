-- =====================================================================
-- Improvements: tag pages + auto-hide stories after several reports
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- (Run it BEFORE deploying the matching website code, because the site
-- now reads the new `hidden` column.)
-- =====================================================================

-- 1. Fast "all stories with this tag" lookups ---------------------------
-- A GIN index lets Postgres find rows whose tags array contains a value
-- without scanning the whole table.
create index if not exists stories_tags_idx
  on public.stories using gin (tags);

-- 2. Hidden flag --------------------------------------------------------
-- true = taken down (by reports, or by you in the dashboard). Hidden
-- stories are invisible to everyone except their author.
-- Users can't change this column: the column grants in the stories
-- migration only let them write title, body, tags, cover_url and status.
alter table public.stories
  add column if not exists hidden boolean not null default false;

-- Readers can't see hidden stories any more; authors still see their own.
drop policy if exists "Read published or own stories" on public.stories;
create policy "Read published or own stories"
  on public.stories for select
  to anon, authenticated
  using (
    (status = 'published' and not hidden)
    or author_id = (select auth.uid())
  );

-- 3. Auto-hide after 3 reports from different people --------------------
-- Change this number to make it stricter or more relaxed.
create or replace function public.reports_auto_hide()
returns trigger
language plpgsql
security definer  -- needs to update stories.hidden, which users can't touch
set search_path = ''
as $$
begin
  if (
    select count(distinct r.reporter_id)
    from public.reports r
    where r.story_id = new.story_id
  ) >= 3 then
    update public.stories
      set hidden = true
      where id = new.story_id and not hidden;
  end if;
  return null; -- return value is ignored for AFTER triggers
end;
$$;

drop trigger if exists reports_auto_hide on public.reports;
create trigger reports_auto_hide
  after insert on public.reports
  for each row execute function public.reports_auto_hide();

-- 4. Feeds and stats skip hidden stories --------------------------------
-- (RLS already hides them from readers, but an author looking at the
-- Popular feed would otherwise still see their own hidden story there.)
create or replace function public.popular_stories(
  page_size int default 10,
  page_offset int default 0
)
returns setof public.stories
language sql
stable
set search_path = ''
as $$
  select s.*
  from public.stories s
  where s.status = 'published' and not s.hidden
  order by
    s.likes_count::float8
      / power(extract(epoch from (now() - s.published_at)) / 3600.0 + 2, 1.5) desc,
    s.published_at desc,
    s.id
  limit least(greatest(page_size, 1), 50)  -- never more than 50 at once
  offset greatest(page_offset, 0);
$$;

create or replace function public.author_stats(author uuid)
returns table (story_count bigint, total_likes bigint)
language sql
stable
set search_path = ''
as $$
  select count(*), coalesce(sum(s.likes_count), 0)
  from public.stories s
  where s.author_id = author
    and s.status = 'published'
    and not s.hidden;
$$;

-- ---------------------------------------------------------------------
-- How to review a hidden story (Supabase dashboard -> Table Editor):
--   * reports table: read why people reported it.
--   * stories table: find the story, then either set `hidden` back to
--     false (it was fine) or delete the row (it broke the rules).
-- Or in the SQL Editor:
--   select id, title, author_id from stories where hidden;
--   update stories set hidden = false where id = '<story id>';
-- Note: once a story has 3 reports, any new report hides it again, so
-- if you restore a story you may also want to clear its old reports:
--   delete from reports where story_id = '<story id>';
-- ---------------------------------------------------------------------
