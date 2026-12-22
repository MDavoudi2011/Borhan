-- Restrict complete_onboarding placement to the defined placement outcomes
-- (ONBOARDING_LEVELS in src/data/onboarding.ts) so callers cannot self-place at
-- arbitrary lessons or exams.

begin;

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
  v_allowed_pair boolean := false;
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

  -- Allowlist of (skill_level, placement_lesson_slug) outcomes from the
  -- onboarding placement rules.
  if p_skill_level = 1 and v_slug is null then
    v_allowed_pair := true;
  elsif p_skill_level = 2 and v_slug = 'implication-intro' then
    v_allowed_pair := true;
  elsif p_skill_level = 1 and v_slug = 'rewriting-rw' then
    v_allowed_pair := true;
  elsif p_skill_level = 3 and v_slug = 'nat-structure-succ' then
    v_allowed_pair := true;
  elsif p_skill_level = 2 and v_slug = 'implication-intro' then
    v_allowed_pair := true;
  elsif p_skill_level = 4 and v_slug = 'negation-and-contradiction' then
    v_allowed_pair := true;
  elsif p_skill_level = 3 and v_slug = 'nat-induction-intro' then
    v_allowed_pair := true;
  elsif p_skill_level = 5 and v_slug = 'intermediate-have' then
    v_allowed_pair := true;
  elsif p_skill_level = 4 and v_slug = 'biconditional-iff' then
    v_allowed_pair := true;
  end if;

  if not v_allowed_pair then
    raise exception 'invalid_placement';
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

commit;
