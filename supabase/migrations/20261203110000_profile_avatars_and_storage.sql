-- Phase 6.5: Profile Avatars, Storage Bucket + RLS, and Leaderboard Avatar Support

-- 1. Add avatar_url to public.profiles
alter table public.profiles
  add column if not exists avatar_url text;

-- 2. Update auto-profile trigger to pull Google avatar_url/picture on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  derived_name text;
  derived_avatar text;
begin
  derived_name := nullif(
    trim(
      coalesce(
        new.raw_user_meta_data ->> 'full_name',
        new.raw_user_meta_data ->> 'display_name',
        new.raw_user_meta_data ->> 'name',
        split_part(coalesce(new.email, ''), '@', 1)
      )
    ),
    ''
  );

  derived_avatar := nullif(
    trim(
      coalesce(
        new.raw_user_meta_data ->> 'avatar_url',
        new.raw_user_meta_data ->> 'picture'
      )
    ),
    ''
  );

  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, derived_name, derived_avatar)
  on conflict (id) do nothing;

  return new;
end;
$$;

-- 3. Public avatars storage bucket (2MB max, image MIME types only) + strict folder RLS
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Avatars are publicly readable" on storage.objects;
create policy "Avatars are publicly readable"
  on storage.objects
  for select
  to public
  using (bucket_id = 'avatars');

drop policy if exists "Users can upload own avatar" on storage.objects;
create policy "Users can upload own avatar"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can update own avatar" on storage.objects;
create policy "Users can update own avatar"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can delete own avatar" on storage.objects;
create policy "Users can delete own avatar"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- 4. Recreate leaderboard RPCs returning avatar_url (DROP first because return signature changes)
drop function if exists public.get_leaderboard(integer);
create function public.get_leaderboard(limit_count integer default 50)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  xp integer,
  streak integer,
  rank bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id as user_id,
    p.display_name,
    p.avatar_url,
    p.xp,
    p.streak,
    row_number() over (
      order by p.xp desc, p.streak desc, p.created_at asc
    ) as rank
  from public.profiles p
  order by p.xp desc, p.streak desc, p.created_at asc
  limit greatest(1, least(coalesce(limit_count, 50), 100));
$$;

drop function if exists public.get_my_rank();
create function public.get_my_rank()
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  xp integer,
  streak integer,
  rank bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with ranked as (
    select
      p.id as user_id,
      p.display_name,
      p.avatar_url,
      p.xp,
      p.streak,
      row_number() over (
        order by p.xp desc, p.streak desc, p.created_at asc
      ) as rank
    from public.profiles p
  )
  select r.user_id, r.display_name, r.avatar_url, r.xp, r.streak, r.rank
  from ranked r
  where r.user_id = auth.uid();
$$;

revoke all on function public.get_leaderboard(integer) from public;
grant execute on function public.get_leaderboard(integer) to anon, authenticated;

revoke all on function public.get_my_rank() from public;
grant execute on function public.get_my_rank() to authenticated;

