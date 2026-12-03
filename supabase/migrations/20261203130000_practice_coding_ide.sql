-- Phase 7.5: Transform Practice & Daily Challenges into Real Lean 4 Coding Problems

-- 1. Add real coding columns & make legacy steps nullable
alter table public.daily_challenges
  add column if not exists statement text not null default '',
  add column if not exists starter_code text not null default '',
  add column if not exists solution_code text not null default '',
  alter column steps drop not null;

alter table public.practice_exercises
  add column if not exists statement text not null default '',
  add column if not exists starter_code text not null default '',
  add column if not exists solution_code text not null default '',
  alter column steps drop not null;

-- 2. Replace today's seeded daily challenge with a real Lean 4 coding problem
insert into public.daily_challenges (
  challenge_date,
  title,
  summary,
  statement,
  difficulty,
  xp_reward,
  starter_code,
  solution_code,
  steps
)
values (
  (now() at time zone 'Asia/Tehran')::date,
  'حذف صفر و قرینگی تساوی',
  'ساده‌سازی `0 + a` و بستن تساوی با فرض معکوس `h : b = a`.',
  'فرض کنید دو عدد طبیعی `a` و `b` داده شده‌اند و می‌دانیم `h : b = a` برقرار است. ثابت کنید `0 + a = b`.',
  'medium',
  50,
  E'theorem daily_zero_symm (a b : Nat) (h : b = a) : 0 + a = b := by\n  sorry',
  E'theorem daily_zero_symm (a b : Nat) (h : b = a) : 0 + a = b := by\n  rw [Nat.zero_add]\n  rw [h]',
  null
)
on conflict (challenge_date) do update
  set title = excluded.title,
      summary = excluded.summary,
      statement = excluded.statement,
      difficulty = excluded.difficulty,
      xp_reward = excluded.xp_reward,
      starter_code = excluded.starter_code,
      solution_code = excluded.solution_code,
      steps = null;

-- 3. Replace old multiple-choice seeded exercises with 3 real Lean 4 coding exercises
delete from public.practice_exercises
where slug in ('equality-rewrite-warmup', 'implication-chain', 'nat-add-comm-assoc');

insert into public.practice_exercises (
  slug,
  title,
  summary,
  statement,
  difficulty,
  tactics,
  xp_reward,
  starter_code,
  solution_code,
  steps,
  is_published
)
values
(
  'double-rewrite-sum',
  'بازنویسی دوگانهٔ جمع',
  'جایگذاری دو فرض `h1 : a = b` و `h2 : c = d` برای اثبات تساوی دو جمع.',
  'با فرض آنکه برای چهار عدد طبیعی `a, b, c, d` داشته باشیم `h1 : a = b` و `h2 : c = d`، ثابت کنید `a + c = b + d`.',
  'easy',
  array['rw', 'rfl'],
  20,
  E'theorem add_eq_add (a b c d : Nat) (h1 : a = b) (h2 : c = d) : a + c = b + d := by\n  sorry',
  E'theorem add_eq_add (a b c d : Nat) (h1 : a = b) (h2 : c = d) : a + c = b + d := by\n  rw [h1, h2]',
  null,
  true
),
(
  'conjunction-comm-logic',
  'جابه‌جایی عطف منطقی',
  'اثبات `P ∧ Q → Q ∧ P` با شکستن فرض و ساختن ترکیب جدید.',
  'برای هر دو گزارهٔ منطقی `P` و `Q` ثابت کنید اگر `P ∧ Q` برقرار باشد، آنگاه `Q ∧ P` نیز نتیجه می‌شود.',
  'medium',
  array['intro', 'rcases', 'constructor', 'exact'],
  30,
  E'theorem and_comm_ex (P Q : Prop) : P ∧ Q → Q ∧ P := by\n  sorry',
  E'theorem and_comm_ex (P Q : Prop) : P ∧ Q → Q ∧ P := by\n  intro h\n  rcases h with ⟨hp, hq⟩\n  constructor\n  exact hq\n  exact hp',
  null,
  true
),
(
  'nat-add-right-comm',
  'جابه‌جایی و شرکت‌پذیری جمع',
  'اثبات `(a + b) + c = (a + c) + b` با ترکیب `Nat.add_assoc` و `Nat.add_comm`.',
  'برای هر سه عدد طبیعی `a`، `b` و `c`، تنها با استفاده از لم‌های شرکت‌پذیری و جابه‌جایی جمع ثابت کنید `(a + b) + c = (a + c) + b`.',
  'hard',
  array['rw', 'Nat.add_assoc', 'Nat.add_comm'],
  40,
  E'theorem add_right_comm_ex (a b c : Nat) : (a + b) + c = (a + c) + b := by\n  sorry',
  E'theorem add_right_comm_ex (a b c : Nat) : (a + b) + c = (a + c) + b := by\n  rw [Nat.add_assoc]\n  rw [Nat.add_comm b c]\n  rw [← Nat.add_assoc]',
  null,
  true
)
on conflict (slug) do update
  set title = excluded.title,
      summary = excluded.summary,
      statement = excluded.statement,
      difficulty = excluded.difficulty,
      tactics = excluded.tactics,
      xp_reward = excluded.xp_reward,
      starter_code = excluded.starter_code,
      solution_code = excluded.solution_code,
      steps = null,
      is_published = true;
