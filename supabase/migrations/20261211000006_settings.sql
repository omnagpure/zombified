-- =====================================================================
-- Settings: pen name + bio, and "delete my account"
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- (Run it BEFORE deploying the matching website code, because the site
-- now reads the new `bio` column.)
-- =====================================================================

-- 1. Bio ----------------------------------------------------------------
-- A short line about the author, shown on their public author page.
alter table public.profiles
  add column if not exists bio text;

alter table public.profiles drop constraint if exists profiles_bio_length;
alter table public.profiles
  add constraint profiles_bio_length check (char_length(bio) <= 280);

-- 2. Pen name length ------------------------------------------------------
-- Names must be 2-40 characters (spaces at the ends don't count).
-- "not valid" = only checked for new and changed rows, so an existing long
-- Google name doesn't stop this migration; it must be fixed on next edit.
alter table public.profiles drop constraint if exists profiles_display_name_length;
alter table public.profiles
  add constraint profiles_display_name_length
  check (char_length(btrim(display_name)) between 2 and 40) not valid;

-- Users may now edit their name and bio (and avatar, as before).
grant update (display_name, avatar_url, bio) on public.profiles to authenticated;

-- 3. New sign-ups fit the length rule ------------------------------------
-- Same as the Phase 2 version, but trims the Google name to 40 characters
-- and falls back to "Survivor" if it is shorter than 2, so the new rule
-- can never block someone from signing up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  name text;
begin
  name := left(btrim(coalesce(
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'name', ''),
    nullif(split_part(new.email, '@', 1), ''),
    'Survivor'
  )), 40);
  if char_length(btrim(name)) < 2 then
    name := 'Survivor';
  end if;

  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    name,
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 4. Delete my account ----------------------------------------------------
-- Deletes the signed-in user's login. Everything else follows through the
-- "on delete cascade" links: profile -> stories -> likes. (Their reports
-- are kept without a name: reporter_id becomes null.)
-- Cover images are files, not rows, so the website deletes those first.
-- "security definer" is needed because normal users can't touch auth.users;
-- auth.uid() makes sure people can only ever delete THEMSELVES.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = uid;
end;
$$;

-- Only signed-in users may call it (new functions are callable by everyone
-- by default, so take that away first).
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
