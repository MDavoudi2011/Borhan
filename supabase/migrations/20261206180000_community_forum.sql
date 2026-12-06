-- Phase 12: Borhan Community & Interactive Q&A Forum
-- Idempotent, transaction-safe migration: profiles reputation/role, forum tables,
-- strict RLS, anti-tamper triggers, anti-gaming SECURITY DEFINER RPCs, and starter posts.

begin;

-- ============================================================================
-- 1. Extend public.profiles with protected reputation & role columns
-- ============================================================================
alter table public.profiles
  add column if not exists reputation integer not null default 0,
  add column if not exists role text not null default 'user';

alter table public.profiles
  drop constraint if exists profiles_reputation_check;

alter table public.profiles
  add constraint profiles_reputation_check
  check (reputation >= 0);

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('user', 'admin'));

-- Extend profile anti-tamper trigger to also lock reputation and role from clients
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
      new.reputation := 0;
      new.role := 'user';
    elsif tg_op = 'UPDATE' then
      if new.xp is distinct from old.xp
         or new.streak is distinct from old.streak
         or new.last_active_date is distinct from old.last_active_date
         or new.onboarding_completed is distinct from old.onboarding_completed
         or new.skill_level is distinct from old.skill_level
         or new.placement_lesson_slug is distinct from old.placement_lesson_slug
         or new.reputation is distinct from old.reputation
         or new.role is distinct from old.role then
        raise exception 'protected_profile_fields';
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- Safe helper for admin RLS checks without weakening profiles RLS
create or replace function public.is_forum_admin(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = p_user_id
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_forum_admin(uuid) from public;
grant execute on function public.is_forum_admin(uuid) to anon, authenticated;

-- ============================================================================
-- 2. Forum Tables & Indexes
-- ============================================================================
create table if not exists public.forum_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  lean_code text,
  post_type text not null default 'question',
  tags text[] not null default '{}',
  linked_lesson_slug text,
  linked_exercise_slug text,
  is_pinned boolean not null default false,
  is_closed boolean not null default false,
  accepted_answer_id uuid,
  upvotes_count integer not null default 0,
  answers_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint forum_posts_title_length check (char_length(trim(title)) between 6 and 140),
  constraint forum_posts_body_length check (char_length(trim(body)) between 10 and 12000),
  constraint forum_posts_lean_code_length check (lean_code is null or char_length(lean_code) <= 8000),
  constraint forum_posts_post_type_check check (post_type in ('question', 'theorem', 'discussion')),
  constraint forum_posts_tags_check check (
    tags <@ array[
      'basics',
      'tactics',
      'induction',
      'logic',
      'code-error',
      'free-theorem',
      'discussion'
    ]::text[]
    and coalesce(array_length(tags, 1), 0) <= 3
  ),
  constraint forum_posts_upvotes_nonneg check (upvotes_count >= 0),
  constraint forum_posts_answers_nonneg check (answers_count >= 0)
);

create table if not exists public.forum_answers (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.forum_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  lean_code text,
  is_proof_verified boolean not null default false,
  upvotes_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint forum_answers_body_length check (char_length(trim(body)) between 4 and 12000),
  constraint forum_answers_lean_code_length check (lean_code is null or char_length(lean_code) <= 8000),
  constraint forum_answers_upvotes_nonneg check (upvotes_count >= 0)
);

do $$
begin
  alter table public.forum_posts
    add constraint forum_posts_accepted_answer_fk
    foreign key (accepted_answer_id)
    references public.forum_answers(id)
    on delete set null;
exception
  when duplicate_object then null;
end;
$$;

create table if not exists public.forum_votes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null,
  target_id uuid not null,
  created_at timestamptz not null default now(),
  constraint forum_votes_target_type_check check (target_type in ('post', 'answer')),
  constraint forum_votes_unique_user_target unique (user_id, target_type, target_id)
);

create table if not exists public.forum_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null,
  target_id uuid not null,
  reason text not null,
  created_at timestamptz not null default now(),
  constraint forum_reports_target_type_check check (target_type in ('post', 'answer')),
  constraint forum_reports_reason_length check (char_length(trim(reason)) between 3 and 500)
);

