-- Harden unlock_via_unit_exam: require the gating unit exam to be completed
-- and only accept the first lesson of the unit immediately after that exam.

begin;

create or replace function public.unlock_via_unit_exam(p_target_lesson_slug text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_target_unit_id uuid;
  v_target_unit_order integer;
  v_target_lesson_order integer;
  v_target_lesson_kind text;
  v_first_lesson_slug text;
  v_prev_unit_id uuid;
  v_gating_exam_slug text;
  v_gating_exam_completed boolean;
  v_curr_slug text;
  v_curr_unit_order integer;
  v_curr_lesson_order integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  if nullif(trim(coalesce(p_target_lesson_slug, '')), '') is null then
    raise exception 'invalid_target_lesson';
  end if;

  select u.id, u.order_index, l.order_index, l.lesson_kind
  into v_target_unit_id, v_target_unit_order, v_target_lesson_order, v_target_lesson_kind
  from public.lessons l
  join public.units u on u.id = l.unit_id
  where l.slug = p_target_lesson_slug
    and l.is_published = true
    and l.coming_soon = false
    and u.is_published = true
    and u.coming_soon = false;

  if v_target_unit_order is null or v_target_lesson_kind is distinct from 'lesson' then
    raise exception 'invalid_target_lesson';
  end if;

  select l.slug
  into v_first_lesson_slug
  from public.lessons l
  where l.unit_id = v_target_unit_id
    and l.is_published = true
    and l.coming_soon = false
    and l.lesson_kind = 'lesson'
  order by l.order_index asc, l.slug asc
  limit 1;

  if v_first_lesson_slug is distinct from p_target_lesson_slug then
    raise exception 'invalid_target_lesson';
  end if;

  select u.id
  into v_prev_unit_id
  from public.units u
  where u.is_published = true
    and u.coming_soon = false
    and u.order_index < v_target_unit_order
  order by u.order_index desc
  limit 1;

  if v_prev_unit_id is null then
    raise exception 'invalid_target_lesson';
  end if;

  select l.slug
  into v_gating_exam_slug
  from public.lessons l
  where l.unit_id = v_prev_unit_id
    and l.lesson_kind = 'exam'
    and l.is_published = true
    and l.coming_soon = false
  order by l.order_index desc, l.slug asc
  limit 1;

  if v_gating_exam_slug is null then
    raise exception 'invalid_target_lesson';
  end if;

  select exists (
    select 1
    from public.lesson_completions lc
    where lc.user_id = v_user_id
      and lc.lesson_slug = v_gating_exam_slug
  )
  into v_gating_exam_completed;

  if not v_gating_exam_completed then
    raise exception 'exam_not_passed';
  end if;

  select p.placement_lesson_slug
  into v_curr_slug
  from public.profiles p
  where p.id = v_user_id;

  if v_curr_slug is not null then
    select u.order_index, l.order_index
    into v_curr_unit_order, v_curr_lesson_order
    from public.lessons l
    join public.units u on u.id = l.unit_id
    where l.slug = v_curr_slug
      and l.is_published = true
      and l.coming_soon = false
      and u.is_published = true
      and u.coming_soon = false;
  end if;

  -- Never downgrade a learner who has already unlocked further ahead
  if v_curr_unit_order is not null and (
    v_curr_unit_order > v_target_unit_order
    or (v_curr_unit_order = v_target_unit_order and v_curr_lesson_order >= v_target_lesson_order)
  ) then
    return v_curr_slug;
  end if;

  insert into public.profiles (
    id,
    placement_lesson_slug,
    updated_at
  )
  values (
    v_user_id,
    p_target_lesson_slug,
    now()
  )
  on conflict (id) do update
    set placement_lesson_slug = excluded.placement_lesson_slug,
        updated_at = now();

  return p_target_lesson_slug;
end;
$$;

revoke all on function public.unlock_via_unit_exam(text) from public;
grant execute on function public.unlock_via_unit_exam(text) to authenticated;

commit;
