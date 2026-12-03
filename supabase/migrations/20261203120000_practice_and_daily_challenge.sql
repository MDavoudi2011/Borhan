-- Phase 7: Daily Challenges, Practice Exercise Bank, Completions, Strict RLS & Atomic XP RPCs

-- 1. Tables
create table if not exists public.daily_challenges (
  id uuid primary key default gen_random_uuid(),
  challenge_date date unique not null,
  title text not null,
  summary text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  xp_reward integer not null default 50 check (xp_reward > 0),
  steps jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.practice_exercises (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  summary text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  tactics text[] not null default '{}',
  xp_reward integer not null default 20 check (xp_reward > 0),
  steps jsonb not null,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_challenge_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id uuid not null references public.daily_challenges(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, challenge_id)
);

create table if not exists public.practice_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id uuid not null references public.practice_exercises(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, exercise_id)
);

create index if not exists idx_daily_challenges_date
  on public.daily_challenges (challenge_date desc);

create index if not exists idx_practice_exercises_published
  on public.practice_exercises (is_published, difficulty, created_at desc);

-- 2. Strict Row Level Security (RLS)
alter table public.daily_challenges enable row level security;
alter table public.practice_exercises enable row level security;
alter table public.daily_challenge_completions enable row level security;
alter table public.practice_completions enable row level security;

drop policy if exists "Public can read daily challenges up to today" on public.daily_challenges;
create policy "Public can read daily challenges up to today"
  on public.daily_challenges
  for select
  to anon, authenticated
  using (challenge_date <= (now() at time zone 'Asia/Tehran')::date);

drop policy if exists "Public can read published practice exercises" on public.practice_exercises;
create policy "Public can read published practice exercises"
  on public.practice_exercises
  for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "Users can view own daily completions" on public.daily_challenge_completions;
create policy "Users can view own daily completions"
  on public.daily_challenge_completions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own daily completions" on public.daily_challenge_completions;
create policy "Users can insert own daily completions"
  on public.daily_challenge_completions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can view own practice completions" on public.practice_completions;
create policy "Users can view own practice completions"
  on public.practice_completions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own practice completions" on public.practice_completions;
create policy "Users can insert own practice completions"
  on public.practice_completions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- 3. Atomic Idempotent Completion RPCs
create or replace function public.complete_daily_challenge(p_challenge_id uuid)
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
  v_inserted_id uuid;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  select dc.xp_reward into v_xp
  from public.daily_challenges dc
  where dc.id = p_challenge_id
    and dc.challenge_date <= v_today;

  if v_xp is null then
    raise exception 'challenge_not_found';
  end if;

  insert into public.daily_challenge_completions (user_id, challenge_id)
  values (v_user_id, p_challenge_id)
  on conflict (user_id, challenge_id) do nothing
  returning challenge_id into v_inserted_id;

  if v_inserted_id is null then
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

create or replace function public.complete_practice_exercise(p_exercise_id uuid)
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
  v_inserted_id uuid;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  select pe.xp_reward into v_xp
  from public.practice_exercises pe
  where pe.id = p_exercise_id
    and pe.is_published = true;

  if v_xp is null then
    raise exception 'exercise_not_found';
  end if;

  insert into public.practice_completions (user_id, exercise_id)
  values (v_user_id, p_exercise_id)
  on conflict (user_id, exercise_id) do nothing
  returning exercise_id into v_inserted_id;

  if v_inserted_id is null then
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

revoke all on function public.complete_daily_challenge(uuid) from public;
grant execute on function public.complete_daily_challenge(uuid) to authenticated;

revoke all on function public.complete_practice_exercise(uuid) from public;
grant execute on function public.complete_practice_exercise(uuid) to authenticated;

