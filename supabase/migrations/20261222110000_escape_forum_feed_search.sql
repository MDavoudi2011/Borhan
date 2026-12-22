-- Fix #27: escape LIKE wildcards in community feed search so % and _ match
-- literal characters instead of acting as wildcards.

drop function if exists public.get_forum_feed(text, text, text, integer, integer, text, boolean, integer, timestamptz, uuid);

create or replace function public.get_forum_feed(
  p_tag text default null,
  p_filter text default 'latest',
  p_search text default null,
  p_limit integer default 40,
  p_offset integer default 0,
  p_post_type text default null,
  p_cursor_pinned boolean default null,
  p_cursor_score integer default null,
  p_cursor_created_at timestamptz default null,
  p_cursor_id uuid default null
)
returns table (
  id uuid,
  author_id uuid,
  author_name text,
  author_avatar_url text,
  author_reputation integer,
  author_role text,
  title text,
  body text,
  has_lean_code boolean,
  post_type text,
  tags text[],
  linked_lesson_slug text,
  linked_exercise_slug text,
  is_pinned boolean,
  is_closed boolean,
  accepted_answer_id uuid,
  has_verified_proof boolean,
  upvotes_count integer,
  answers_count integer,
  viewer_voted boolean,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with params as (
    select
      nullif(trim(coalesce(p_tag, '')), '') as tag_filter,
      coalesce(nullif(trim(coalesce(p_filter, '')), ''), 'latest') as sort_filter,
      nullif(trim(coalesce(p_search, '')), '') as search_query,
      replace(
        replace(
          replace(nullif(trim(coalesce(p_search, '')), ''), '\', '\\'),
          '%',
          '\%'
        ),
        '_',
        '\_'
      ) as search_pattern,
      nullif(trim(coalesce(p_post_type, '')), '') as post_type_filter,
      greatest(1, least(coalesce(p_limit, 40), 100)) as lim,
      greatest(0, coalesce(p_offset, 0)) as off,
      (
        p_cursor_id is not null
        and p_cursor_pinned is not null
        and p_cursor_score is not null
        and p_cursor_created_at is not null
      ) as use_cursor,
      p_cursor_pinned as cursor_pinned,
      p_cursor_score as cursor_score,
      p_cursor_created_at as cursor_created_at,
      p_cursor_id as cursor_id
  )
  select
    fp.id,
    fp.author_id,
    pr.display_name as author_name,
    pr.avatar_url as author_avatar_url,
    pr.reputation as author_reputation,
    pr.role as author_role,
    fp.title,
    fp.body,
    (fp.lean_code is not null and char_length(trim(fp.lean_code)) > 0) as has_lean_code,
    fp.post_type,
    fp.tags,
    fp.linked_lesson_slug,
    fp.linked_exercise_slug,
    fp.is_pinned,
    fp.is_closed,
    fp.accepted_answer_id,
    exists (
      select 1
      from public.forum_answers fa
      where fa.post_id = fp.id
        and fa.is_proof_verified = true
    ) as has_verified_proof,
    fp.upvotes_count,
    fp.answers_count,
    case
      when auth.uid() is null then false
      else exists (
        select 1
        from public.forum_votes fv
        where fv.user_id = auth.uid()
          and fv.target_type = 'post'
          and fv.target_id = fp.id
      )
    end as viewer_voted,
    fp.created_at,
    fp.updated_at
  from public.forum_posts fp
  join public.profiles pr on pr.id = fp.author_id
  cross join params pm
  where (pm.tag_filter is null or fp.tags @> array[pm.tag_filter]::text[])
    and (pm.post_type_filter is null or fp.post_type = pm.post_type_filter)
    and (
      pm.search_query is null
      or fp.title ilike ('%' || pm.search_pattern || '%') escape '\'
      or fp.body ilike ('%' || pm.search_pattern || '%') escape '\'
      or pr.display_name ilike ('%' || pm.search_pattern || '%') escape '\'
    )
    and (
      pm.sort_filter <> 'unanswered' or fp.answers_count = 0
    )
    and (
      pm.sort_filter <> 'solved' or fp.accepted_answer_id is not null
    )
    and (
      not pm.use_cursor
      or fp.is_pinned < pm.cursor_pinned
      or (
        fp.is_pinned = pm.cursor_pinned
        and (
          (case when pm.sort_filter = 'popular' then fp.upvotes_count else 0 end) < pm.cursor_score
          or (
            (case when pm.sort_filter = 'popular' then fp.upvotes_count else 0 end) = pm.cursor_score
            and (
              fp.created_at < pm.cursor_created_at
              or (fp.created_at = pm.cursor_created_at and fp.id < pm.cursor_id)
            )
          )
        )
      )
    )
  order by
    fp.is_pinned desc,
    case when pm.sort_filter = 'popular' then fp.upvotes_count else 0 end desc,
    fp.created_at desc,
    fp.id desc
  limit (select lim from params)
  offset case when (select use_cursor from params) then 0 else (select off from params) end;
$$;

revoke all on function public.get_forum_feed(text, text, text, integer, integer, text, boolean, integer, timestamptz, uuid) from public;
grant execute on function public.get_forum_feed(text, text, text, integer, integer, text, boolean, integer, timestamptz, uuid) to anon, authenticated;
