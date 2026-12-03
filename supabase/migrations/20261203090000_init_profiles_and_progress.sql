-- Phase 5 MVP Schema: User Profiles & Lesson Completions with Strict RLS

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  xp integer not null default 0 check (xp >= 0),
  streak integer not null default 0 check (streak >= 0),
  last_active_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lesson_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_slug text not null,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_slug)
);

-- Keep updated_at current on profile updates
create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_profiles_updated_at();

-- Automatically provision a profile row on auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  derived_name text;
begin
  derived_name := nullif(
    trim(
      coalesce(
        new.raw_user_meta_data ->> 'full_name',
        new.raw_user_meta_data ->> 'display_name',
        new.raw_user_meta_data ->> 'name',
        split_part(coalesce(new.email, ''), '@', 1)
      )
    ),
    ''
  );

  insert into public.profiles (id, display_name)
  values (new.id, derived_name)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Strict Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.lesson_completions enable row level security;

-- profiles policies: authenticated users can SELECT, INSERT, UPDATE only their own row
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- lesson_completions policies: authenticated users can SELECT, INSERT, UPDATE only their own rows
drop policy if exists "Users can view own lesson completions" on public.lesson_completions;
create policy "Users can view own lesson completions"
  on public.lesson_completions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own lesson completions" on public.lesson_completions;
create policy "Users can insert own lesson completions"
  on public.lesson_completions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own lesson completions" on public.lesson_completions;
create policy "Users can update own lesson completions"
  on public.lesson_completions
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

