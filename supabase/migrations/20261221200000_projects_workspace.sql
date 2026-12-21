-- Phase 14: Borhan Projects («پروژه‌ها»)
-- Idempotent, transaction-safe migration: projects, project_files, project_stars,
-- project_comments, forum_posts.linked_project_id, strict RLS, anti-tamper triggers,
-- atomic star/fork RPCs, and 3 verified official starter projects.

begin;

-- ============================================================================
-- 1. Projects Tables & Indexes
-- ============================================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null unique,
  title text not null,
  summary text not null default '',
  notes_md text not null default '',
  visibility text not null default 'public',
  tags text[] not null default '{}',
  forked_from_id uuid references public.projects(id) on delete set null,
  is_verified boolean not null default false,
  last_verified_engine text,
  stars_count integer not null default 0,
  forks_count integer not null default 0,
  comments_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_slug_format check (slug ~ '^[a-z0-9][a-z0-9-]{2,78}[a-z0-9]$'),
  constraint projects_title_length check (char_length(trim(title)) between 3 and 120),
  constraint projects_summary_length check (char_length(summary) <= 240),
  constraint projects_notes_length check (char_length(notes_md) <= 24000),
  constraint projects_visibility_check check (visibility in ('public', 'private')),
  constraint projects_tags_check check (
    tags <@ array[
      'number-theory',
      'logic',
      'algebra',
      'induction',
      'combinatorics',
      'analysis',
      'algorithms',
      'sandbox'
    ]::text[]
    and coalesce(array_length(tags, 1), 0) <= 3
  ),
  constraint projects_verified_engine_check check (
    last_verified_engine is null
    or last_verified_engine in ('lean4-kernel', 'local-fallback')
  ),
  constraint projects_stars_nonneg check (stars_count >= 0),
  constraint projects_forks_nonneg check (forks_count >= 0),
  constraint projects_comments_nonneg check (comments_count >= 0)
);

create table if not exists public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  content text not null default '',
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_files_name_format check (
    char_length(name) between 6 and 40
    and name ~ '^[A-Za-z0-9_][A-Za-z0-9_.-]*\.lean$'
  ),
  constraint project_files_content_length check (char_length(content) <= 16384),
  constraint project_files_unique_name unique (project_id, name)
);

create table if not exists public.project_stars (
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, project_id)
);

create table if not exists public.project_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint project_comments_body_length check (char_length(trim(body)) between 2 and 6000)
);

-- Link community forum posts optionally to a Borhan Project
alter table public.forum_posts
  add column if not exists linked_project_id uuid references public.projects(id) on delete set null;

create index if not exists idx_projects_public_popular
  on public.projects (visibility, stars_count desc, created_at desc);

create index if not exists idx_projects_owner_updated
  on public.projects (owner_id, updated_at desc);

create index if not exists idx_projects_tags_gin
  on public.projects using gin (tags);

create index if not exists idx_projects_forked_from
  on public.projects (forked_from_id)
  where forked_from_id is not null;

create index if not exists idx_project_files_order
  on public.project_files (project_id, order_index asc, name asc);

create index if not exists idx_project_stars_project
  on public.project_stars (project_id);

create index if not exists idx_project_comments_project
  on public.project_comments (project_id, created_at asc);

create index if not exists idx_forum_posts_linked_project
  on public.forum_posts (linked_project_id, created_at desc)
  where linked_project_id is not null;

-- ============================================================================
-- 2. Privacy Helper Function
-- ============================================================================
create or replace function public.can_read_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.projects p
    where p.id = p_project_id
      and (
        p.visibility = 'public'
        or p.owner_id = auth.uid()
        or public.is_forum_admin(auth.uid())
      )
  );
$$;

revoke all on function public.can_read_project(uuid) from public;
grant execute on function public.can_read_project(uuid) to anon, authenticated;