-- 4. Seed Initial Daily Challenge (Today Tehran Date)
insert into public.daily_challenges (challenge_date, title, summary, difficulty, xp_reward, steps)
values (
  (now() at time zone 'Asia/Tehran')::date,
  'زنجیرهٔ تساوی و حذف صفر',
  'ساده‌سازی جمع با صفر و بستن زنجیرهٔ تساوی با بازنویسی دقیق.',
  'medium',
  50,
  $json$[
    {
      "id": "dc-seed-s1",
      "type": "tactic-select",
      "title": "حذف صفر از سمت چپ جمع",
      "prompt": "برای تبدیل هدف `⊢ 0 + a = c` به `⊢ a = c` کدام دستور را باید اجرا کرد؟",
      "proofTitle": "گام اول: ساده‌سازی 0 + a",
      "initialProofState": {
        "hypotheses": [
          { "name": "a b c", "type": "Nat" },
          { "name": "h1", "type": "a = b" },
          { "name": "h2", "type": "c = b" }
        ],
        "goal": "0 + a = c",
        "codeLines": [
          "theorem zero_chain (a b c : Nat) (h1 : a = b) (h2 : c = b) : 0 + a = c := by",
          "  sorry"
        ],
        "activeLine": 2
      },
      "nextProofState": {
        "hypotheses": [
          { "name": "a b c", "type": "Nat" },
          { "name": "h1", "type": "a = b" },
          { "name": "h2", "type": "c = b" }
        ],
        "goal": "a = c",
        "codeLines": [
          "theorem zero_chain (a b c : Nat) (h1 : a = b) (h2 : c = b) : 0 + a = c := by",
          "  rw [Nat.zero_add]"
        ],
        "activeLine": 2
      },
      "options": [
        {
          "id": "opt-zero-add",
          "label": "rw [Nat.zero_add]",
          "feedbackFa": "درست است؛ لم `Nat.zero_add` عبارت `0 + a` را به `a` ساده می‌کند."
        },
        {
          "id": "opt-add-zero",
          "label": "rw [Nat.add_zero]",
          "feedbackFa": "`Nat.add_zero` برای الگوی `a + 0` است، اما اینجا صفر در سمت چپ جمع قرار دارد."
        },
        {
          "id": "opt-rfl",
          "label": "rfl",
          "feedbackFa": "دو طرف تساوی یکسان نیستند؛ ابتدا باید صفر را حذف کنیم."
        }
      ],
      "correctOptionId": "opt-zero-add",
      "hint": "صفر در سمت چپ جمع (`0 + a`) است؛ لم متناظر با `zero_add` را انتخاب کنید."
    },
    {
      "id": "dc-seed-s2",
      "type": "goal-predict",
      "title": "پیش‌بینی هدف پس از rw [h1]",
      "prompt": "پس از اجرای `rw [h1]` روی هدف `⊢ a = c`، هدف بعدی کدام است؟",
      "proofTitle": "گام دوم: جایگذاری با h1",
      "appliedTactic": "rw [h1]",
      "initialProofState": {
        "hypotheses": [
          { "name": "a b c", "type": "Nat" },
          { "name": "h1", "type": "a = b" },
          { "name": "h2", "type": "c = b" }
        ],
        "goal": "a = c",
        "codeLines": [
          "theorem zero_chain (a b c : Nat) (h1 : a = b) (h2 : c = b) : 0 + a = c := by",
          "  rw [Nat.zero_add]",
          "  rw [h1]"
        ],
        "activeLine": 3
      },
      "nextProofState": {
        "hypotheses": [
          { "name": "a b c", "type": "Nat" },
          { "name": "h1", "type": "a = b" },
          { "name": "h2", "type": "c = b" }
        ],
        "goal": "b = c",
        "codeLines": [
          "theorem zero_chain (a b c : Nat) (h1 : a = b) (h2 : c = b) : 0 + a = c := by",
          "  rw [Nat.zero_add]",
          "  rw [h1]"
        ],
        "activeLine": 3
      },
      "options": [
        {
          "id": "opt-b-eq-c",
          "label": "⊢ b = c",
          "feedbackFa": "دقیقاً؛ `rw [h1]` مقدار `a` را در هدف با `b` جایگزین می‌کند."
        },
        {
          "id": "opt-a-eq-b",
          "label": "⊢ a = b",
          "feedbackFa": "`h1` مقدار `c` را تغییر نمی‌دهد؛ تنها `a` به `b` تبدیل می‌شود."
        },
        {
          "id": "opt-b-eq-b",
          "label": "⊢ b = b",
          "feedbackFa": "هنوز از `h2` استفاده نکرده‌ایم، پس `c` در سمت راست باقی می‌ماند."
        }
      ],
      "correctOptionId": "opt-b-eq-c",
      "hint": "فرض `h1 : a = b` مقدار `a` را به `b` تبدیل می‌کند."
    },
    {
      "id": "dc-seed-s3",
      "type": "fill-blank",
      "title": "بستن نهایی اثبات",
      "prompt": "هدف اکنون `⊢ b = c` و فرض `h2 : c = b` در دسترس است. جای خالی را کامل کنید.",
      "proofTitle": "گام سوم: تکمیل برهان",
      "templatePrefix": "rw [",
      "templateSuffix": "]",
      "initialProofState": {
        "hypotheses": [
          { "name": "a b c", "type": "Nat" },
          { "name": "h1", "type": "a = b" },
          { "name": "h2", "type": "c = b" }
        ],
        "goal": "b = c",
        "codeLines": [
          "theorem zero_chain (a b c : Nat) (h1 : a = b) (h2 : c = b) : 0 + a = c := by",
          "  rw [Nat.zero_add]",
          "  rw [h1]",
          "  rw [___]"
        ],
        "activeLine": 4
      },
      "nextProofState": {
        "hypotheses": [
          { "name": "a b c", "type": "Nat" },
          { "name": "h1", "type": "a = b" },
          { "name": "h2", "type": "c = b" }
        ],
        "goal": "b = b",
        "codeLines": [
          "theorem zero_chain (a b c : Nat) (h1 : a = b) (h2 : c = b) : 0 + a = c := by",
          "  rw [Nat.zero_add]",
          "  rw [h1]",
          "  rw [h2]"
        ],
        "activeLine": 4,
        "accomplished": true
      },
      "options": [
        {
          "id": "opt-h2",
          "label": "h2",
          "feedbackFa": "آفرین؛ `rw [h2]` مقدار `c` را به `b` تبدیل کرده و تساوی `b = b` را می‌بندد."
        },
        {
          "id": "opt-h1",
          "label": "h1",
          "feedbackFa": "`a` در هدف `b = c` وجود ندارد و `rw [h1]` تطابقی نمی‌یابد."
        },
        {
          "id": "opt-rfl",
          "label": "rfl",
          "feedbackFa": "`rfl` یک تاکتیک مستقل است و داخل `rw [...]` قرار نمی‌گیرد."
        },
        {
          "id": "opt-add-zero",
          "label": "Nat.add_zero",
          "feedbackFa": "در هدف فعلی عمل جمع با صفر وجود ندارد."
        }
      ],
      "correctOptionId": "opt-h2",
      "hint": "کدام فرض تساوی میان `c` و `b` را بیان می‌کند؟"
    }
  ]$json$::jsonb
)
on conflict (challenge_date) do nothing;

