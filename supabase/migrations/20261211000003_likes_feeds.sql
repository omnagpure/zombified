-- =====================================================================
-- Phase 4: likes + feeds
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- =====================================================================

-- 1. The likes table --------------------------------------------------
-- The primary key (user_id, story_id) means one like per user per story.
create table if not exists public.likes (
  user_id uuid references public.profiles(id) on delete cascade,
  story_id uuid references public.stories(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, story_id)
);

-- Speeds up "delete all likes of this story" when a story is deleted.
create index if not exists likes_story_id_idx on public.likes (story_id);

-- 2. Row Level Security ----------------------------------------------
alter table public.likes enable row level security;

drop policy if exists "Likes are public" on public.likes;
create policy "Likes are public"
  on public.likes for select
  to anon, authenticated
  using (true);

-- You can only like as yourself, and only published stories.
drop policy if exists "Users like as themselves" on public.likes;
create policy "Users like as themselves"
  on public.likes for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.stories s
      where s.id = story_id and s.status = 'published'
    )
  );

drop policy if exists "Users remove own likes" on public.likes;
create policy "Users remove own likes"
  on public.likes for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- Likes are never edited, only added or removed.
revoke update on public.likes from anon, authenticated;

-- 3. Keep stories.likes_count in sync ---------------------------------
-- "security definer" lets this update likes_count even though users
-- themselves are not allowed to touch that column.
create or replace function public.likes_update_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.stories
      set likes_count = likes_count + 1
      where id = new.story_id;
  elsif tg_op = 'DELETE' then
    update public.stories
      set likes_count = greatest(likes_count - 1, 0)
      where id = old.story_id;
  end if;
  return null; -- return value is ignored for AFTER triggers
end;
$$;

drop trigger if exists likes_update_count on public.likes;
create trigger likes_update_count
  after insert or delete on public.likes
  for each row execute function public.likes_update_count();

-- 4. Don't change "updated_at" when only the like count changes ----------
-- (Replaces the Phase 3 version of this function. Same as before, except
-- updated_at only moves when the author actually edits the story.)
create or replace function public.stories_set_auto_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.updated_at := now();
    new.likes_count := 0;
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

-- 5. Popular feed ------------------------------------------------------
-- score = likes_count / (hours_since_published + 2) ^ 1.5
-- New stories get a head start; old ones slowly sink unless people keep
-- liking them. Returns stories in the normal "stories" shape, so the app
-- can also load each story's author with it.
-- Runs with the visitor's permissions, so RLS still applies.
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
  where s.status = 'published'
  order by
    s.likes_count::float8
      / power(extract(epoch from (now() - s.published_at)) / 3600.0 + 2, 1.5) desc,
    s.published_at desc,
    s.id
  limit least(greatest(page_size, 1), 50)  -- never more than 50 at once
  offset greatest(page_offset, 0);
$$;

grant execute on function public.popular_stories(int, int) to anon, authenticated;