-- ============================================================================
-- 3. Anti-Tamper & Count-Sync Triggers
-- ============================================================================
create or replace function public.guard_project_fields()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;

  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.forked_from_id := null;
      new.is_verified := false;
      new.last_verified_engine := null;
      new.stars_count := 0;
      new.forks_count := 0;
      new.comments_count := 0;
    elsif tg_op = 'UPDATE' then
      if new.owner_id is distinct from old.owner_id
         or new.forked_from_id is distinct from old.forked_from_id
         or new.stars_count is distinct from old.stars_count
         or new.forks_count is distinct from old.forks_count
         or new.comments_count is distinct from old.comments_count
         or new.is_verified is distinct from old.is_verified
         or new.last_verified_engine is distinct from old.last_verified_engine then
        raise exception 'protected_project_fields';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_project_fields on public.projects;
create trigger trg_guard_project_fields
  before insert or update on public.projects
  for each row
  execute function public.guard_project_fields();

create or replace function public.enforce_project_file_limit_and_touch()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_file_count integer;
begin
  if tg_op = 'INSERT' then
    select count(*)::integer into v_file_count
    from public.project_files pf
    where pf.project_id = new.project_id;

    if v_file_count >= 8 then
      raise exception 'project_files_limit_exceeded';
    end if;
  elsif tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists trg_project_files_before on public.project_files;
create trigger trg_project_files_before
  before insert or update on public.project_files
  for each row
  execute function public.enforce_project_file_limit_and_touch();

create or replace function public.touch_project_on_file_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    update public.projects
    set updated_at = now()
    where id = old.project_id;
    return old;
  end if;

  update public.projects
  set updated_at = now()
  where id = new.project_id;
  return new;
end;
$$;

drop trigger if exists trg_project_files_after on public.project_files;
create trigger trg_project_files_after
  after insert or update or delete on public.project_files
  for each row
  execute function public.touch_project_on_file_change();

create or replace function public.sync_project_comments_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.projects
    set comments_count = comments_count + 1
    where id = new.project_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.projects
    set comments_count = greatest(0, comments_count - 1)
    where id = old.project_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_project_comments_count on public.project_comments;
create trigger trg_sync_project_comments_count
  after insert or delete on public.project_comments
  for each row
  execute function public.sync_project_comments_count();

-- ============================================================================
-- 4. Strict Row Level Security (RLS)
-- ============================================================================
alter table public.projects enable row level security;
alter table public.project_files enable row level security;
alter table public.project_stars enable row level security;
alter table public.project_comments enable row level security;

-- projects policies
drop policy if exists "Read public or own projects" on public.projects;
create policy "Read public or own projects"
  on public.projects
  for select
  to anon, authenticated
  using (
    visibility = 'public'
    or owner_id = auth.uid()
    or public.is_forum_admin(auth.uid())
  );

drop policy if exists "Authenticated users create own projects" on public.projects;
create policy "Authenticated users create own projects"
  on public.projects
  for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "Owners or admins update projects" on public.projects;
create policy "Owners or admins update projects"
  on public.projects
  for update
  to authenticated
  using (auth.uid() = owner_id or public.is_forum_admin(auth.uid()))
  with check (auth.uid() = owner_id or public.is_forum_admin(auth.uid()));

drop policy if exists "Owners or admins delete projects" on public.projects;
create policy "Owners or admins delete projects"
  on public.projects
  for delete
  to authenticated
  using (auth.uid() = owner_id or public.is_forum_admin(auth.uid()));

-- project_files policies
drop policy if exists "Read files of accessible projects" on public.project_files;
create policy "Read files of accessible projects"
  on public.project_files
  for select
  to anon, authenticated
  using (public.can_read_project(project_id));

drop policy if exists "Owners or admins manage project files" on public.project_files;
create policy "Owners or admins manage project files"
  on public.project_files
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.projects p
      where p.id = project_id
        and (p.owner_id = auth.uid() or public.is_forum_admin(auth.uid()))
    )
  )
  with check (
    exists (
      select 1
      from public.projects p
      where p.id = project_id
        and (p.owner_id = auth.uid() or public.is_forum_admin(auth.uid()))
    )
  );