-- 5. Seed Initial Practice Exercises (1 easy, 1 medium, 1 hard)
insert into public.practice_exercises (slug, title, summary, difficulty, tactics, xp_reward, steps, is_published)
values
(
  'equality-rewrite-warmup',
  'بازنویسی دوگانهٔ تساوی',
  'جایگذاری پی‌درپی دو فرض `h1` و `h2` در یک تساوی جمع.',
  'easy',
  array['rw', 'rfl'],
  20,
  $json$[
    {
      "id": "ex1-s1",
      "type": "tactic-select",
      "title": "جایگذاری جملهٔ اول جمع",
      "prompt": "برای تبدیل `a` به `b` در هدف `⊢ a + c = b + d` کدام دستور را اجرا می‌کنید؟",
      "proofTitle": "بازنویسی سمت چپ با h1",
      "initialProofState": {
        "hypotheses": [
          { "name": "a b c d", "type": "Nat" },
          { "name": "h1", "type": "a = b" },
          { "name": "h2", "type": "c = d" }
        ],
        "goal": "a + c = b + d",
        "codeLines": [
          "theorem add_eq_add (a b c d : Nat) (h1 : a = b) (h2 : c = d) : a + c = b + d := by",
          "  sorry"
        ],
        "activeLine": 2
      },
      "nextProofState": {
        "hypotheses": [
          { "name": "a b c d", "type": "Nat" },
          { "name": "h1", "type": "a = b" },
          { "name": "h2", "type": "c = d" }
        ],
        "goal": "b + c = b + d",
        "codeLines": [
          "theorem add_eq_add (a b c d : Nat) (h1 : a = b) (h2 : c = d) : a + c = b + d := by",
          "  rw [h1]"
        ],
        "activeLine": 2
      },
      "options": [
        {
          "id": "opt-rw-h1",
          "label": "rw [h1]",
          "feedbackFa": "درست است؛ `rw [h1]` متغیر `a` را به `b` تبدیل می‌کند."
        },
        {
          "id": "opt-rfl",
          "label": "rfl",
          "feedbackFa": "دو طرف تساوی هنوز یکسان نشده‌اند و `rfl` نمی‌تواند آن‌ها را ببندد."
        },
        {
          "id": "opt-intro",
          "label": "intro h1",
          "feedbackFa": "هدف استلزام نیست و فرض `h1` از قبل در محیط اثبات وجود دارد."
        }
      ],
      "correctOptionId": "opt-rw-h1",
      "hint": "از فرض `h1 : a = b` برای بازنویسی هدف استفاده کنید."
    },
    {
      "id": "ex1-s2",
      "type": "fill-blank",
      "title": "تکمیل جایگذاری دوم",
      "prompt": "هدف اکنون `⊢ b + c = b + d` است. با کدام فرض اثبات کامل می‌شود؟",
      "proofTitle": "بستن تساوی با h2",
      "templatePrefix": "rw [",
      "templateSuffix": "]",
      "initialProofState": {
        "hypotheses": [
          { "name": "a b c d", "type": "Nat" },
          { "name": "h1", "type": "a = b" },
          { "name": "h2", "type": "c = d" }
        ],
        "goal": "b + c = b + d",
        "codeLines": [
          "theorem add_eq_add (a b c d : Nat) (h1 : a = b) (h2 : c = d) : a + c = b + d := by",
          "  rw [h1]",
          "  rw [___]"
        ],
        "activeLine": 3
      },
      "nextProofState": {
        "hypotheses": [
          { "name": "a b c d", "type": "Nat" },
          { "name": "h1", "type": "a = b" },
          { "name": "h2", "type": "c = d" }
        ],
        "goal": "b + d = b + d",
        "codeLines": [
          "theorem add_eq_add (a b c d : Nat) (h1 : a = b) (h2 : c = d) : a + c = b + d := by",
          "  rw [h1]",
          "  rw [h2]"
        ],
        "activeLine": 3,
        "accomplished": true
      },
      "options": [
        {
          "id": "opt-h2",
          "label": "h2",
          "feedbackFa": "عالی؛ `rw [h2]` مقدار `c` را با `d` جایگزین کرده و هدف را می‌بندد."
        },
        {
          "id": "opt-h1",
          "label": "h1",
          "feedbackFa": "`a` دیگر در هدف حضور ندارد."
        },
        {
          "id": "opt-d",
          "label": "d",
          "feedbackFa": "`d` یک عدد طبیعی است، نه فرض تساوی."
        }
      ],
      "correctOptionId": "opt-h2",
      "hint": "کدام فرض تساوی `c = d` را بیان می‌کند؟"
    }
  ]$json$::jsonb,
  true
),
(
  'implication-chain',
  'ترکیب دو استلزام',
  'رسیدن از `P` به `R` با معرفی فرض و ترکیب توابع استلزام.',
  'medium',
  array['intro', 'exact'],
  30,
  $json$[
    {
      "id": "ex2-s1",
      "type": "tactic-select",
      "title": "ورود فرض P به محیط اثبات",
      "prompt": "هدف یک استلزام به‌شکل `⊢ P → R` است. اولین قدم برای اثبات آن چیست؟",
      "proofTitle": "شکستن استلزام با intro",
      "initialProofState": {
        "hypotheses": [
          { "name": "P Q R", "type": "Prop" },
          { "name": "h1", "type": "P → Q" },
          { "name": "h2", "type": "Q → R" }
        ],
        "goal": "P → R",
        "codeLines": [
          "theorem imp_trans (P Q R : Prop) (h1 : P → Q) (h2 : Q → R) : P → R := by",
          "  sorry"
        ],
        "activeLine": 2
      },
      "nextProofState": {
        "hypotheses": [
          { "name": "P Q R", "type": "Prop" },
          { "name": "h1", "type": "P → Q" },
          { "name": "h2", "type": "Q → R" },
          { "name": "hp", "type": "P" }
        ],
        "goal": "R",
        "codeLines": [
          "theorem imp_trans (P Q R : Prop) (h1 : P → Q) (h2 : Q → R) : P → R := by",
          "  intro hp"
        ],
        "activeLine": 2
      },
      "options": [
        {
          "id": "opt-intro-hp",
          "label": "intro hp",
          "feedbackFa": "درست است؛ `intro hp` فرض `hp : P` را اضافه کرده و هدف را به `R` تبدیل می‌کند."
        },
        {
          "id": "opt-exact-h2",
          "label": "exact h2",
          "feedbackFa": "نوع `h2` برابر `Q → R` است، اما هدف فعلی `P → R` است."
        },
        {
          "id": "opt-rfl",
          "label": "rfl",
          "feedbackFa": "`rfl` تنها برای بستن تساوی (`=`) کاربرد دارد."
        }
      ],
      "correctOptionId": "opt-intro-hp",
      "hint": "برای وارد کردن بخش اول استلزام از تاکتیک `intro` استفاده کنید."
    },
    {
      "id": "ex2-s2",
      "type": "fill-blank",
      "title": "اعمال زنجیره‌ای دو استلزام",
      "prompt": "اکنون `hp : P` را داریم و هدف `⊢ R` است. چگونه از `h1` و `h2` گواهی برای `R` می‌سازیم؟",
      "proofTitle": "ترکیب h1 و h2 با exact",
      "templatePrefix": "exact ",
      "templateSuffix": "",
      "initialProofState": {
        "hypotheses": [
          { "name": "P Q R", "type": "Prop" },
          { "name": "h1", "type": "P → Q" },
          { "name": "h2", "type": "Q → R" },
          { "name": "hp", "type": "P" }
        ],
        "goal": "R",
        "codeLines": [
          "theorem imp_trans (P Q R : Prop) (h1 : P → Q) (h2 : Q → R) : P → R := by",
          "  intro hp",
          "  exact ___"
        ],
        "activeLine": 3
      },
      "nextProofState": {
        "hypotheses": [
          { "name": "P Q R", "type": "Prop" },
          { "name": "h1", "type": "P → Q" },
          { "name": "h2", "type": "Q → R" },
          { "name": "hp", "type": "P" }
        ],
        "goal": "R",
        "codeLines": [
          "theorem imp_trans (P Q R : Prop) (h1 : P → Q) (h2 : Q → R) : P → R := by",
          "  intro hp",
          "  exact h2 (h1 hp)"
        ],
        "activeLine": 3,
        "accomplished": true
      },
      "options": [
        {
          "id": "opt-h2-h1-hp",
          "label": "h2 (h1 hp)",
          "feedbackFa": "آفرین؛ `h1 hp` گواهی از نوع `Q` می‌سازد و `h2` آن را به گواهی `R` تبدیل می‌کند."
        },
        {
          "id": "opt-h1-h2-hp",
          "label": "h1 (h2 hp)",
          "feedbackFa": "`h2` ورودی از نوع `Q` می‌خواهد و نمی‌توان `hp : P` را مستقیم به آن داد."
        },
        {
          "id": "opt-h2-hp",
          "label": "h2 hp",
          "feedbackFa": "نوع `hp` برابر `P` است، اما `h2` نیازمند `Q` است."
        },
        {
          "id": "opt-h1-hp",
          "label": "h1 hp",
          "feedbackFa": "`h1 hp` از نوع `Q` است و هنوز به هدف `R` نرسیده‌ایم."
        }
      ],
      "correctOptionId": "opt-h2-h1-hp",
      "hint": "ابتدا با `h1 hp` به `Q` برسید و سپس نتیجه را به `h2` بدهید."
    }
  ]$json$::jsonb,
  true
),
(
  'nat-add-comm-assoc',
  'جابه‌جایی و شرکت‌پذیری جمع',
  'اثبات `(a + b) + c = (a + c) + b` با ترکیب `Nat.add_assoc` و `Nat.add_comm`.',
  'hard',
  array['rw', 'Nat.add_assoc', 'Nat.add_comm'],
  40,
  $json$[
    {
      "id": "ex3-s1",
      "type": "tactic-select",
      "title": "جابه‌جایی پرانتز با شرکت‌پذیری",
      "prompt": "برای کنار هم قرار دادن `b` و `c` در سمت چپ هدف `⊢ (a + b) + c = (a + c) + b` چه دستوری می‌نویسید؟",
      "proofTitle": "گام اول: بازچینی پرانتز",
      "initialProofState": {
        "hypotheses": [{ "name": "a b c", "type": "Nat" }],
        "goal": "(a + b) + c = (a + c) + b",
        "codeLines": [
          "theorem add_right_comm_ex (a b c : Nat) : (a + b) + c = (a + c) + b := by",
          "  sorry"
        ],
        "activeLine": 2
      },
      "nextProofState": {
        "hypotheses": [{ "name": "a b c", "type": "Nat" }],
        "goal": "a + (b + c) = (a + c) + b",
        "codeLines": [
          "theorem add_right_comm_ex (a b c : Nat) : (a + b) + c = (a + c) + b := by",
          "  rw [Nat.add_assoc]"
        ],
        "activeLine": 2
      },
      "options": [
        {
          "id": "opt-assoc",
          "label": "rw [Nat.add_assoc]",
          "feedbackFa": "درست است؛ `(a + b) + c` به `a + (b + c)` تبدیل شد تا بتوانیم جای `b` و `c` را عوض کنیم."
        },
        {
          "id": "opt-zero-add",
          "label": "rw [Nat.zero_add]",
          "feedbackFa": "هیچ صفری در این تساوی وجود ندارد."
        },
        {
          "id": "opt-rfl",
          "label": "rfl",
          "feedbackFa": "این تساوی به‌طور تعریفی یکسان نیست و نیازمند لم‌های جمع است."
        }
      ],
      "correctOptionId": "opt-assoc",
      "hint": "لم `Nat.add_assoc` عبارت `(a + b) + c` را به `a + (b + c)` تبدیل می‌کند."
    },
    {
      "id": "ex3-s2",
      "type": "goal-predict",
      "title": "پیش‌بینی هدف پس از جابه‌جایی b و c",
      "prompt": "پس از اجرای `rw [Nat.add_comm b c]` روی هدف فعلی، تساوی جدید کدام است؟",
      "proofTitle": "گام دوم: جابه‌جایی b + c",
      "appliedTactic": "rw [Nat.add_comm b c]",
      "initialProofState": {
        "hypotheses": [{ "name": "a b c", "type": "Nat" }],
        "goal": "a + (b + c) = (a + c) + b",
        "codeLines": [
          "theorem add_right_comm_ex (a b c : Nat) : (a + b) + c = (a + c) + b := by",
          "  rw [Nat.add_assoc]",
          "  rw [Nat.add_comm b c]"
        ],
        "activeLine": 3
      },
      "nextProofState": {
        "hypotheses": [{ "name": "a b c", "type": "Nat" }],
        "goal": "a + (c + b) = (a + c) + b",
        "codeLines": [
          "theorem add_right_comm_ex (a b c : Nat) : (a + b) + c = (a + c) + b := by",
          "  rw [Nat.add_assoc]",
          "  rw [Nat.add_comm b c]"
        ],
        "activeLine": 3
      },
      "options": [
        {
          "id": "opt-a-cb",
          "label": "⊢ a + (c + b) = (a + c) + b",
          "feedbackFa": "دقیقاً؛ تنها زیرعبارت `b + c` به `c + b` تبدیل می‌شود."
        },
        {
          "id": "opt-bc-a",
          "label": "⊢ (b + c) + a = (a + c) + b",
          "feedbackFa": "`Nat.add_comm b c` فقط روی `b + c` اثر می‌گذارد و جای `a` را عوض نمی‌کند."
        },
        {
          "id": "opt-ac-b",
          "label": "⊢ (a + c) + b = (a + c) + b",
          "feedbackFa": "هنوز پرانتز را به حالت اول برنگردانده‌ایم."
        }
      ],
      "correctOptionId": "opt-a-cb",
      "hint": "تنها جای `b` و `c` داخل پرانتز `b + c` عوض می‌شود."
    },
    {
      "id": "ex3-s3",
      "type": "fill-blank",
      "title": "برگرداندن پرانتز و بستن اثبات",
      "prompt": "برای تبدیل `a + (c + b)` به `(a + c) + b` و بستن تساوی، جای خالی را کامل کنید.",
      "proofTitle": "گام سوم: کاربرد معکوس شرکت‌پذیری",
      "templatePrefix": "rw [",
      "templateSuffix": "]",
      "initialProofState": {
        "hypotheses": [{ "name": "a b c", "type": "Nat" }],
        "goal": "a + (c + b) = (a + c) + b",
        "codeLines": [
          "theorem add_right_comm_ex (a b c : Nat) : (a + b) + c = (a + c) + b := by",
          "  rw [Nat.add_assoc]",
          "  rw [Nat.add_comm b c]",
          "  rw [___]"
        ],
        "activeLine": 4
      },
      "nextProofState": {
        "hypotheses": [{ "name": "a b c", "type": "Nat" }],
        "goal": "(a + c) + b = (a + c) + b",
        "codeLines": [
          "theorem add_right_comm_ex (a b c : Nat) : (a + b) + c = (a + c) + b := by",
          "  rw [Nat.add_assoc]",
          "  rw [Nat.add_comm b c]",
          "  rw [← Nat.add_assoc]"
        ],
        "activeLine": 4,
        "accomplished": true
      },
      "options": [
        {
          "id": "opt-rev-assoc",
          "label": "← Nat.add_assoc",
          "feedbackFa": "فوق‌العاده؛ جهت معکوس `Nat.add_assoc` عبارت `a + (c + b)` را به `(a + c) + b` تبدیل کرده و اثبات را می‌بندد."
        },
        {
          "id": "opt-fwd-assoc",
          "label": "Nat.add_assoc",
          "feedbackFa": "جهت مستقیم `Nat.add_assoc` سمت راست را باز می‌کند؛ اینجا می‌خواهیم پرانتز سمت چپ را به حالت `(a + c) + b` برگردانیم."
        },
        {
          "id": "opt-comm",
          "label": "Nat.add_comm",
          "feedbackFa": "`Nat.add_comm` ترتیب جملات را عوض می‌کند و پرانتز را تغییر نمی‌دهد."
        }
      ],
      "correctOptionId": "opt-rev-assoc",
      "hint": "برای رفتن از `a + (c + b)` به `(a + c) + b` از جهت معکوس (`←`) شرکت‌پذیری استفاده کنید."
    }
  ]$json$::jsonb,
  true
)
on conflict (slug) do nothing;

