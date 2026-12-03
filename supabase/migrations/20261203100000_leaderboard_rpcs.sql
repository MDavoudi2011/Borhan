-- Phase 6: Secure Leaderboard RPCs & Ranking Index (profiles RLS remains strictly private)

create index if not exists idx_profiles_leaderboard
  on public.profiles (xp desc, streak desc, created_at asc);

create or replace function public.get_leaderboard(limit_count integer default 50)
returns table (
  user_id uuid,
  display_name text,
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
    p.xp,
    p.streak,
    row_number() over (
      order by p.xp desc, p.streak desc, p.created_at asc
    ) as rank
  from public.profiles p
  order by p.xp desc, p.streak desc, p.created_at asc
  limit greatest(1, least(coalesce(limit_count, 50), 100));
$$;

create or replace function public.get_my_rank()
returns table (
  user_id uuid,
  display_name text,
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
      p.xp,
      p.streak,
      row_number() over (
        order by p.xp desc, p.streak desc, p.created_at asc
      ) as rank
    from public.profiles p
  )
  select r.user_id, r.display_name, r.xp, r.streak, r.rank
  from ranked r
  where r.user_id = auth.uid();
$$;

revoke all on function public.get_leaderboard(integer) from public;
grant execute on function public.get_leaderboard(integer) to anon, authenticated;

revoke all on function public.get_my_rank() from public;
grant execute on function public.get_my_rank() to authenticated;