-- Internal ledger for anti-gaming accepted-answer XP cap (max 3x +15 XP / Tehran day)
create table if not exists public.forum_accept_rewards (
  post_id uuid not null references public.forum_posts(id) on delete cascade,
  answer_id uuid not null references public.forum_answers(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  awarded_date date not null,
  xp_awarded integer not null default 0 check (xp_awarded >= 0),
  created_at timestamptz not null default now(),
  primary key (post_id, answer_id)
);

create index if not exists idx_forum_posts_feed
  on public.forum_posts (is_pinned desc, created_at desc);

create index if not exists idx_forum_posts_popular
  on public.forum_posts (is_pinned desc, upvotes_count desc, created_at desc);

create index if not exists idx_forum_posts_author
  on public.forum_posts (author_id, created_at desc);

create index if not exists idx_forum_posts_tags_gin
  on public.forum_posts using gin (tags);

create index if not exists idx_forum_answers_post
  on public.forum_answers (post_id, is_proof_verified desc, upvotes_count desc, created_at asc);

create index if not exists idx_forum_answers_author
  on public.forum_answers (author_id, created_at desc);

create index if not exists idx_forum_votes_target
  on public.forum_votes (target_type, target_id);

create index if not exists idx_forum_accept_rewards_daily
  on public.forum_accept_rewards (recipient_id, awarded_date);

-- ============================================================================
-- 3. Anti-Tamper & Count-Sync Triggers
-- ============================================================================
create or replace function public.guard_forum_post_fields()
returns trigger
language plpgsql
as $$
declare
  v_is_admin boolean := false;
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;

  if current_user in ('anon', 'authenticated') then
    v_is_admin := public.is_forum_admin(auth.uid());

    if tg_op = 'INSERT' then
      new.upvotes_count := 0;
      new.answers_count := 0;
      new.accepted_answer_id := null;
      if not v_is_admin then
        new.is_pinned := false;
        new.is_closed := false;
      end if;
    elsif tg_op = 'UPDATE' then
      if new.author_id is distinct from old.author_id
         or new.upvotes_count is distinct from old.upvotes_count
         or new.answers_count is distinct from old.answers_count
         or new.accepted_answer_id is distinct from old.accepted_answer_id then
        raise exception 'protected_forum_post_fields';
      end if;

      if not v_is_admin and (
        new.is_pinned is distinct from old.is_pinned
        or new.is_closed is distinct from old.is_closed
      ) then
        raise exception 'admin_only_forum_post_fields';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_forum_post_fields on public.forum_posts;
create trigger trg_guard_forum_post_fields
  before insert or update on public.forum_posts
  for each row
  execute function public.guard_forum_post_fields();

create or replace function public.guard_forum_answer_fields()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;

  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.upvotes_count := 0;
      new.is_proof_verified := false;
    elsif tg_op = 'UPDATE' then
      if new.post_id is distinct from old.post_id
         or new.author_id is distinct from old.author_id
         or new.upvotes_count is distinct from old.upvotes_count
         or new.is_proof_verified is distinct from old.is_proof_verified then
        raise exception 'protected_forum_answer_fields';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_forum_answer_fields on public.forum_answers;
create trigger trg_guard_forum_answer_fields
  before insert or update on public.forum_answers
  for each row
  execute function public.guard_forum_answer_fields();

create or replace function public.sync_forum_answers_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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

    delete from public.forum_votes
    where target_type = 'answer' and target_id = old.id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_forum_answers_count on public.forum_answers;
create trigger trg_sync_forum_answers_count
  after insert or delete on public.forum_answers
  for each row
  execute function public.sync_forum_answers_count();

create or replace function public.cleanup_deleted_forum_post()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.forum_votes
  where target_type = 'post' and target_id = old.id;
  return old;
end;
$$;

drop trigger if exists trg_cleanup_deleted_forum_post on public.forum_posts;
create trigger trg_cleanup_deleted_forum_post
  after delete on public.forum_posts
  for each row
  execute function public.cleanup_deleted_forum_post();

-- ============================================================================
-- 4. Strict Row Level Security (RLS)
-- ============================================================================
alter table public.forum_posts enable row level security;
alter table public.forum_answers enable row level security;
alter table public.forum_votes enable row level security;
alter table public.forum_reports enable row level security;
alter table public.forum_accept_rewards enable row level security;

-- forum_posts policies
drop policy if exists "Public can read forum posts" on public.forum_posts;
create policy "Public can read forum posts"
  on public.forum_posts
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated users can create own forum posts" on public.forum_posts;
create policy "Authenticated users can create own forum posts"
  on public.forum_posts
  for insert
  to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "Authors or admins can update forum posts" on public.forum_posts;
create policy "Authors or admins can update forum posts"
  on public.forum_posts
  for update
  to authenticated
  using (auth.uid() = author_id or public.is_forum_admin(auth.uid()))
  with check (auth.uid() = author_id or public.is_forum_admin(auth.uid()));

drop policy if exists "Authors or admins can delete forum posts" on public.forum_posts;
create policy "Authors or admins can delete forum posts"
  on public.forum_posts
  for delete
  to authenticated
  using (auth.uid() = author_id or public.is_forum_admin(auth.uid()));

-- forum_answers policies
drop policy if exists "Public can read forum answers" on public.forum_answers;
create policy "Public can read forum answers"
  on public.forum_answers
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated users can create own forum answers on open posts" on public.forum_answers;
create policy "Authenticated users can create own forum answers on open posts"
  on public.forum_answers
  for insert
  to authenticated
  with check (
    auth.uid() = author_id
    and exists (
      select 1
      from public.forum_posts p
      where p.id = post_id
        and p.is_closed = false
    )
  );

drop policy if exists "Authors or admins can update forum answers" on public.forum_answers;
create policy "Authors or admins can update forum answers"
  on public.forum_answers
  for update
  to authenticated
  using (auth.uid() = author_id or public.is_forum_admin(auth.uid()))
  with check (auth.uid() = author_id or public.is_forum_admin(auth.uid()));

drop policy if exists "Authors or admins can delete forum answers" on public.forum_answers;
create policy "Authors or admins can delete forum answers"
  on public.forum_answers
  for delete
  to authenticated
  using (auth.uid() = author_id or public.is_forum_admin(auth.uid()));

-- forum_votes policies (read own votes; mutations strictly via toggle_forum_vote RPC)
drop policy if exists "Users can read own forum votes" on public.forum_votes;
create policy "Users can read own forum votes"
  on public.forum_votes
  for select
  to authenticated
  using (auth.uid() = user_id);

-- forum_reports policies
drop policy if exists "Users can create own forum reports" on public.forum_reports;
create policy "Users can create own forum reports"
  on public.forum_reports
  for insert
  to authenticated
  with check (auth.uid() = reporter_id);

drop policy if exists "Reporters or admins can view forum reports" on public.forum_reports;
create policy "Reporters or admins can view forum reports"
  on public.forum_reports
  for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_forum_admin(auth.uid()));

