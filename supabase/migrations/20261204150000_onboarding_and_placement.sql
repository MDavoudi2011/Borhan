-- Phase 10: Guided Onboarding, 5-Level Placement & Protected Profile Fields

-- 1. Add onboarding & placement columns to public.profiles
alter table public.profiles
  add column if not exists onboarding_completed boolean not null default false,
  add column if not exists skill_level smallint not null default 1,
  add column if not exists placement_lesson_slug text;

alter table public.profiles
  drop constraint if exists profiles_skill_level_check;

alter table public.profiles
  add constraint profiles_skill_level_check
  check (skill_level between 1 and 5);

-- 2. Backfill existing accounts so they are never disrupted by onboarding
update public.profiles
set onboarding_completed = true
where onboarding_completed = false;

-- 3. Extend profile anti-cheat trigger to also protect onboarding & placement fields
create or replace function public.guard_profile_progress_fields()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.xp := 0;
      new.streak := 0;
      new.last_active_date := null;
      new.onboarding_completed := false;
      new.skill_level := 1;
      new.placement_lesson_slug := null;
    elsif tg_op = 'UPDATE' then
      if new.xp is distinct from old.xp
         or new.streak is distinct from old.streak
         or new.last_active_date is distinct from old.last_active_date
         or new.onboarding_completed is distinct from old.onboarding_completed
         or new.skill_level is distinct from old.skill_level
         or new.placement_lesson_slug is distinct from old.placement_lesson_slug then
        raise exception 'protected_profile_fields';
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- 4. Atomic SECURITY DEFINER RPC to complete onboarding (no XP, no fake lesson_completions)
create or replace function public.complete_onboarding(
  p_display_name text,
  p_avatar_url text default null,
  p_skill_level smallint default 1,
  p_placement_lesson_slug text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_name text;
  v_avatar text;
  v_slug text;
  v_slug_exists boolean;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  v_name := left(trim(coalesce(p_display_name, '')), 60);
  if char_length(v_name) < 2 then
    raise exception 'invalid_display_name';
  end if;

  if p_skill_level is null or p_skill_level < 1 or p_skill_level > 5 then
    raise exception 'invalid_skill_level';
  end if;

  v_slug := nullif(trim(coalesce(p_placement_lesson_slug, '')), '');
  if v_slug is not null then
    select exists (
      select 1
      from public.lessons l
      join public.units u on u.id = l.unit_id
      where l.slug = v_slug
        and l.is_published = true
        and l.coming_soon = false
        and u.is_published = true
        and u.coming_soon = false
    ) into v_slug_exists;

    if not v_slug_exists then
      raise exception 'invalid_placement_lesson';
    end if;
  end if;

  v_avatar := nullif(trim(coalesce(p_avatar_url, '')), '');

  insert into public.profiles (
    id,
    display_name,
    avatar_url,
    skill_level,
    placement_lesson_slug,
    onboarding_completed,
    updated_at
  )
  values (
    v_user_id,
    v_name,
    v_avatar,
    p_skill_level,
    v_slug,
    true,
    now()
  )
  on conflict (id) do update
    set display_name = excluded.display_name,
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
        skill_level = excluded.skill_level,
        placement_lesson_slug = excluded.placement_lesson_slug,
        onboarding_completed = true,
        updated_at = now();
end;
$$;

revoke all on function public.complete_onboarding(text, text, smallint, text) from public;
grant execute on function public.complete_onboarding(text, text, smallint, text) to authenticated;

