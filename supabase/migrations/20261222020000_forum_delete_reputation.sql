-- Prevent delete-and-repost reputation/XP farming in the community forum.
-- Reverses vote and accepted-answer rewards on deletion and keeps the daily
-- accept XP cap in a ledger independent of answer/post rows.

begin;

-- 1. Independent daily accept XP cap counter (survives answer/post deletion)
create table if not exists public.forum_accept_daily_caps (
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  awarded_date date not null,
  xp_count integer not null default 0 check (xp_count >= 0),
  primary key (recipient_id, awarded_date)
);

alter table public.forum_accept_daily_caps enable row level security;

revoke all on table public.forum_accept_daily_caps from public;
revoke all on table public.forum_accept_daily_caps from anon, authenticated;

insert into public.forum_accept_daily_caps (recipient_id, awarded_date, xp_count)
select recipient_id, awarded_date, count(*)::integer
from public.forum_accept_rewards
where xp_awarded > 0
group by recipient_id, awarded_date
on conflict (recipient_id, awarded_date) do update
  set xp_count = greatest(public.forum_accept_daily_caps.xp_count, excluded.xp_count);

-- 2. Update accept_forum_answer to read/increment the independent daily cap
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

-- 3. Answer delete trigger: reverse answer votes + accepted-answer rewards.
-- Runs BEFORE DELETE so the parent post's accepted_answer_id and reward row
-- are still readable before ON DELETE SET NULL / CASCADE actions run.
create or replace function public.sync_forum_answers_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_post_author_id uuid;
  v_post_accepted_id uuid;
  v_vote_count integer;
  v_reward_xp integer;
begin
  if tg_op = 'INSERT' then
    update public.forum_posts
    set answers_count = answers_count + 1
    where id = new.post_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.forum_posts
    set answers_count = greatest(0, answers_count - 1)
    where id = old.post_id;

    -- During a post delete cascade the parent post is already gone; the post
    -- trigger handled all reversals for this post's answers.
    select fp.author_id, fp.accepted_answer_id
    into v_post_author_id, v_post_accepted_id
    from public.forum_posts fp
    where fp.id = old.post_id;

    if v_post_author_id is not null then
      select count(*)::integer into v_vote_count
      from public.forum_votes
      where target_type = 'answer' and target_id = old.id;

      if v_vote_count > 0 then
        update public.profiles
        set reputation = greatest(0, reputation - (v_vote_count * 10)),
            updated_at = now()
        where id = old.author_id;
      end if;

      if v_post_accepted_id = old.id and old.author_id <> v_post_author_id then
        select coalesce(max(r.xp_awarded), 0) into v_reward_xp
        from public.forum_accept_rewards r
        where r.post_id = old.post_id
          and r.answer_id = old.id;

        update public.profiles
        set reputation = greatest(0, reputation - 20),
            xp = greatest(0, xp - coalesce(v_reward_xp, 0)),
            updated_at = now()
        where id = old.author_id;
      end if;
    end if;

    delete from public.forum_votes
    where target_type = 'answer' and target_id = old.id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_forum_answers_count on public.forum_answers;
create trigger trg_sync_forum_answers_count
  before insert or delete on public.forum_answers
  for each row
  execute function public.sync_forum_answers_count();

-- 4. Post delete trigger: reverse post votes, all answer votes and accepted-answer rewards.
-- Runs BEFORE DELETE so accepted_answer_id, answers and reward rows still exist.
create or replace function public.cleanup_deleted_forum_post()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_vote_count integer;
  v_answer record;
  v_accepted_author_id uuid;
  v_reward_xp integer;
begin
  select count(*)::integer into v_vote_count
  from public.forum_votes
  where target_type = 'post' and target_id = old.id;

  if v_vote_count > 0 then
    update public.profiles
    set reputation = greatest(0, reputation - (v_vote_count * 5)),
        updated_at = now()
    where id = old.author_id;
  end if;

  for v_answer in
    select fa.author_id, count(fv.id)::integer as vote_count
    from public.forum_answers fa
    left join public.forum_votes fv
      on fv.target_type = 'answer' and fv.target_id = fa.id
    where fa.post_id = old.id
    group by fa.author_id
  loop
    if v_answer.vote_count > 0 then
      update public.profiles
      set reputation = greatest(0, reputation - (v_answer.vote_count * 10)),
          updated_at = now()
      where id = v_answer.author_id;
    end if;
  end loop;

  if old.accepted_answer_id is not null then
    select fa.author_id into v_accepted_author_id
    from public.forum_answers fa
    where fa.id = old.accepted_answer_id
      and fa.post_id = old.id;

    if v_accepted_author_id is not null and v_accepted_author_id <> old.author_id then
      select coalesce(max(r.xp_awarded), 0) into v_reward_xp
      from public.forum_accept_rewards r
      where r.post_id = old.id
        and r.answer_id = old.accepted_answer_id;

      update public.profiles
      set reputation = greatest(0, reputation - 20),
          xp = greatest(0, xp - coalesce(v_reward_xp, 0)),
          updated_at = now()
      where id = v_accepted_author_id;
    end if;
  end if;

  delete from public.forum_votes
  where (target_type = 'post' and target_id = old.id)
     or (
       target_type = 'answer'
       and target_id in (select fa.id from public.forum_answers fa where fa.post_id = old.id)
     );

  return old;
end;
$$;

drop trigger if exists trg_cleanup_deleted_forum_post on public.forum_posts;
create trigger trg_cleanup_deleted_forum_post
  before delete on public.forum_posts
  for each row
  execute function public.cleanup_deleted_forum_post();

commit;