-- ============================================================================
-- 5. Atomic Anti-Gaming SECURITY DEFINER RPCs
-- ============================================================================

-- 5a. toggle_forum_vote: blocks self-voting, updates upvotes_count & reputation (NO XP!)
create or replace function public.toggle_forum_vote(
  p_target_type text,
  p_target_id uuid
)
returns table (
  voted boolean,
  upvotes_count integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_author_id uuid;
  v_rep_delta integer;
  v_existing_vote_id uuid;
  v_new_count integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  if p_target_type not in ('post', 'answer') then
    raise exception 'invalid_target_type';
  end if;

  if p_target_type = 'post' then
    select fp.author_id into v_author_id
    from public.forum_posts fp
    where fp.id = p_target_id
    for update;
    v_rep_delta := 5;
  else
    select fa.author_id into v_author_id
    from public.forum_answers fa
    where fa.id = p_target_id
    for update;
    v_rep_delta := 10;
  end if;

  if v_author_id is null then
    raise exception 'target_not_found';
  end if;

  if v_author_id = v_user_id then
    raise exception 'cannot_vote_own_content';
  end if;

  delete from public.forum_votes fv
  where fv.user_id = v_user_id
    and fv.target_type = p_target_type
    and fv.target_id = p_target_id
  returning fv.id into v_existing_vote_id;

  if v_existing_vote_id is not null then
    if p_target_type = 'post' then
      update public.forum_posts
      set upvotes_count = greatest(0, forum_posts.upvotes_count - 1)
      where id = p_target_id
      returning forum_posts.upvotes_count into v_new_count;
    else
      update public.forum_answers
      set upvotes_count = greatest(0, forum_answers.upvotes_count - 1)
      where id = p_target_id
      returning forum_answers.upvotes_count into v_new_count;
    end if;

    update public.profiles
    set reputation = greatest(0, reputation - v_rep_delta),
        updated_at = now()
    where id = v_author_id;

    return query select false, v_new_count;
  else
    insert into public.forum_votes (user_id, target_type, target_id)
    values (v_user_id, p_target_type, p_target_id);

    if p_target_type = 'post' then
      update public.forum_posts
      set upvotes_count = forum_posts.upvotes_count + 1
      where id = p_target_id
      returning forum_posts.upvotes_count into v_new_count;
    else
      update public.forum_answers
      set upvotes_count = forum_answers.upvotes_count + 1
      where id = p_target_id
      returning forum_answers.upvotes_count into v_new_count;
    end if;

    update public.profiles
    set reputation = reputation + v_rep_delta,
        updated_at = now()
    where id = v_author_id;

    return query select true, v_new_count;
  end if;
end;
$$;

revoke all on function public.toggle_forum_vote(text, uuid) from public;
grant execute on function public.toggle_forum_vote(text, uuid) to authenticated;

-- 5b. accept_forum_answer: author/admin toggles accepted answer (+20 rep, capped +15 XP max 3/Tehran day)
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
      select count(*)::integer into v_daily_xp_count
      from public.forum_accept_rewards r
      where r.recipient_id = v_new_answer_author_id
        and r.awarded_date = v_today
        and r.xp_awarded > 0;

      if v_daily_xp_count < 3 then
        v_xp := 15;
        update public.profiles
        set xp = xp + v_xp,
            updated_at = now()
        where id = v_new_answer_author_id;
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

-- ============================================================================
-- 6. Public Read RPCs (Safe Author Projection while keeping profiles RLS private)
-- ============================================================================
create or replace function public.get_forum_feed(
  p_tag text default null,
  p_filter text default 'latest',
  p_search text default null,
  p_limit integer default 40,
  p_offset integer default 0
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
      greatest(1, least(coalesce(p_limit, 40), 100)) as lim,
      greatest(0, coalesce(p_offset, 0)) as off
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
    and (
      pm.search_query is null
      or fp.title ilike ('%' || pm.search_query || '%')
      or fp.body ilike ('%' || pm.search_query || '%')
    )
    and (
      pm.sort_filter <> 'unanswered' or fp.answers_count = 0
    )
    and (
      pm.sort_filter <> 'solved' or fp.accepted_answer_id is not null
    )
  order by
    fp.is_pinned desc,
    case when pm.sort_filter = 'popular' then fp.upvotes_count else 0 end desc,
    fp.created_at desc
  limit (select lim from params)
  offset (select off from params);
$$;

revoke all on function public.get_forum_feed(text, text, text, integer, integer) from public;
grant execute on function public.get_forum_feed(text, text, text, integer, integer) to anon, authenticated;

create or replace function public.get_forum_post_by_id(p_post_id uuid)
returns table (
  id uuid,
  author_id uuid,
  author_name text,
  author_avatar_url text,
  author_reputation integer,
  author_role text,
  title text,
  body text,
  lean_code text,
  post_type text,
  tags text[],
  linked_lesson_slug text,
  linked_exercise_slug text,
  is_pinned boolean,
  is_closed boolean,
  accepted_answer_id uuid,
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
  select
    fp.id,
    fp.author_id,
    pr.display_name as author_name,
    pr.avatar_url as author_avatar_url,
    pr.reputation as author_reputation,
    pr.role as author_role,
    fp.title,
    fp.body,
    fp.lean_code,
    fp.post_type,
    fp.tags,
    fp.linked_lesson_slug,
    fp.linked_exercise_slug,
    fp.is_pinned,
    fp.is_closed,
    fp.accepted_answer_id,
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
  where fp.id = p_post_id;
$$;

revoke all on function public.get_forum_post_by_id(uuid) from public;
grant execute on function public.get_forum_post_by_id(uuid) to anon, authenticated;

create or replace function public.get_forum_answers_by_post(p_post_id uuid)
returns table (
  id uuid,
  post_id uuid,
  author_id uuid,
  author_name text,
  author_avatar_url text,
  author_reputation integer,
  author_role text,
  body text,
  lean_code text,
  is_proof_verified boolean,
  upvotes_count integer,
  viewer_voted boolean,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    fa.id,
    fa.post_id,
    fa.author_id,
    pr.display_name as author_name,
    pr.avatar_url as author_avatar_url,
    pr.reputation as author_reputation,
    pr.role as author_role,
    fa.body,
    fa.lean_code,
    fa.is_proof_verified,
    fa.upvotes_count,
    case
      when auth.uid() is null then false
      else exists (
        select 1
        from public.forum_votes fv
        where fv.user_id = auth.uid()
          and fv.target_type = 'answer'
          and fv.target_id = fa.id
      )
    end as viewer_voted,
    fa.created_at,
    fa.updated_at
  from public.forum_answers fa
  join public.forum_posts fp on fp.id = fa.post_id
  join public.profiles pr on pr.id = fa.author_id
  where fa.post_id = p_post_id
  order by
    (fa.id = fp.accepted_answer_id) desc,
    fa.is_proof_verified desc,
    fa.upvotes_count desc,
    fa.created_at asc;
$$;

revoke all on function public.get_forum_answers_by_post(uuid) from public;
grant execute on function public.get_forum_answers_by_post(uuid) to anon, authenticated;

-- ============================================================================
-- 7. Seed 2 Starter Community Posts (Idempotent via deterministic UUIDs)
-- ============================================================================
do $$
declare
  v_seed_author uuid;
begin
  select p.id into v_seed_author
  from public.profiles p
  order by (p.role = 'admin') desc, p.created_at asc
  limit 1;

  if v_seed_author is not null then
    insert into public.forum_posts (
      id,
      author_id,
      title,
      body,
      lean_code,
      post_type,
      tags,
      is_pinned,
      is_closed
    )
    values (
      '11111111-1111-4111-8111-111111111101',
      v_seed_author,
      'به انجمن رسمی برهان خوش آمدید — راهنمای پرسش و پاسخ',
      E'به **انجمن برهان** خوش آمدید! اینجا فضای تخصصی فارسی‌زبانان برای پرسش‌وپاسخ، اشتراک‌گذاری قضایا و بررسی اثبات‌های صوری در Lean 4 است.\n\n**چگونه پرسش باکیفیت بپرسیم؟**\nبرای فرمول‌های ریاضی می‌توانید از نشانه‌گذاری LaTeX مثل $P \\to Q$ یا $\\forall n \\in \\mathbb{N},\\; 0 + n = n$ استفاده کنید و تاکتیک‌ها را داخل علامت بک‌تیک مثل `rw [Nat.add_zero]` بنویسید.\n\n**اجرای زندهٔ کد Lean 4 و نشان «اثبات تأییدشده»:**\nاگر در میان اثباتی گیر کرده‌اید، کد Lean 4 خود را همراه با `sorry` در بخش کد پیوست کنید تا دیگران با یک کلیک وضعیت دقیق هدف (`Tactic state`) را ببینند و کد شما را مستقیماً در پاسخ تکمیل کنند.\n\nهرگاه پاسخی شامل یک اثبات کامل Lean 4 باشد که توسط موتور بررسی برهان بدون خطا و بدون `sorry` بسته شود، به‌طور خودکار نشان رسمی **اثبات تأییدشده** دریافت می‌کند.',
      null,
      'discussion',
      array['discussion', 'basics']::text[],
      true,
      false
    )
    on conflict (id) do nothing;

    insert into public.forum_posts (
      id,
      author_id,
      title,
      body,
      lean_code,
      post_type,
      tags,
      is_pinned,
      is_closed
    )
    values (
      '11111111-1111-4111-8111-111111111102',
      v_seed_author,
      'چالش اثبات: قانون نقض تالی (Modus Tollens) در Lean 4',
      E'در منطق گزاره‌ها، اگر بدانیم $P \\to Q$ برقرار است و همچنین $\\neg Q$ را در اختیار داشته باشیم، باید بتوانیم $\\neg P$ را ثابت کنیم.\n\nدر کد زیر پس از اجرای `intro hp` به هدف `⊢ False` رسیده‌ایم. روی **«اجرا و بررسی وضعیت»** کلیک کنید تا فرض‌ها و هدف دقیق را ببینید، سپس با دکمهٔ **«تکمیل این کد در پاسخ»** اثبات را کامل کنید تا نشان **اثبات تأییدشده** بگیرید!',
      E'theorem modus_tollens (P Q : Prop) (h : P → Q) (hnq : ¬Q) : ¬P := by\n  intro hp\n  sorry',
      'theorem',
      array['logic', 'free-theorem', 'tactics']::text[],
      false,
      false
    )
    on conflict (id) do nothing;
  end if;
end;
$$;

commit;
