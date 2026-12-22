-- Harden lesson completion RPCs against client-supplied slug harvesting.
-- Guest sync accepts at most 10 slugs per call and only awards XP for slugs
-- that are unlocked by server-side progression, placement, or exam shortcuts.

begin;

create or replace function public.can_complete_lesson(p_user_id uuid, p_lesson_slug text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with target as (
    select
      l.order_index as lesson_order,
      l.lesson_kind,
      u.order_index as unit_order
    from public.lessons l
    join public.units u on u.id = l.unit_id
    where l.slug = p_lesson_slug
      and l.is_published = true
      and l.coming_soon = false
      and u.is_published = true
      and u.coming_soon = false
  )
  select exists (
    select 1
    from target t
    where t.lesson_kind = 'exam'
       or not exists (
         select 1
         from public.lessons l2
         join public.units u2 on u2.id = l2.unit_id
         where l2.is_published = true
           and l2.coming_soon = false
           and u2.is_published = true
           and u2.coming_soon = false
           and (u2.order_index, l2.order_index, l2.slug)
               < (t.unit_order, t.lesson_order, p_lesson_slug)
       )
       or exists (
         select 1
         from public.lesson_completions lc
         where lc.user_id = p_user_id
           and lc.lesson_slug = (
             select l3.slug
             from public.lessons l3
             join public.units u3 on u3.id = l3.unit_id
             where l3.is_published = true
               and l3.coming_soon = false
               and u3.is_published = true
               and u3.coming_soon = false
               and (u3.order_index, l3.order_index, l3.slug)
                   < (t.unit_order, t.lesson_order, p_lesson_slug)
             order by u3.order_index desc, l3.order_index desc, l3.slug desc
             limit 1
           )
       )
       or exists (
         select 1
         from public.profiles p
         join public.lessons pl on pl.slug = p.placement_lesson_slug
         join public.units pu on pu.id = pl.unit_id
         where p.id = p_user_id
           and pl.is_published = true
           and pl.coming_soon = false
           and pu.is_published = true
           and pu.coming_soon = false
           and (pu.order_index, pl.order_index, pl.slug)
               >= (t.unit_order, t.lesson_order, p_lesson_slug)
       )
  );
$$;

revoke all on function public.can_complete_lesson(uuid, text) from public;
revoke all on function public.can_complete_lesson(uuid, text) from anon, authenticated;

create or replace function public.complete_lesson(p_lesson_slug text)
returns table (
  newly_completed boolean,
  xp_awarded integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Tehran')::date;
  v_xp integer;
  v_inserted_slug text;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  select l.xp_reward into v_xp
  from public.lessons l
  join public.units u on u.id = l.unit_id
  where l.slug = p_lesson_slug
    and l.is_published = true
    and l.coming_soon = false
    and u.is_published = true
    and u.coming_soon = false;

  if v_xp is null then
    raise exception 'lesson_not_found';
  end if;

  if not public.can_complete_lesson(v_user_id, p_lesson_slug) then
    raise exception 'lesson_locked';
  end if;

  insert into public.lesson_completions (user_id, lesson_slug)
  values (v_user_id, p_lesson_slug)
  on conflict (user_id, lesson_slug) do nothing
  returning lesson_slug into v_inserted_slug;

  if v_inserted_slug is null then
    return query select false, 0;
    return;
  end if;

  insert into public.profiles (id, xp, streak, last_active_date)
  values (v_user_id, v_xp, 1, v_today)
  on conflict (id) do update
    set xp = public.profiles.xp + v_xp,
        streak = case
          when public.profiles.last_active_date = v_today then greatest(1, public.profiles.streak)
          when public.profiles.last_active_date = (v_today - 1) then public.profiles.streak + 1
          else 1
        end,
        last_active_date = v_today,
        updated_at = now();

  return query select true, v_xp;
end;
$$;

create or replace function public.sync_guest_lessons(p_lesson_slugs text[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Tehran')::date;
  v_total_xp integer := 0;
  v_batch_size integer;
  v_rec record;
  v_inserted_slug text;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  v_batch_size := coalesce(array_length(p_lesson_slugs, 1), 0);
  if v_batch_size = 0 then
    return 0;
  end if;

  -- Documented cap: guest sync accepts at most 10 slugs per call.
  if v_batch_size > 10 then
    raise exception 'lesson_batch_too_large';
  end if;

  for v_rec in
    select
      l.slug,
      l.xp_reward,
      u.order_index as unit_order,
      l.order_index as lesson_order
    from public.lessons l
    join public.units u on u.id = l.unit_id
    where l.slug = any(p_lesson_slugs)
      and l.is_published = true
      and l.coming_soon = false
      and u.is_published = true
      and u.coming_soon = false
    group by l.slug, l.xp_reward, u.order_index, l.order_index
    order by u.order_index asc, l.order_index asc, l.slug asc
  loop
    if not public.can_complete_lesson(v_user_id, v_rec.slug) then
      continue;
    end if;

    v_inserted_slug := null;
    insert into public.lesson_completions (user_id, lesson_slug)
    values (v_user_id, v_rec.slug)
    on conflict (user_id, lesson_slug) do nothing
    returning lesson_slug into v_inserted_slug;

    if v_inserted_slug is not null then
      v_total_xp := v_total_xp + v_rec.xp_reward;
    end if;
  end loop;

  if v_total_xp > 0 then
    insert into public.profiles (id, xp, streak, last_active_date)
    values (v_user_id, v_total_xp, 1, v_today)
    on conflict (id) do update
      set xp = public.profiles.xp + v_total_xp,
          streak = case
            when public.profiles.last_active_date = v_today then greatest(1, public.profiles.streak)
            when public.profiles.last_active_date = (v_today - 1) then public.profiles.streak + 1
            else 1
          end,
          last_active_date = v_today,
          updated_at = now();
  end if;

  return v_total_xp;
end;
$$;

revoke all on function public.complete_lesson(text) from public;
grant execute on function public.complete_lesson(text) to authenticated;

revoke all on function public.sync_guest_lessons(text[]) from public;
grant execute on function public.sync_guest_lessons(text[]) to authenticated;

commit;
