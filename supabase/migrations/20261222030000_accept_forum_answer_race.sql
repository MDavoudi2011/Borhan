-- Serialize accept_forum_answer daily XP cap per recipient/day so concurrent
-- accepts across different posts cannot exceed 3 rewarded accepts / 45 XP.

begin;

create or replace function public.accept_forum_answer(
  p_post_id uuid,
  p_answer_id uuid
)
returns table (
  accepted_answer_id uuid,
  xp_awarded integer,
  reputation_delta integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_is_admin boolean;
  v_post_author_id uuid;
  v_prev_accepted_id uuid;
  v_prev_answer_author_id uuid;
  v_target_answer_id uuid;
  v_new_answer_author_id uuid;
  v_today date := (now() at time zone 'Asia/Tehran')::date;
  v_already_rewarded boolean := false;
  v_daily_xp_count integer := 0;
  v_xp integer := 0;
  v_rep_delta integer := 0;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  v_is_admin := public.is_forum_admin(v_user_id);

  select fp.author_id, fp.accepted_answer_id
  into v_post_author_id, v_prev_accepted_id
  from public.forum_posts fp
  where fp.id = p_post_id
  for update;

  if v_post_author_id is null then
    raise exception 'post_not_found';
  end if;

  if v_post_author_id <> v_user_id and not v_is_admin then
    raise exception 'not_authorized';
  end if;

  if p_answer_id is not null then
    select fa.author_id into v_new_answer_author_id
    from public.forum_answers fa
    where fa.id = p_answer_id
      and fa.post_id = p_post_id;

    if v_new_answer_author_id is null then
      raise exception 'answer_not_found';
    end if;
  end if;

  -- Clicking the already-accepted answer toggles it off cleanly
  if p_answer_id is null or v_prev_accepted_id = p_answer_id then
    v_target_answer_id := null;
    v_new_answer_author_id := null;
  else
    v_target_answer_id := p_answer_id;
  end if;

  -- Reverse reputation from previously accepted answer (if not self-answered)
  if v_prev_accepted_id is not null then
    select fa.author_id into v_prev_answer_author_id
    from public.forum_answers fa
    where fa.id = v_prev_accepted_id;

    if v_prev_answer_author_id is not null and v_prev_answer_author_id <> v_post_author_id then
      update public.profiles
      set reputation = greatest(0, reputation - 20),
          updated_at = now()
      where id = v_prev_answer_author_id;
      v_rep_delta := -20;
    end if;
  end if;

  update public.forum_posts
  set accepted_answer_id = v_target_answer_id,
      updated_at = now()
  where id = p_post_id;

  -- Award +20 reputation and capped +15 XP (max 3 per Tehran day, once per answer) if not self-answered
  if v_target_answer_id is not null
     and v_new_answer_author_id is not null
     and v_new_answer_author_id <> v_post_author_id then
    update public.profiles
    set reputation = reputation + 20,
        updated_at = now()
    where id = v_new_answer_author_id;
    v_rep_delta := 20;

    -- Serialize the daily cap check + award for this recipient/day across posts.
    perform pg_advisory_xact_lock(
      hashtextextended(v_new_answer_author_id::text || ':' || v_today::text, 0)
    );

    select exists (
      select 1
      from public.forum_accept_rewards r
      where r.post_id = p_post_id
        and r.answer_id = v_target_answer_id
    ) into v_already_rewarded;

    if not v_already_rewarded then
      select coalesce(max(c.xp_count), 0) into v_daily_xp_count
      from public.forum_accept_daily_caps c
      where c.recipient_id = v_new_answer_author_id
        and c.awarded_date = v_today;

      if v_daily_xp_count < 3 then
        v_xp := 15;
        update public.profiles
        set xp = xp + v_xp,
            updated_at = now()
        where id = v_new_answer_author_id;

        insert into public.forum_accept_daily_caps (recipient_id, awarded_date, xp_count)
        values (v_new_answer_author_id, v_today, 1)
        on conflict (recipient_id, awarded_date) do update
          set xp_count = public.forum_accept_daily_caps.xp_count + 1;
      else
        v_xp := 0;
      end if;

      insert into public.forum_accept_rewards (
        post_id,
        answer_id,
        recipient_id,
        awarded_date,
        xp_awarded
      )
      values (
        p_post_id,
        v_target_answer_id,
        v_new_answer_author_id,
        v_today,
        v_xp
      )
      on conflict (post_id, answer_id) do nothing;
    end if;
  end if;

  return query select v_target_answer_id, v_xp, v_rep_delta;
end;
$$;

revoke all on function public.accept_forum_answer(uuid, uuid) from public;
grant execute on function public.accept_forum_answer(uuid, uuid) to authenticated;

commit;
