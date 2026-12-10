-- =====================================================================
-- Phase 2: profiles
-- One profile row per signed-in user, created automatically on first
-- Google sign-in. Run this once in Supabase: SQL Editor -> New query.
-- =====================================================================

-- 1. The table ---------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null,
  avatar_url text,
  created_at timestamptz default now()
);

-- 2. Row Level Security (RLS) -----------------------------------------
-- With RLS on, NOTHING is allowed unless a policy below allows it.
alter table public.profiles enable row level security;

-- Anyone (even signed-out visitors) can read profiles: author pages are public.
drop policy if exists "Profiles are public" on public.profiles;
create policy "Profiles are public"
  on public.profiles for select
  to anon, authenticated
  using (true);

-- Signed-in users can update only their own row.
-- (select auth.uid()) is the id of the user making the request.
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- There is deliberately NO insert or delete policy: rows are created by the
-- trigger below and deleted automatically when the auth user is deleted.

-- Extra safety: users may change only their name and avatar, not their id
-- or created_at.
revoke update on public.profiles from anon, authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

-- 3. Auto-create a profile when a new user signs up --------------------
-- Google puts the person's name and photo in raw_user_meta_data.
-- "security definer" lets this function insert even though users have no
-- insert policy. "search_path = ''" is a standard safety setting for such
-- functions (so every table name must be written in full, e.g. public.profiles).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    -- First non-empty value wins: full name, name, start of email, "Survivor".
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(split_part(new.email, '@', 1), ''),
      'Survivor'
    ),
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Backfill ---------------------------------------------------------
-- If anyone signed in BEFORE this migration ran, give them a profile too.
insert into public.profiles (id, display_name, avatar_url)
select
  u.id,
  coalesce(
    nullif(u.raw_user_meta_data ->> 'full_name', ''),
    nullif(u.raw_user_meta_data ->> 'name', ''),
    nullif(split_part(u.email, '@', 1), ''),
    'Survivor'
  ),
  coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture')
from auth.users u
on conflict (id) do nothing;
