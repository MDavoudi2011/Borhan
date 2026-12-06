-- Phase 12 Overhaul: Refined Topic Tags & Top Contributors RPC
-- Idempotent, transaction-safe migration.

begin;

-- ============================================================================
-- 1. Update forum_posts tag constraint (new topic slugs + legacy backwards-compat)
-- ============================================================================
alter table public.forum_posts
  drop constraint if exists forum_posts_tags_check;

alter table public.forum_posts
  add constraint forum_posts_tags_check check (
    tags <@ array[
      'basics',
      'tactics',
      'induction',
      'logic',
      'code-error',
      'nat',
      'guide',
      'free-theorem',
      'discussion'
    ]::text[]
    and coalesce(array_length(tags, 1), 0) <= 3
  );

-- Update starter posts so they do not duplicate post_type inside tags
update public.forum_posts
set tags = array['guide', 'basics']::text[]
where id = '11111111-1111-4111-8111-111111111101';

update public.forum_posts
set tags = array['logic', 'tactics']::text[]
where id = '11111111-1111-4111-8111-111111111102';

-- ============================================================================
-- 2. Public Top Contributors RPC (keeps public.profiles RLS strictly private)
-- ============================================================================
create or replace function public.get_forum_top_contributors(
  p_limit integer default 5
)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  reputation integer,
  role text,
  posts_count integer,
  answers_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with post_counts as (
    select fp.author_id, count(*)::integer as cnt
    from public.forum_posts fp
    group by fp.author_id
  ),
  answer_counts as (
    select fa.author_id, count(*)::integer as cnt
    from public.forum_answers fa
    group by fa.author_id
  )
  select
    p.id as user_id,
    p.display_name,
    p.avatar_url,
    p.reputation,
    p.role,
    coalesce(pc.cnt, 0) as posts_count,
    coalesce(ac.cnt, 0) as answers_count
  from public.profiles p
  left join post_counts pc on pc.author_id = p.id
  left join answer_counts ac on ac.author_id = p.id
  where p.reputation > 0
     or coalesce(pc.cnt, 0) > 0
     or coalesce(ac.cnt, 0) > 0
  order by
    p.reputation desc,
    (coalesce(ac.cnt, 0) + coalesce(pc.cnt, 0)) desc,
    p.created_at asc
  limit greatest(1, least(coalesce(p_limit, 5), 10));
$$;

revoke all on function public.get_forum_top_contributors(integer) from public;
grant execute on function public.get_forum_top_contributors(integer) to anon, authenticated;

commit;
