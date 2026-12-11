-- =====================================================================
-- Comments + rate limits
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- (Run it BEFORE deploying the matching website code, because the site
-- now reads stories.comments_count and the comments table.)
-- =====================================================================

-- =====================================================================
-- PART 1: COMMENTS
-- =====================================================================

-- 1. The table ---------------------------------------------------------
-- Plain text only (the site shows it as text, never as HTML).
-- Comments can't be edited, only deleted.
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- Comments of one story in order, and "how many did this user post lately"
-- (used by the rate limit below).
create index if not exists comments_story_created_idx
  on public.comments (story_id, created_at);
create index if not exists comments_author_created_idx
  on public.comments (author_id, created_at desc);

-- The database sets the time itself, so nobody can fake it (that would
-- also let people dodge the rate limit).
create or replace function public.comments_set_created_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_at := now();
  return new;
end;
$$;

drop trigger if exists comments_set_created_at on public.comments;
create trigger comments_set_created_at
  before insert on public.comments
  for each row execute function public.comments_set_created_at();

-- 2. Row Level Security -------------------------------------------------
alter table public.comments enable row level security;

-- Anyone can read the comments of any story they are allowed to see.
-- (The subquery runs with the stories RLS rules, so comments on drafts and
-- hidden stories stay invisible to everyone else.)
drop policy if exists "Read comments of visible stories" on public.comments;
create policy "Read comments of visible stories"
  on public.comments for select
  to anon, authenticated
  using (exists (select 1 from public.stories s where s.id = story_id));

-- Signed-in users comment as themselves, only on published, visible stories.
drop policy if exists "Users comment as themselves" on public.comments;
create policy "Users comment as themselves"
  on public.comments for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.stories s
      where s.id = story_id and s.status = 'published' and not s.hidden
    )
  );

-- Who may delete a comment: the person who wrote it, the author of the
-- story it's on (to keep their page clean), or an admin.
drop policy if exists "Delete own comments or comments on own story" on public.comments;
create policy "Delete own comments or comments on own story"
  on public.comments for delete
  to authenticated
  using (
    author_id = (select auth.uid())
    or exists (
      select 1 from public.stories s
      where s.id = story_id and s.author_id = (select auth.uid())
    )
    or (select public.is_admin())
  );

-- No editing; users may only fill in these columns when posting.
revoke insert, update on public.comments from anon, authenticated;
grant insert (story_id, author_id, body) on public.comments to authenticated;

-- 3. Comment counter on stories ------------------------------------------
-- Like likes_count: kept up to date by a trigger, so feeds can show it
-- without counting every time. Users can't write it (the stories column
-- grants don't include it).
alter table public.stories
  add column if not exists comments_count int not null default 0;

create or replace function public.comments_update_count()
returns trigger
language plpgsql
security definer  -- needs to update stories.comments_count
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.stories set comments_count = comments_count + 1 where id = new.story_id;
  elsif tg_op = 'DELETE' then
    update public.stories set comments_count = greatest(comments_count - 1, 0) where id = old.story_id;
  end if;
  return null;
end;
$$;

drop trigger if exists comments_update_count on public.comments;
create trigger comments_update_count
  after insert or delete on public.comments
  for each row execute function public.comments_update_count();

-- New stories always start at 0 comments (replaces the earlier version
-- of this function; only the comments_count line is new).
create or replace function public.stories_set_auto_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.updated_at := now();
    new.likes_count := 0;
    new.comments_count := 0;
    new.created_at := now();
    new.published_at := case when new.status = 'published' then now() end;
  else
    new.created_at := old.created_at;
    new.published_at := old.published_at;
    if new.status = 'published' and old.published_at is null then
      new.published_at := now();
    end if;

    if (new.title, new.body, new.tags, new.cover_url, new.status)
       is distinct from (old.title, old.body, old.tags, old.cover_url, old.status) then
      new.updated_at := now();
    else
      new.updated_at := old.updated_at;
    end if;
  end if;

  return new;
end;
$$;

-- =====================================================================
-- PART 2: RATE LIMITS
-- Each check runs BEFORE a new row is saved. Too many recent rows from the
-- same person -> the insert is refused with error code P0429, which the
-- website turns into a friendly "slow down" message.
-- (security definer: the check must also count rows the user can't read,
-- like their reports.)
-- =====================================================================

-- 4. Helper: raise the standard "slow down" error -------------------------
create or replace function public.rate_limit_error(what text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'rate_limit: too many % in a short time', what
    using errcode = 'P0429';
end;
$$;

-- 5. Stories: 5 per hour, 20 per day (drafts count too) -------------------
create or replace function public.stories_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.stories
      where author_id = new.author_id and created_at > now() - interval '1 hour') >= 5
  or (select count(*) from public.stories
      where author_id = new.author_id and created_at > now() - interval '1 day') >= 20
  then
    perform public.rate_limit_error('stories');
  end if;
  return new;
end;
$$;

drop trigger if exists stories_rate_limit on public.stories;
create trigger stories_rate_limit
  before insert on public.stories
  for each row execute function public.stories_rate_limit();

-- 6. Comments: 10 per 10 minutes, 100 per day ------------------------------
create or replace function public.comments_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.comments
      where author_id = new.author_id and created_at > now() - interval '10 minutes') >= 10
  or (select count(*) from public.comments
      where author_id = new.author_id and created_at > now() - interval '1 day') >= 100
  then
    perform public.rate_limit_error('comments');
  end if;
  return new;
end;
$$;

drop trigger if exists comments_rate_limit on public.comments;
create trigger comments_rate_limit
  before insert on public.comments
  for each row execute function public.comments_rate_limit();

-- 7. Reports: 10 per hour --------------------------------------------------
create index if not exists reports_reporter_created_idx
  on public.reports (reporter_id, created_at desc);

create or replace function public.reports_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.created_at := now(); -- can't be faked
  if (select count(*) from public.reports
      where reporter_id = new.reporter_id and created_at > now() - interval '1 hour') >= 10
  then
    perform public.rate_limit_error('reports');
  end if;
  return new;
end;
$$;

drop trigger if exists reports_rate_limit on public.reports;
create trigger reports_rate_limit
  before insert on public.reports
  for each row execute function public.reports_rate_limit();

-- 8. Likes: 120 per hour ---------------------------------------------------
-- (Likes are deleted on unlike, so this counts likes that still exist. It
-- still stops scripts from liking hundreds of stories at once.)
create index if not exists likes_user_created_idx
  on public.likes (user_id, created_at desc);

create or replace function public.likes_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.created_at := now(); -- can't be faked
  if (select count(*) from public.likes
      where user_id = new.user_id and created_at > now() - interval '1 hour') >= 120
  then
    perform public.rate_limit_error('likes');
  end if;
  return new;
end;
$$;

drop trigger if exists likes_rate_limit on public.likes;
create trigger likes_rate_limit
  before insert on public.likes
  for each row execute function public.likes_rate_limit();
