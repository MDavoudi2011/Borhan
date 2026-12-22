-- Category-aware leaderboard RPCs that compute ranking and contribution counts in SQL.
create index if not exists idx_forum_posts_author_id
  on public.forum_posts (author_id);
create index if not exists idx_forum_answers_author_id
  on public.forum_answers (author_id);

create or replace function public.get_leaderboard_entries(
  p_category text default 'xp',
  p_limit integer default 50
)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  xp integer,
  streak integer,
  reputation integer,
  posts_count integer,
  answers_count integer,
  rank bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with counts as (
    select
      p.id as user_id,
      p.display_name,
      p.avatar_url,
      p.xp,
      p.streak,
      p.reputation,
      p.created_at,
      coalesce(pc.cnt, 0)::integer as posts_count,
      coalesce(ac.cnt, 0)::integer as answers_count
    from public.profiles p
    left join (
      select author_id, count(*)::integer as cnt
      from public.forum_posts
      group by author_id
    ) pc on pc.author_id = p.id
    left join (
      select author_id, count(*)::integer as cnt
      from public.forum_answers
      group by author_id
    ) ac on ac.author_id = p.id
  ),
  ranked as (
    select
      c.*,
      row_number() over (
        order by
          case when p_category = 'streak' then c.streak end desc nulls last,
          case when p_category = 'streak' then c.xp end desc nulls last,
          case when p_category = 'community' then c.reputation end desc nulls last,
          case when p_category = 'community' then (c.answers_count + c.posts_count) end desc nulls last,
          case when p_category = 'community' then c.xp end desc nulls last,
          case when p_category not in ('streak', 'community') then c.xp end desc nulls last,
          case when p_category not in ('streak', 'community') then c.streak end desc nulls last,
          c.created_at asc,
          c.user_id asc
      ) as rank
    from counts c
  )
  select
    r.user_id,
    r.display_name,
    r.avatar_url,
    r.xp,
    r.streak,
    r.reputation,
    r.posts_count,
    r.answers_count,
    r.rank
  from ranked r
  order by r.rank asc
  limit greatest(1, least(coalesce(p_limit, 50), 100));
$$;

create or replace function public.get_my_leaderboard_entry(
  p_category text,
  p_user_id uuid
)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  xp integer,
  streak integer,
  reputation integer,
  posts_count integer,
  answers_count integer,
  rank bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with counts as (
    select
      p.id as user_id,
      p.display_name,
      p.avatar_url,
      p.xp,
      p.streak,
      p.reputation,
      p.created_at,
      coalesce(pc.cnt, 0)::integer as posts_count,
      coalesce(ac.cnt, 0)::integer as answers_count
    from public.profiles p
    left join (
      select author_id, count(*)::integer as cnt
      from public.forum_posts
      group by author_id
    ) pc on pc.author_id = p.id
    left join (
      select author_id, count(*)::integer as cnt
      from public.forum_answers
      group by author_id
    ) ac on ac.author_id = p.id
  ),
  ranked as (
    select
      c.*,
      row_number() over (
        order by
          case when p_category = 'streak' then c.streak end desc nulls last,
          case when p_category = 'streak' then c.xp end desc nulls last,
          case when p_category = 'community' then c.reputation end desc nulls last,
          case when p_category = 'community' then (c.answers_count + c.posts_count) end desc nulls last,
          case when p_category = 'community' then c.xp end desc nulls last,
          case when p_category not in ('streak', 'community') then c.xp end desc nulls last,
          case when p_category not in ('streak', 'community') then c.streak end desc nulls last,
          c.created_at asc,
          c.user_id asc
      ) as rank
    from counts c
  )
  select
    r.user_id,
    r.display_name,
    r.avatar_url,
    r.xp,
    r.streak,
    r.reputation,
    r.posts_count,
    r.answers_count,
    r.rank
  from ranked r
  where r.user_id = p_user_id;
$$;

revoke all on function public.get_leaderboard_entries(text, integer) from public;
grant execute on function public.get_leaderboard_entries(text, integer) to anon, authenticated, service_role;

revoke all on function public.get_my_leaderboard_entry(text, uuid) from public;
grant execute on function public.get_my_leaderboard_entry(text, uuid) to anon, authenticated, service_role;
