-- =====================================================================
-- Follow authors + notifications
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- (Run it BEFORE deploying the matching website code.)
-- =====================================================================

-- =====================================================================
-- PART 1: FOLLOWS
-- =====================================================================

-- 1. The table ---------------------------------------------------------
-- One row = "follower follows followee". Nobody can follow themselves.
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followee_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

-- "Who follows this author?" (the primary key already covers "who do I follow?")
create index if not exists follows_followee_idx on public.follows (followee_id);

-- 2. Row Level Security -------------------------------------------------
alter table public.follows enable row level security;

-- Follower counts are public, like like counts.
drop policy if exists "Follows are public" on public.follows;
create policy "Follows are public"
  on public.follows for select
  to anon, authenticated
  using (true);

drop policy if exists "Users follow as themselves" on public.follows;
create policy "Users follow as themselves"
  on public.follows for insert
  to authenticated
  with check (follower_id = (select auth.uid()));

drop policy if exists "Users unfollow as themselves" on public.follows;
create policy "Users unfollow as themselves"
  on public.follows for delete
  to authenticated
  using (follower_id = (select auth.uid()));

revoke insert, update on public.follows from anon, authenticated;
grant insert (follower_id, followee_id) on public.follows to authenticated;

-- 3. Rate limit: 100 follows per hour (+ the database sets the time) -----
create or replace function public.follows_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.created_at := now();
  if (select count(*) from public.follows
      where follower_id = new.follower_id and created_at > now() - interval '1 hour') >= 100
  then
    perform public.rate_limit_error('follows');
  end if;
  return new;
end;
$$;

drop trigger if exists follows_rate_limit on public.follows;
create trigger follows_rate_limit
  before insert on public.follows
  for each row execute function public.follows_rate_limit();

-- 4. The "Following" feed --------------------------------------------------
-- Published stories by the authors YOU follow, newest first.
-- Runs with your permissions (RLS applies).
create or replace function public.following_stories(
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
    and not s.hidden
    and s.author_id in (
      select f.followee_id from public.follows f
      where f.follower_id = (select auth.uid())
    )
  order by s.published_at desc, s.id
  limit least(greatest(page_size, 1), 50)
  offset greatest(page_offset, 0);
$$;

grant execute on function public.following_stories(int, int) to authenticated;

-- =====================================================================
-- PART 2: NOTIFICATIONS
-- Created only by the database triggers below, never by the website, so
-- nobody can send fake notifications.
-- =====================================================================

-- 5. The table ---------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,   -- who receives it
  actor_id uuid not null references public.profiles(id) on delete cascade,  -- who did something
  type text not null check (type in ('like', 'comment', 'follow', 'new_story')),
  story_id uuid references public.stories(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  read_at timestamptz,  -- null = unread
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);
-- Fast unread count for the bell.
create index if not exists notifications_user_unread_idx
  on public.notifications (user_id) where read_at is null;

-- 6. Row Level Security -------------------------------------------------
-- You can see, mark as read and delete only YOUR notifications.
alter table public.notifications enable row level security;

drop policy if exists "Read own notifications" on public.notifications;
create policy "Read own notifications"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Update own notifications" on public.notifications;
create policy "Update own notifications"
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Delete own notifications" on public.notifications;
create policy "Delete own notifications"
  on public.notifications for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- No inserting from the website; the only thing you may change is read_at.
revoke insert, update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

-- 7. Likes -> "X liked your story" -----------------------------------------
-- On unlike, the notification is removed again, so like/unlike/like
-- doesn't flood the author.
create or replace function public.notify_like()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  author uuid;
begin
  if tg_op = 'INSERT' then
    select s.author_id into author from public.stories s where s.id = new.story_id;
    if author is not null and author <> new.user_id then
      insert into public.notifications (user_id, actor_id, type, story_id)
      values (author, new.user_id, 'like', new.story_id);
    end if;
  elsif tg_op = 'DELETE' then
    delete from public.notifications
    where type = 'like' and actor_id = old.user_id and story_id = old.story_id;
  end if;
  return null;
end;
$$;

drop trigger if exists notify_like on public.likes;
create trigger notify_like
  after insert or delete on public.likes
  for each row execute function public.notify_like();

-- 8. Comments -> "X commented on your story" --------------------------------
-- (Deleting the comment deletes the notification too: comment_id cascades.)
create or replace function public.notify_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  author uuid;
begin
  select s.author_id into author from public.stories s where s.id = new.story_id;
  if author is not null and author <> new.author_id then
    insert into public.notifications (user_id, actor_id, type, story_id, comment_id)
    values (author, new.author_id, 'comment', new.story_id, new.id);
  end if;
  return null;
end;
$$;

drop trigger if exists notify_comment on public.comments;
create trigger notify_comment
  after insert on public.comments
  for each row execute function public.notify_comment();

-- 9. Follows -> "X started following you" -----------------------------------
create or replace function public.notify_follow()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, actor_id, type)
    values (new.followee_id, new.follower_id, 'follow');
  elsif tg_op = 'DELETE' then
    delete from public.notifications
    where type = 'follow' and actor_id = old.follower_id and user_id = old.followee_id;
  end if;
  return null;
end;
$$;

drop trigger if exists notify_follow on public.follows;
create trigger notify_follow
  after insert or delete on public.follows
  for each row execute function public.notify_follow();

-- 10. First publish -> "X published a new story" (to all followers) --------
-- Only the FIRST time a story is published (published_at goes from empty to
-- set), so editing or re-publishing never notifies again.
create or replace function public.notify_new_story()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.published_at is not null
     and (tg_op = 'INSERT' or old.published_at is null) then
    insert into public.notifications (user_id, actor_id, type, story_id)
    select f.follower_id, new.author_id, 'new_story', new.id
    from public.follows f
    where f.followee_id = new.author_id;
  end if;
  return null;
end;
$$;

drop trigger if exists notify_new_story on public.stories;
create trigger notify_new_story
  after insert or update of status on public.stories
  for each row execute function public.notify_new_story();