-- project_stars policies (read own stars; mutations strictly via toggle_project_star RPC)
drop policy if exists "Users read own project stars" on public.project_stars;
create policy "Users read own project stars"
  on public.project_stars
  for select
  to authenticated
  using (auth.uid() = user_id);

-- project_comments policies
drop policy if exists "Read comments of accessible projects" on public.project_comments;
create policy "Read comments of accessible projects"
  on public.project_comments
  for select
  to anon, authenticated
  using (public.can_read_project(project_id));

drop policy if exists "Authenticated users comment on accessible projects" on public.project_comments;
create policy "Authenticated users comment on accessible projects"
  on public.project_comments
  for insert
  to authenticated
  with check (
    auth.uid() = author_id
    and public.can_read_project(project_id)
  );

drop policy if exists "Authors update own project comments" on public.project_comments;
create policy "Authors update own project comments"
  on public.project_comments
  for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "Authors, project owners, or admins delete comments" on public.project_comments;
create policy "Authors, project owners, or admins delete comments"
  on public.project_comments
  for delete
  to authenticated
  using (
    auth.uid() = author_id
    or public.is_forum_admin(auth.uid())
    or exists (
      select 1
      from public.projects p
      where p.id = project_id
        and p.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 5. Atomic SECURITY DEFINER RPCs
-- ============================================================================

-- 5a. toggle_project_star: public projects (or own), atomic stars_count & +5 rep (zero XP!)
create or replace function public.toggle_project_star(p_project_id uuid)
returns table (
  starred boolean,
  stars_count integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_owner_id uuid;
  v_visibility text;
  v_deleted uuid;
  v_new_count integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  select p.owner_id, p.visibility
  into v_owner_id, v_visibility
  from public.projects p
  where p.id = p_project_id
  for update;

  if v_owner_id is null then
    raise exception 'project_not_found';
  end if;

  if v_visibility <> 'public'
     and v_owner_id <> v_user_id
     and not public.is_forum_admin(v_user_id) then
    raise exception 'project_not_found';
  end if;

  delete from public.project_stars ps
  where ps.user_id = v_user_id
    and ps.project_id = p_project_id
  returning ps.project_id into v_deleted;

  if v_deleted is not null then
    update public.projects p
    set stars_count = greatest(0, p.stars_count - 1)
    where p.id = p_project_id
    returning p.stars_count into v_new_count;

    if v_owner_id <> v_user_id then
      update public.profiles pr
      set reputation = greatest(0, pr.reputation - 5),
          updated_at = now()
      where pr.id = v_owner_id;
    end if;

    return query select false, v_new_count;
  else
    insert into public.project_stars (user_id, project_id)
    values (v_user_id, p_project_id);

    update public.projects p
    set stars_count = p.stars_count + 1
    where p.id = p_project_id
    returning p.stars_count into v_new_count;

    if v_owner_id <> v_user_id then
      update public.profiles pr
      set reputation = pr.reputation + 5,
          updated_at = now()
      where pr.id = v_owner_id;
    end if;

    return query select true, v_new_count;
  end if;
end;
$$;

revoke all on function public.toggle_project_star(uuid) from public;
grant execute on function public.toggle_project_star(uuid) to authenticated;

-- 5b. fork_project: atomically clones a public (or own) project + all files
create or replace function public.fork_project(p_source_project_id uuid)
returns table (
  id uuid,
  slug text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_source public.projects%rowtype;
  v_base_slug text;
  v_new_slug text;
  v_new_id uuid;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  select *
  into v_source
  from public.projects p
  where p.id = p_source_project_id
  for update;

  if v_source.id is null then
    raise exception 'project_not_found';
  end if;

  if v_source.visibility <> 'public'
     and v_source.owner_id <> v_user_id
     and not public.is_forum_admin(v_user_id) then
    raise exception 'project_not_found';
  end if;

  insert into public.profiles (id)
  values (v_user_id)
  on conflict (id) do nothing;

  v_base_slug := left(v_source.slug, 66);
  v_new_slug := v_base_slug || '-fork-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);

  insert into public.projects (
    owner_id,
    slug,
    title,
    summary,
    notes_md,
    visibility,
    tags,
    forked_from_id,
    is_verified,
    last_verified_engine,
    stars_count,
    forks_count,
    comments_count
  )
  values (
    v_user_id,
    v_new_slug,
    v_source.title,
    v_source.summary,
    v_source.notes_md,
    'public',
    v_source.tags,
    v_source.id,
    v_source.is_verified,
    v_source.last_verified_engine,
    0,
    0,
    0
  )
  returning projects.id into v_new_id;

  insert into public.project_files (project_id, name, content, order_index)
  select v_new_id, pf.name, pf.content, pf.order_index
  from public.project_files pf
  where pf.project_id = v_source.id
  order by pf.order_index asc, pf.name asc;

  update public.projects p
  set forks_count = p.forks_count + 1
  where p.id = v_source.id;

  return query select v_new_id, v_new_slug;
end;
$$;

revoke all on function public.fork_project(uuid) from public;
grant execute on function public.fork_project(uuid) to authenticated;

-- ============================================================================
-- 6. Extend get_forum_post_by_id with privacy-safe linked project metadata
-- ============================================================================
drop function if exists public.get_forum_post_by_id(uuid);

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
  linked_project_id uuid,
  linked_project_slug text,
  linked_project_title text,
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
    proj.id as linked_project_id,
    proj.slug as linked_project_slug,
    proj.title as linked_project_title,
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
  left join public.projects proj
    on proj.id = fp.linked_project_id
   and (
     proj.visibility = 'public'
     or proj.owner_id = auth.uid()
     or public.is_forum_admin(auth.uid())
   )
  where fp.id = p_post_id;
$$;

revoke all on function public.get_forum_post_by_id(uuid) from public;
grant execute on function public.get_forum_post_by_id(uuid) to anon, authenticated;

-- ============================================================================
-- 7. Seed 3 Official Verified Public Starter Projects (Pure Lean 4 Core)
-- ============================================================================
do $seed$
declare
  v_seed_owner uuid;
begin
  select p.id into v_seed_owner
  from public.profiles p
  order by (p.role = 'admin') desc, p.created_at asc
  limit 1;

  if v_seed_owner is not null then
    -- Project 1: Natural Numbers Arithmetic Toolkit
    insert into public.projects (
      id,
      owner_id,
      slug,
      title,
      summary,
      notes_md,
      visibility,
      tags,
      is_verified,
      last_verified_engine
    )
    values (
      '22222222-2222-4222-8222-222222222201',
      v_seed_owner,
      'nat-arithmetic-toolkit',
      'جعبهٔ ابزار حساب اعداد طبیعی با استقرا',
      'اثبات خاصیت جابه‌جایی جمع و بازآرایی سه‌جمله‌ای از اصول پایهٔ اعداد طبیعی با استقرا و omega.',
      E'# حساب اعداد طبیعی از صفر\n\nدر این پروژهٔ چندفایله، خاصیت جابه‌جایی جمع را بدون استفاده از `Nat.add_comm` و مستقیماً از طریق استقرای ریاضی اثبات می‌کنیم.\n\n## گزارهٔ اصلی\n\n$$\\forall a, b \\in \\mathbb{N}, \\quad a + b = b + a$$\n\n## ساختار فایل‌ها\n\n- `BaseLemmas.lean`: اثبات دو لم کمکی `zero_add_ind` و `succ_add_ind` با استقرا روی متغیر دوم.\n- `Main.lean`: ترکیب لم‌های پایه برای اثبات `add_comm_ind` و قضیهٔ کاربردی `triple_sum_swap`.\n\nبرای دیدن ارتباط میان قضایا، وارد زبانهٔ **گراف برهان** شوید.',
      'public',
      array['induction', 'number-theory', 'algebra']::text[],
      true,
      'lean4-kernel'
    )
    on conflict (id) do nothing;

    insert into public.project_files (id, project_id, name, content, order_index)
    values
      (
        '33333333-3333-4333-8333-333333333101',
        '22222222-2222-4222-8222-222222222201',
        'BaseLemmas.lean',
        E'theorem zero_add_ind (n : Nat) : 0 + n = n := by\n  induction n with\n  | zero => rfl\n  | succ k ih =>\n    rw [Nat.add_succ, ih]\n\ntheorem succ_add_ind (a b : Nat) : (a + 1) + b = (a + b) + 1 := by\n  induction b with\n  | zero => rfl\n  | succ k ih =>\n    rw [Nat.add_succ, ih, Nat.add_succ]',
        0
      ),
      (
        '33333333-3333-4333-8333-333333333102',
        '22222222-2222-4222-8222-222222222201',
        'Main.lean',
        E'theorem add_comm_ind (a b : Nat) : a + b = b + a := by\n  induction b with\n  | zero =>\n    rw [Nat.add_zero, zero_add_ind]\n  | succ k ih =>\n    rw [Nat.add_succ, ih, succ_add_ind]\n\ntheorem triple_sum_swap (a b c : Nat) : a + b + c = c + b + a := by\n  rw [add_comm_ind (a + b) c, add_comm_ind a b]\n  omega',
        1
      )
    on conflict (project_id, name) do nothing;

    -- Project 2: Propositional Logic Library (Rich Multi-Layer DAG)
    insert into public.projects (
      id,
      owner_id,
      slug,
      title,
      summary,
      notes_md,
      visibility,
      tags,
      is_verified,
      last_verified_engine
    )
    values (
      '22222222-2222-4222-8222-222222222202',
      v_seed_owner,
      'propositional-logic-lib',
      'کتابخانهٔ کوچک منطق گزاره‌ها',
      'مجموعه‌ای لایه‌به‌لایه از قوانین استنتاج، عکس نقیض، دِ مورگان و قضیهٔ ترکیبی logic_bridge.',
      E'# قوانین بنیادین منطق گزاره‌ها\n\nاین پروژه نشان می‌دهد چگونه می‌توان قضایای پیچیده‌تر منطقی را به‌شکل لایه‌به‌لایه از قواعد ساده ساخت.\n\n## قوانین کلیدی\n\n$$\\frac{P \\quad P \\to Q}{Q} \\qquad \\neg(P \\lor Q) \\implies (\\neg P \\land \\neg Q)$$\n\n- `Rules.lean`: قواعد پایه شامل `modus_ponens`، `modus_tollens`، `contrapositive` و `and_comm_thm`.\n- `Main.lean`: اثبات `iff_symm_thm`، `de_morgan_or` و ترکیب سه قضیه در `logic_bridge`.',
      'public',
      array['logic']::text[],
      true,
      'lean4-kernel'
    )
    on conflict (id) do nothing;

    insert into public.project_files (id, project_id, name, content, order_index)
    values
      (
        '33333333-3333-4333-8333-333333333201',
        '22222222-2222-4222-8222-222222222202',
        'Rules.lean',
        E'theorem modus_ponens (P Q : Prop) (hp : P) (hpq : P → Q) : Q := by\n  exact hpq hp\n\ntheorem modus_tollens (P Q : Prop) (hpq : P → Q) (hnq : ¬Q) : ¬P := by\n  intro hp\n  exact hnq (modus_ponens P Q hp hpq)\n\ntheorem contrapositive (P Q : Prop) (hpq : P → Q) : ¬Q → ¬P := by\n  intro hnq\n  exact modus_tollens P Q hpq hnq\n\ntheorem and_comm_thm (P Q : Prop) (h : P ∧ Q) : Q ∧ P := by\n  cases h with\n  | intro hp hq =>\n    exact ⟨hq, hp⟩',
        0
      ),
      (
        '33333333-3333-4333-8333-333333333202',
        '22222222-2222-4222-8222-222222222202',
        'Main.lean',
        E'theorem iff_symm_thm (P Q : Prop) (h : P ↔ Q) : Q ↔ P := by\n  cases h with\n  | intro mp mpr =>\n    exact ⟨mpr, mp⟩\n\ntheorem de_morgan_or (P Q : Prop) (h : ¬(P ∨ Q)) : ¬P ∧ ¬Q := by\n  constructor\n  · intro hp\n    exact h (Or.inl hp)\n  · intro hq\n    exact h (Or.inr hq)\n\ntheorem logic_bridge (P Q R : Prop) (h : ¬(P ∨ Q)) (hrq : R → Q) : ¬R ∧ ¬P := by\n  have both := de_morgan_or P Q h\n  have hnr : ¬R := contrapositive R Q hrq both.2\n  exact and_comm_thm (¬P) (¬R) ⟨both.1, hnr⟩',
        1
      )
    on conflict (project_id, name) do nothing;

    -- Project 3: Inductive Even Predicate & Parity
    insert into public.projects (
      id,
      owner_id,
      slug,
      title,
      summary,
      notes_md,
      visibility,
      tags,
      is_verified,
      last_verified_engine
    )
    values (
      '22222222-2222-4222-8222-222222222203',
      v_seed_owner,
      'even-odd-parity',
      'زوج‌بودن اعداد با گزارهٔ استقرایی',
      'تعریف استقرایی IsEven و اثبات بسته بودن جمع دو عدد زوج و زوج‌بودن دو برابر هر عدد طبیعی.',
      E'# تعریف استقرایی اعداد زوج\n\nبه‌جای تعریف جبری، در این پروژه اعداد زوج را با یک گزارهٔ استقرایی (`inductive`) مدل می‌کنیم:\n\n$$\\text{IsEven}(0), \\qquad \\text{IsEven}(n) \\implies \\text{IsEven}(n + 2)$$\n\n## قضایای اثبات‌شده\n\n- `even_two` و `even_four`: ساخت گواهی مستقیم برای اعداد ثابت.\n- `even_add_even`: اگر $a$ و $b$ زوج باشند، آنگاه $a + b$ نیز زوج است.\n- `even_double`: برای هر $n \\in \\mathbb{N}$، مقدار `double n = n + n` زوج است.',
      'public',
      array['number-theory', 'induction']::text[],
      true,
      'lean4-kernel'
    )
    on conflict (id) do nothing;

    insert into public.project_files (id, project_id, name, content, order_index)
    values
      (
        '33333333-3333-4333-8333-333333333301',
        '22222222-2222-4222-8222-222222222203',
        'Defs.lean',
        E'inductive IsEven : Nat → Prop where\n  | zero : IsEven 0\n  | add_two {n : Nat} : IsEven n → IsEven (n + 2)\n\ndef double (n : Nat) : Nat := n + n',
        0
      ),
      (
        '33333333-3333-4333-8333-333333333302',
        '22222222-2222-4222-8222-222222222203',
        'Main.lean',
        E'theorem even_two : IsEven 2 := by\n  exact IsEven.add_two IsEven.zero\n\ntheorem even_four : IsEven 4 := by\n  exact IsEven.add_two even_two\n\ntheorem even_add_even {a b : Nat} (ha : IsEven a) (hb : IsEven b) :\n    IsEven (a + b) := by\n  induction ha with\n  | zero =>\n    rw [Nat.zero_add]\n    exact hb\n  | add_two _ ih =>\n    rw [Nat.add_right_comm]\n    exact IsEven.add_two ih\n\ntheorem even_double (n : Nat) : IsEven (double n) := by\n  unfold double\n  induction n with\n  | zero =>\n    exact IsEven.zero\n  | succ k ih =>\n    have hstep : (k + 1) + (k + 1) = (k + k) + 2 := by omega\n    rw [hstep]\n    exact IsEven.add_two ih',
        1
      )
    on conflict (project_id, name) do nothing;
  end if;
end;
$seed$;

commit;
