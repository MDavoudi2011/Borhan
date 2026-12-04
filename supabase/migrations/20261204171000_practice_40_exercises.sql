-- Phase 11 (Step 2): Extend Difficulty Tiers to 4 Levels & Populate 40 Verified Practice Exercises (10 per Tier)

begin;

-- 1. Extend difficulty CHECK constraints to support 4 tiers: easy, medium, hard, expert
alter table public.practice_exercises
  drop constraint if exists practice_exercises_difficulty_check;

alter table public.practice_exercises
  add constraint practice_exercises_difficulty_check
  check (difficulty in ('easy', 'medium', 'hard', 'expert'));

alter table public.daily_challenges
  drop constraint if exists daily_challenges_difficulty_check;

alter table public.daily_challenges
  add constraint daily_challenges_difficulty_check
  check (difficulty in ('easy', 'medium', 'hard', 'expert'));

-- 2. Upsert all 40 verified exercises (10 easy, 10 medium, 10 hard, 10 expert)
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
  is_published,
  created_at
)
values
(
  'nat-arith-sum',
  'تساوی عددی جمع',
  'اثبات یک تساوی حسابی ساده میان اعداد طبیعی.',
  $stmt$ثابت کنید تساوی عددی زیر برقرار است:

$$7 + 5 = 12$$$stmt$,
  'easy',
  array['rfl'],
  20,
  $code$theorem ex_arith_sum : 7 + 5 = 12 := by
  sorry$code$,
  $sol$theorem ex_arith_sum : 7 + 5 = 12 := by
  rfl$sol$,
  null,
  true,
  '2026-11-01T08:00:00.000Z'::timestamptz
),
(
  'nat-self-expr',
  'بازتاب عبارت جبری',
  'بستن تساوی یک عبارت جبری با خودش.',
  $stmt$برای هر عدد طبیعی $n \in \mathbb{N}$ ثابت کنید:

$$n \cdot 2 + 1 = n \cdot 2 + 1$$$stmt$,
  'easy',
  array['rfl'],
  20,
  $code$theorem ex_self_expr (n : Nat) : n * 2 + 1 = n * 2 + 1 := by
  sorry$code$,
  $sol$theorem ex_self_expr (n : Nat) : n * 2 + 1 = n * 2 + 1 := by
  rfl$sol$,
  null,
  true,
  '2026-11-01T09:00:00.000Z'::timestamptz
),
(
  'direct-hyp-eq',
  'بستن هدف با فرض مستقیم',
  'استفادهٔ مستقیم از یک فرض تساوی موجود در محیط اثبات.',
  $stmt$فرض کنید $a, b \in \mathbb{N}$ و $a = b$ داده شده‌اند. ثابت کنید:

$$a = b$$$stmt$,
  'easy',
  array['exact'],
  20,
  $code$theorem ex_direct_hyp (a b : Nat) (h : a = b) : a = b := by
  sorry$code$,
  $sol$theorem ex_direct_hyp (a b : Nat) (h : a = b) : a = b := by
  exact h$sol$,
  null,
  true,
  '2026-11-01T10:00:00.000Z'::timestamptz
),
(
  'assumption-two-hyps',
  'گزینش فرض منطبق با هدف',
  'بستن هدف با انتخاب فرض درست از میان دو فرض تساوی.',
  $stmt$برای سه عدد طبیعی $a, b, c \in \mathbb{N}$ با فرض‌های $a = b$ و $b = c$، ثابت کنید:

$$b = c$$$stmt$,
  'easy',
  array['assumption', 'exact'],
  20,
  $code$theorem ex_pick_hyp (a b c : Nat) (h1 : a = b) (h2 : b = c) : b = c := by
  sorry$code$,
  $sol$theorem ex_pick_hyp (a b c : Nat) (h1 : a = b) (h2 : b = c) : b = c := by
  assumption$sol$,
  null,
  true,
  '2026-11-01T11:00:00.000Z'::timestamptz
),
(
  'single-rw-add',
  'جایگذاری ساده در جمع',
  'اعمال یک بازنویسی مستقیم روی هدف جمع.',
  $stmt$فرض کنید $a, b, c \in \mathbb{N}$ و $a = b$ برقرار است. ثابت کنید:

$$a + c = b + c$$$stmt$,
  'easy',
  array['rw'],
  20,
  $code$theorem ex_single_rw (a b c : Nat) (h : a = b) : a + c = b + c := by
  sorry$code$,
  $sol$theorem ex_single_rw (a b c : Nat) (h : a = b) : a + c = b + c := by
  rw [h]$sol$,
  null,
  true,
  '2026-11-01T12:00:00.000Z'::timestamptz
),
(
  'reverse-rw-mul',
  'بازنویسی معکوس در ضرب',
  'جایگذاری راست‌به‌چپ یک فرض تساوی در عبارت ضرب.',
  $stmt$برای سه عدد طبیعی $a, b, k \in \mathbb{N}$ با فرض $b = a$، ثابت کنید:

$$a \cdot k = b \cdot k$$$stmt$,
  'easy',
  array['rw'],
  20,
  $code$theorem ex_rev_rw_mul (a b k : Nat) (h : b = a) : a * k = b * k := by
  sorry$code$,
  $sol$theorem ex_rev_rw_mul (a b k : Nat) (h : b = a) : a * k = b * k := by
  rw [← h]$sol$,
  null,
  true,
  '2026-11-01T13:00:00.000Z'::timestamptz
),
(
  'eq-symmetry-basic',
  'قرینگی تساوی',
  'تبدیل تساوی $a = b$ به $b = a$.',
  $stmt$فرض کنید برای دو عدد طبیعی $a, b \in \mathbb{N}$ داریم $a = b$. ثابت کنید:

$$b = a$$$stmt$,
  'easy',
  array['symm', 'exact'],
  20,
  $code$theorem ex_symm_basic (a b : Nat) (h : a = b) : b = a := by
  sorry$code$,
  $sol$theorem ex_symm_basic (a b : Nat) (h : a = b) : b = a := by
  symm
  exact h$sol$,
  null,
  true,
  '2026-11-01T14:00:00.000Z'::timestamptz
),
(
  'nat-add-zero-basic',
  'حذف صفر از راست جمع',
  'ساده‌سازی جمع هر عدد طبیعی با صفر در سمت راست.',
  $stmt$برای هر عدد طبیعی $n \in \mathbb{N}$ ثابت کنید:

$$n + 0 = n$$$stmt$,
  'easy',
  array['rw', 'Nat.add_zero', 'rfl'],
  20,
  $code$theorem ex_add_zero (n : Nat) : n + 0 = n := by
  sorry$code$,
  $sol$theorem ex_add_zero (n : Nat) : n + 0 = n := by
  rw [Nat.add_zero]$sol$,
  null,
  true,
  '2026-11-01T15:00:00.000Z'::timestamptz
),
(
  'nat-zero-add-basic',
  'حذف صفر از چپ جمع',
  'ساده‌سازی جمع صفر از سمت چپ با یک عدد طبیعی.',
  $stmt$برای هر عدد طبیعی $n \in \mathbb{N}$ ثابت کنید:

$$0 + n = n$$$stmt$,
  'easy',
  array['rw', 'Nat.zero_add'],
  20,
  $code$theorem ex_zero_add (n : Nat) : 0 + n = n := by
  sorry$code$,
  $sol$theorem ex_zero_add (n : Nat) : 0 + n = n := by
  rw [Nat.zero_add]$sol$,
  null,
  true,
  '2026-11-01T16:00:00.000Z'::timestamptz
),
(
  'prop-identity-intro',
  'استلزام همانی گزاره',
  'اثبات استلزام یک گزاره به خودش با معرفی فرض.',
  $stmt$برای هر گزارهٔ منطقی $P$ ثابت کنید:

$$P \to P$$$stmt$,
  'easy',
  array['intro', 'exact'],
  20,
  $code$theorem ex_prop_id (P : Prop) : P → P := by
  sorry$code$,
  $sol$theorem ex_prop_id (P : Prop) : P → P := by
  intro hp
  exact hp$sol$,
  null,
  true,
  '2026-11-01T17:00:00.000Z'::timestamptz
),
(
  'double-rewrite-sum',
  'بازنویسی دوگانهٔ جمع',
  'جایگذاری دو فرض تساوی برای اثبات برابری دو جمع.',
  $stmt$فرض کنید چهار عدد طبیعی $a, b, c, d \in \mathbb{N}$ با شرط‌های $a = b$ و $c = d$ داده شده‌اند. ثابت کنید:

$$a + c = b + d$$$stmt$,
  'medium',
  array['rw'],
  30,
  $code$theorem add_eq_add (a b c d : Nat) (h1 : a = b) (h2 : c = d) : a + c = b + d := by
  sorry$code$,
  $sol$theorem add_eq_add (a b c d : Nat) (h1 : a = b) (h2 : c = d) : a + c = b + d := by
  rw [h1, h2]$sol$,
  null,
  true,
  '2026-11-01T18:00:00.000Z'::timestamptz
),
(
  'chain-three-eq',
  'زنجیرهٔ سه تساوی متوالی',
  'پیوند دادن سه فرض تساوی پشت‌سرهم برای رسیدن از اول به آخر.',
  $stmt$فرض کنید $a, b, c, d \in \mathbb{N}$ و تساوی‌های $a = b$، $b = c$ و $c = d$ برقرارند. ثابت کنید:

$$a = d$$$stmt$,
  'medium',
  array['rw'],
  30,
  $code$theorem ex_chain_three (a b c d : Nat) (h1 : a = b) (h2 : b = c) (h3 : c = d) : a = d := by
  sorry$code$,
  $sol$theorem ex_chain_three (a b c d : Nat) (h1 : a = b) (h2 : b = c) (h3 : c = d) : a = d := by
  rw [h1, h2, h3]$sol$,
  null,
  true,
  '2026-11-01T19:00:00.000Z'::timestamptz
),
(
  'rw-comm-with-hyp',
  'بازنویسی و جابه‌جایی جمع',
  'ترکیب یک فرض محلی با خاصیت جابه‌جایی جمع اعداد طبیعی.',
  $stmt$برای سه عدد طبیعی $a, b, c \in \mathbb{N}$ با فرض $a = c$، ثابت کنید:

$$a + b = b + c$$$stmt$,
  'medium',
  array['rw', 'Nat.add_comm'],
  30,
  $code$theorem ex_rw_comm (a b c : Nat) (h : a = c) : a + b = b + c := by
  sorry$code$,
  $sol$theorem ex_rw_comm (a b c : Nat) (h : a = c) : a + b = b + c := by
  rw [h, Nat.add_comm]$sol$,
  null,
  true,
  '2026-11-01T20:00:00.000Z'::timestamptz
),
(
  'nat-mul-zero-add',
  'ضرب در صفر و جمع با صفر',
  'ساده‌سازی ترکیب ضرب در صفر و جمع از چپ.',
  $stmt$برای هر دو عدد طبیعی $a, b \in \mathbb{N}$ ثابت کنید:

$$a \cdot 0 + b = b$$$stmt$,
  'medium',
  array['rw', 'Nat.mul_zero', 'Nat.zero_add'],
  30,
  $code$theorem ex_mul_zero_add (a b : Nat) : a * 0 + b = b := by
  sorry$code$,
  $sol$theorem ex_mul_zero_add (a b : Nat) : a * 0 + b = b := by
  rw [Nat.mul_zero, Nat.zero_add]$sol$,
  null,
  true,
  '2026-11-01T21:00:00.000Z'::timestamptz
),
(
  'nat-one-mul-comm',
  'حذف ضریب یک و جابه‌جایی',
  'ساده‌سازی ضرب یک از چپ و جابه‌جایی دو جملهٔ جمع.',
  $stmt$برای هر دو عدد طبیعی $a, b \in \mathbb{N}$ ثابت کنید:

$$1 \cdot a + b = b + a$$$stmt$,
  'medium',
  array['rw', 'Nat.one_mul', 'Nat.add_comm'],
  30,
  $code$theorem ex_one_mul_comm (a b : Nat) : 1 * a + b = b + a := by
  sorry$code$,
  $sol$theorem ex_one_mul_comm (a b : Nat) : 1 * a + b = b + a := by
  rw [Nat.one_mul, Nat.add_comm]$sol$,
  null,
  true,
  '2026-11-01T22:00:00.000Z'::timestamptz
),
(
  'rw-at-hypothesis',
  'بازنویسی درون یک فرض',
  'به‌روزرسانی یک فرض با فرض دیگر برای تطبیق با هدف.',
  $stmt$فرض کنید $a, b, c \in \mathbb{N}$ با شرط‌های $a = b$ و $a + 1 = c$ داده شده‌اند. ثابت کنید:

$$b + 1 = c$$$stmt$,
  'medium',
  array['rw', 'exact'],
  30,
  $code$theorem ex_rw_at_hyp (a b c : Nat) (h1 : a = b) (h2 : a + 1 = c) : b + 1 = c := by
  sorry$code$,
  $sol$theorem ex_rw_at_hyp (a b c : Nat) (h1 : a = b) (h2 : a + 1 = c) : b + 1 = c := by
  rw [h1] at h2
  exact h2$sol$,
  null,
  true,
  '2026-11-01T23:00:00.000Z'::timestamptz
),
(
  'imp-chain-apply',
  'زنجیرهٔ استلزام با دو گام',
  'رسیدن از $P$ به $R$ از طریق دو استلزام متوالی.',
  $stmt$برای سه گزارهٔ منطقی $P$، $Q$ و $R$ با فرض‌های $P \to Q$ و $Q \to R$، ثابت کنید:

$$P \to R$$$stmt$,
  'medium',
  array['intro', 'apply', 'exact'],
  30,
  $code$theorem ex_imp_apply (P Q R : Prop) (h1 : P → Q) (h2 : Q → R) : P → R := by
  sorry$code$,
  $sol$theorem ex_imp_apply (P Q R : Prop) (h1 : P → Q) (h2 : Q → R) : P → R := by
  intro hp
  apply h2
  apply h1
  exact hp$sol$,
  null,
  true,
  '2026-11-02T00:00:00.000Z'::timestamptz
),
(
  'imp-const-two',
  'استلزام تودرتو با فرض اضافه',
  'ورود دو فرض متوالی و انتخاب گواه متناسب با هدف.',
  $stmt$برای هر دو گزارهٔ منطقی $P$ و $Q$ ثابت کنید:

$$P \to Q \to P$$$stmt$,
  'medium',
  array['intro', 'exact'],
  30,
  $code$theorem ex_imp_const (P Q : Prop) : P → Q → P := by
  sorry$code$,
  $sol$theorem ex_imp_const (P Q : Prop) : P → Q → P := by
  intro hp hq
  exact hp$sol$,
  null,
  true,
  '2026-11-02T01:00:00.000Z'::timestamptz
),
(
  'build-conjunction',
  'ساختن عطف از دو فرض',
  'شکستن هدف عطف به دو زیرهدف و بستن هر یک با فرض متناظر.',
  $stmt$اگر هر دو گزارهٔ منطقی $P$ و $Q$ برقرار باشند، ثابت کنید:

$$Q \land P$$$stmt$,
  'medium',
  array['constructor', 'exact'],
  30,
  $code$theorem ex_build_and (P Q : Prop) (hp : P) (hq : Q) : Q ∧ P := by
  sorry$code$,
  $sol$theorem ex_build_and (P Q : Prop) (hp : P) (hq : Q) : Q ∧ P := by
  constructor
  exact hq
  exact hp$sol$,
  null,
  true,
  '2026-11-02T02:00:00.000Z'::timestamptz
),
(
  'intro-disjunction-right',
  'معرفی فصل منطقی از شاخهٔ راست',
  'ورود فرض استلزام و گزینش شاخهٔ قابل اثبات در فصل.',
  $stmt$برای هر دو گزارهٔ منطقی $P$ و $Q$ ثابت کنید:

$$P \to Q \lor P$$$stmt$,
  'medium',
  array['intro', 'right', 'exact'],
  30,
  $code$theorem ex_or_intro (P Q : Prop) : P → Q ∨ P := by
  sorry$code$,
  $sol$theorem ex_or_intro (P Q : Prop) : P → Q ∨ P := by
  intro hp
  right
  exact hp$sol$,
  null,
  true,
  '2026-11-02T03:00:00.000Z'::timestamptz
),
(
  'conjunction-comm-logic',
  'جابه‌جایی عطف منطقی',
  'تجزیهٔ فرض عطف و بازسازی آن با ترتیب جابه‌جا.',
  $stmt$برای هر دو گزارهٔ منطقی $P$ و $Q$ ثابت کنید:

$$P \land Q \to Q \land P$$$stmt$,
  'hard',
  array['intro', 'rcases', 'constructor', 'exact'],
  40,
  $code$theorem and_comm_ex (P Q : Prop) : P ∧ Q → Q ∧ P := by
  sorry$code$,
  $sol$theorem and_comm_ex (P Q : Prop) : P ∧ Q → Q ∧ P := by
  intro h
  rcases h with ⟨hp, hq⟩
  constructor
  exact hq
  exact hp$sol$,
  null,
  true,
  '2026-11-02T04:00:00.000Z'::timestamptz
),
(
  'nat-add-right-comm',
  'جابه‌جایی و شرکت‌پذیری جمع',
  'جابه‌جایی دو جملهٔ پایانی در جمع سه‌تایی اعداد طبیعی.',
  $stmt$برای هر سه عدد طبیعی $a, b, c \in \mathbb{N}$ ثابت کنید:

$$(a + b) + c = (a + c) + b$$$stmt$,
  'hard',
  array['rw', 'Nat.add_assoc', 'Nat.add_comm'],
  40,
  $code$theorem add_right_comm_ex (a b c : Nat) : (a + b) + c = (a + c) + b := by
  sorry$code$,
  $sol$theorem add_right_comm_ex (a b c : Nat) : (a + b) + c = (a + c) + b := by
  rw [Nat.add_assoc]
  rw [Nat.add_comm b c]
  rw [← Nat.add_assoc]$sol$,
  null,
  true,
  '2026-11-02T05:00:00.000Z'::timestamptz
),
(
  'forall-zero-add-comm',
  'سور عمومی و ساده‌سازی جمع',
  'معرفی دو متغیر دلخواه از سور عمومی همراه با حذف صفر و جابه‌جایی.',
  $stmt$ثابت کنید گزارهٔ سور عمومی زیر برای تمام اعداد طبیعی برقرار است:

$$\forall a, b \in \mathbb{N},\; a + (b + 0) = b + a$$$stmt$,
  'hard',
  array['intro', 'rw', 'Nat.add_zero', 'Nat.add_comm'],
  40,
  $code$theorem ex_forall_add_zero : ∀ a b : Nat, a + (b + 0) = b + a := by
  sorry$code$,
  $sol$theorem ex_forall_add_zero : ∀ a b : Nat, a + (b + 0) = b + a := by
  intro a b
  rw [Nat.add_zero, Nat.add_comm]$sol$,
  null,
  true,
  '2026-11-02T06:00:00.000Z'::timestamptz
),
(
  'forall-eq-mul-one',
  'سور عمومی، تساوی و ضرب در یک',
  'ترکیب معرفی متغیرها و فرض تساوی با دو لم اعداد طبیعی.',
  $stmt$ثابت کنید برای هر دو عدد طبیعی $a, b \in \mathbb{N}$:

$$\forall a, b \in \mathbb{N},\; b = a \to a \cdot 1 + 0 = b$$$stmt$,
  'hard',
  array['intro', 'rw', 'Nat.add_zero', 'Nat.mul_one'],
  40,
  $code$theorem ex_forall_eq_mul : ∀ a b : Nat, b = a → a * 1 + 0 = b := by
  sorry$code$,
  $sol$theorem ex_forall_eq_mul : ∀ a b : Nat, b = a → a * 1 + 0 = b := by
  intro a b h
  rw [Nat.add_zero, Nat.mul_one, h]$sol$,
  null,
  true,
  '2026-11-02T07:00:00.000Z'::timestamptz
),
(
  'and-assoc-right',
  'شرکت‌پذیری عطف به راست',
  'بازچینی پرانتزهای عطف سه‌گانه به سمت راست.',
  $stmt$برای هر سه گزارهٔ منطقی $P$، $Q$ و $R$ ثابت کنید:

$$(P \land Q) \land R \to P \land (Q \land R)$$$stmt$,
  'hard',
  array['intro', 'rcases', 'constructor', 'exact'],
  40,
  $code$theorem ex_and_assoc_r (P Q R : Prop) : (P ∧ Q) ∧ R → P ∧ (Q ∧ R) := by
  sorry$code$,
  $sol$theorem ex_and_assoc_r (P Q R : Prop) : (P ∧ Q) ∧ R → P ∧ (Q ∧ R) := by
  intro h
  rcases h with ⟨hpq, hr⟩
  rcases hpq with ⟨hp, hq⟩
  constructor
  exact hp
  constructor
  exact hq
  exact hr$sol$,
  null,
  true,
  '2026-11-02T08:00:00.000Z'::timestamptz
),
(
  'and-to-or-right',
  'استنتاج فصل از عطف',
  'استخراج مؤلفهٔ دوم عطف برای اثبات یک فصل دلخواه.',
  $stmt$برای هر سه گزارهٔ منطقی $P$، $Q$ و $R$ ثابت کنید:

$$P \land Q \to Q \lor R$$$stmt$,
  'hard',
  array['intro', 'rcases', 'left', 'exact'],
  40,
  $code$theorem ex_and_to_or (P Q R : Prop) : P ∧ Q → Q ∨ R := by
  sorry$code$,
  $sol$theorem ex_and_to_or (P Q R : Prop) : P ∧ Q → Q ∨ R := by
  intro h
  rcases h with ⟨hp, hq⟩
  left
  exact hq$sol$,
  null,
  true,
  '2026-11-02T09:00:00.000Z'::timestamptz
),
(
  'disjunction-comm-logic',
  'جابه‌جایی فصل منطقی',
  'تحلیل دو حالت یک فرض فصل و جابه‌جایی شاخه‌ها.',
  $stmt$برای هر دو گزارهٔ منطقی $P$ و $Q$ ثابت کنید:

$$P \lor Q \to Q \lor P$$$stmt$,
  'hard',
  array['intro', 'rcases', 'left', 'right', 'exact'],
  40,
  $code$theorem ex_or_comm (P Q : Prop) : P ∨ Q → Q ∨ P := by
  sorry$code$,
  $sol$theorem ex_or_comm (P Q : Prop) : P ∨ Q → Q ∨ P := by
  intro h
  rcases h with hp | hq
  right
  exact hp
  left
  exact hq$sol$,
  null,
  true,
  '2026-11-02T10:00:00.000Z'::timestamptz
),
(
  'nat-add-left-comm',
  'جابه‌جایی دو جملهٔ آغازین جمع',
  'تغییر جای دو جملهٔ اول در جمع سه‌تایی با شرکت‌پذیری و جابه‌جایی.',
  $stmt$برای هر سه عدد طبیعی $a, b, c \in \mathbb{N}$ ثابت کنید:

$$a + (b + c) = b + (a + c)$$$stmt$,
  'hard',
  array['rw', 'Nat.add_assoc', 'Nat.add_comm'],
  40,
  $code$theorem ex_add_left_comm (a b c : Nat) : a + (b + c) = b + (a + c) := by
  sorry$code$,
  $sol$theorem ex_add_left_comm (a b c : Nat) : a + (b + c) = b + (a + c) := by
  rw [← Nat.add_assoc]
  rw [Nat.add_comm a b]
  rw [Nat.add_assoc]$sol$,
  null,
  true,
  '2026-11-02T11:00:00.000Z'::timestamptz
),
(
  'curry-conjunction',
  'تبدیل عطف به استلزام تودرتو',
  'اثبات قانون کاری‌کردن روی گزاره‌های منطقی.',
  $stmt$برای هر سه گزارهٔ منطقی $P$، $Q$ و $R$ ثابت کنید:

$$(P \land Q \to R) \to P \to Q \to R$$$stmt$,
  'hard',
  array['intro', 'apply', 'constructor', 'exact'],
  40,
  $code$theorem ex_curry (P Q R : Prop) : (P ∧ Q → R) → P → Q → R := by
  sorry$code$,
  $sol$theorem ex_curry (P Q R : Prop) : (P ∧ Q → R) → P → Q → R := by
  intro h hp hq
  apply h
  constructor
  exact hp
  exact hq$sol$,
  null,
  true,
  '2026-11-02T12:00:00.000Z'::timestamptz
),
(
  'uncurry-conjunction',
  'تبدیل استلزام تودرتو به عطف',
  'اثبات جهت معکوس کاری‌کردن با باز کردن فرض عطف.',
  $stmt$برای هر سه گزارهٔ منطقی $P$، $Q$ و $R$ ثابت کنید:

$$(P \to Q \to R) \to P \land Q \to R$$$stmt$,
  'hard',
  array['intro', 'rcases', 'apply', 'exact'],
  40,
  $code$theorem ex_uncurry (P Q R : Prop) : (P → Q → R) → P ∧ Q → R := by
  sorry$code$,
  $sol$theorem ex_uncurry (P Q R : Prop) : (P → Q → R) → P ∧ Q → R := by
  intro h hpq
  rcases hpq with ⟨hp, hq⟩
  apply h
  exact hp
  exact hq$sol$,
  null,
  true,
  '2026-11-02T13:00:00.000Z'::timestamptz
),
(
  'nat-reverse-triple-sum',
  'وارون‌سازی کامل جمع سه‌تایی',
  'معکوس کردن ترتیب هر سه جمله در جمع اعداد طبیعی.',
  $stmt$برای هر سه عدد طبیعی $a, b, c \in \mathbb{N}$ ثابت کنید:

$$(a + b) + c = c + (b + a)$$$stmt$,
  'expert',
  array['rw', 'Nat.add_comm'],
  50,
  $code$theorem ex_rev_triple (a b c : Nat) : (a + b) + c = c + (b + a) := by
  sorry$code$,
  $sol$theorem ex_rev_triple (a b c : Nat) : (a + b) + c = c + (b + a) := by
  rw [Nat.add_comm (a + b) c]
  rw [Nat.add_comm a b]$sol$,
  null,
  true,
  '2026-11-02T14:00:00.000Z'::timestamptz
),
(
  'nat-double-zero-comm',
  'حذف دو صفر و جابه‌جایی کلی',
  'اثبات یک اتحاد سوری با حذف صفر از هر دو سمت و جابه‌جایی.',
  $stmt$ثابت کنید برای هر دو عدد طبیعی $a, b \in \mathbb{N}$ رابطهٔ زیر برقرار است:

$$\forall a, b \in \mathbb{N},\; (a + 0) + (0 + b) = b + a$$$stmt$,
  'expert',
  array['intro', 'rw', 'Nat.add_zero', 'Nat.zero_add', 'Nat.add_comm'],
  50,
  $code$theorem ex_double_zero_comm : ∀ a b : Nat, (a + 0) + (0 + b) = b + a := by
  sorry$code$,
  $sol$theorem ex_double_zero_comm : ∀ a b : Nat, (a + 0) + (0 + b) = b + a := by
  intro a b
  rw [Nat.add_zero, Nat.zero_add, Nat.add_comm]$sol$,
  null,
  true,
  '2026-11-02T15:00:00.000Z'::timestamptz
),
(
  'nat-four-term-reassoc',
  'بازآرایی پرانتز در جمع چهارتایی',
  'انتقال تمام پرانتزهای یک جمع چهارتایی به سمت راست.',
  $stmt$برای هر چهار عدد طبیعی $a, b, c, d \in \mathbb{N}$ ثابت کنید:

$$((a + b) + c) + d = a + (b + (c + d))$$$stmt$,
  'expert',
  array['rw', 'Nat.add_assoc'],
  50,
  $code$theorem ex_four_reassoc (a b c d : Nat) : ((a + b) + c) + d = a + (b + (c + d)) := by
  sorry$code$,
  $sol$theorem ex_four_reassoc (a b c d : Nat) : ((a + b) + c) + d = a + (b + (c + d)) := by
  rw [Nat.add_assoc, Nat.add_assoc]$sol$,
  null,
  true,
  '2026-11-02T16:00:00.000Z'::timestamptz
),
(
  'nat-hyp-at-reverse-chain',
  'بازنویسی ترکیبی روی فرض و هدف',
  'ساده‌سازی هم‌زمان یک فرض جبری و هدف با بازنویسی در فرض.',
  $stmt$فرض کنید سه عدد طبیعی $a, b, c \in \mathbb{N}$ در شرط‌های $b = a$ و $a \cdot 1 + c = b + 0$ صدق می‌کنند. ثابت کنید:

$$b + c = a$$$stmt$,
  'expert',
  array['rw', 'Nat.mul_one', 'Nat.add_zero', 'exact'],
  50,
  $code$theorem ex_hyp_rev_chain (a b c : Nat) (h1 : b = a) (h2 : a * 1 + c = b + 0) : b + c = a := by
  sorry$code$,
  $sol$theorem ex_hyp_rev_chain (a b c : Nat) (h1 : b = a) (h2 : a * 1 + c = b + 0) : b + c = a := by
  rw [Nat.mul_one, Nat.add_zero] at h2
  rw [h1] at h2
  rw [h1]
  exact h2$sol$,
  null,
  true,
  '2026-11-02T17:00:00.000Z'::timestamptz
),
(
  'and-assoc-left',
  'شرکت‌پذیری عطف به چپ',
  'بازچینی عطف سه‌گانه از پرانتزگذاری راست به چپ.',
  $stmt$برای هر سه گزارهٔ منطقی $P$، $Q$ و $R$ ثابت کنید:

$$P \land (Q \land R) \to (P \land Q) \land R$$$stmt$,
  'expert',
  array['intro', 'rcases', 'constructor', 'exact'],
  50,
  $code$theorem ex_and_assoc_l (P Q R : Prop) : P ∧ (Q ∧ R) → (P ∧ Q) ∧ R := by
  sorry$code$,
  $sol$theorem ex_and_assoc_l (P Q R : Prop) : P ∧ (Q ∧ R) → (P ∧ Q) ∧ R := by
  intro h
  rcases h with ⟨hp, hqr⟩
  rcases hqr with ⟨hq, hr⟩
  constructor
  constructor
  exact hp
  exact hq
  exact hr$sol$,
  null,
  true,
  '2026-11-02T18:00:00.000Z'::timestamptz
),
(
  'and-or-distrib-left',
  'توزیع‌پذیری عطف بر فصل',
  'اثبات توزیع‌پذیری عطف بر فصل با تحلیل حالت‌ها و ساخت عطف.',
  $stmt$برای هر سه گزارهٔ منطقی $P$، $Q$ و $R$ ثابت کنید:

$$P \land (Q \lor R) \to (P \land Q) \lor (P \land R)$$$stmt$,
  'expert',
  array['intro', 'rcases', 'left', 'right', 'constructor', 'exact'],
  50,
  $code$theorem ex_and_or_dist (P Q R : Prop) : P ∧ (Q ∨ R) → (P ∧ Q) ∨ (P ∧ R) := by
  sorry$code$,
  $sol$theorem ex_and_or_dist (P Q R : Prop) : P ∧ (Q ∨ R) → (P ∧ Q) ∨ (P ∧ R) := by
  intro h
  rcases h with ⟨hp, hqr⟩
  rcases hqr with hq | hr
  left
  constructor
  exact hp
  exact hq
  right
  constructor
  exact hp
  exact hr$sol$,
  null,
  true,
  '2026-11-02T19:00:00.000Z'::timestamptz
),
(
  'or-and-factor-left',
  'فاکتورگیری مشترک از فصل عطف‌ها',
  'استخراج گزارهٔ مشترک $P$ از دو شاخهٔ یک فصل منطقی.',
  $stmt$برای هر سه گزارهٔ منطقی $P$، $Q$ و $R$ ثابت کنید:

$$(P \land Q) \lor (P \land R) \to P \land (Q \lor R)$$$stmt$,
  'expert',
  array['intro', 'rcases', 'constructor', 'left', 'right', 'exact'],
  50,
  $code$theorem ex_or_and_factor (P Q R : Prop) : (P ∧ Q) ∨ (P ∧ R) → P ∧ (Q ∨ R) := by
  sorry$code$,
  $sol$theorem ex_or_and_factor (P Q R : Prop) : (P ∧ Q) ∨ (P ∧ R) → P ∧ (Q ∨ R) := by
  intro h
  rcases h with hpq | hpr
  rcases hpq with ⟨hp, hq⟩
  constructor
  exact hp
  left
  exact hq
  rcases hpr with ⟨hp, hr⟩
  constructor
  exact hp
  right
  exact hr$sol$,
  null,
  true,
  '2026-11-02T20:00:00.000Z'::timestamptz
),
(
  'or-elim-imp-pair',
  'حذف فصل با دو استلزام هم‌هدف',
  'نتیجه‌گیری یک گزارهٔ مشترک از دو شاخهٔ مستقل فصل.',
  $stmt$برای هر سه گزارهٔ منطقی $P$، $Q$ و $R$ ثابت کنید:

$$(P \to R) \to (Q \to R) \to P \lor Q \to R$$$stmt$,
  'expert',
  array['intro', 'rcases', 'exact'],
  50,
  $code$theorem ex_or_elim_pair (P Q R : Prop) : (P → R) → (Q → R) → P ∨ Q → R := by
  sorry$code$,
  $sol$theorem ex_or_elim_pair (P Q R : Prop) : (P → R) → (Q → R) → P ∨ Q → R := by
  intro hpr hqr hpq
  rcases hpq with hp | hq
  exact hpr hp
  exact hqr hq$sol$,
  null,
  true,
  '2026-11-02T21:00:00.000Z'::timestamptz
),
(
  'imp-s-combinator',
  'توزیع استلزام (ترکیب‌گر S)',
  'اثبات یکی از اصول بنیادی منطق شهودی و حساب لاندا.',
  $stmt$برای هر سه گزارهٔ منطقی $P$، $Q$ و $R$ ثابت کنید:

$$(P \to Q \to R) \to (P \to Q) \to P \to R$$$stmt$,
  'expert',
  array['intro', 'apply', 'exact'],
  50,
  $code$theorem ex_s_comb (P Q R : Prop) : (P → Q → R) → (P → Q) → P → R := by
  sorry$code$,
  $sol$theorem ex_s_comb (P Q R : Prop) : (P → Q → R) → (P → Q) → P → R := by
  intro hpqr hpq hp
  apply hpqr
  exact hp
  exact hpq hp$sol$,
  null,
  true,
  '2026-11-02T22:00:00.000Z'::timestamptz
),
(
  'forall-and-rewrite-capstone',
  'چالش جامع سور، عطف و بازنویسی',
  'ترکیب سور عمومی، تجزیهٔ عطف و ساده‌سازی چندمرحله‌ای روی اعداد طبیعی.',
  $stmt$ثابت کنید برای هر سه عدد طبیعی $a, b, c \in \mathbb{N}$:

$$\forall a, b, c \in \mathbb{N},\; (a = b \land b = c) \to 0 + (a \cdot 1) = c$$$stmt$,
  'expert',
  array['intro', 'rcases', 'rw', 'Nat.zero_add', 'Nat.mul_one'],
  50,
  $code$theorem ex_expert_capstone : ∀ a b c : Nat, (a = b ∧ b = c) → 0 + (a * 1) = c := by
  sorry$code$,
  $sol$theorem ex_expert_capstone : ∀ a b c : Nat, (a = b ∧ b = c) → 0 + (a * 1) = c := by
  intro a b c h
  rcases h with ⟨hab, hbc⟩
  rw [Nat.zero_add, Nat.mul_one, hab, hbc]$sol$,
  null,
  true,
  '2026-11-02T23:00:00.000Z'::timestamptz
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
      is_published = true,
      created_at = excluded.created_at;

delete from public.practice_exercises
where slug not in ('nat-arith-sum', 'nat-self-expr', 'direct-hyp-eq', 'assumption-two-hyps', 'single-rw-add', 'reverse-rw-mul', 'eq-symmetry-basic', 'nat-add-zero-basic', 'nat-zero-add-basic', 'prop-identity-intro', 'double-rewrite-sum', 'chain-three-eq', 'rw-comm-with-hyp', 'nat-mul-zero-add', 'nat-one-mul-comm', 'rw-at-hypothesis', 'imp-chain-apply', 'imp-const-two', 'build-conjunction', 'intro-disjunction-right', 'conjunction-comm-logic', 'nat-add-right-comm', 'forall-zero-add-comm', 'forall-eq-mul-one', 'and-assoc-right', 'and-to-or-right', 'disjunction-comm-logic', 'nat-add-left-comm', 'curry-conjunction', 'uncurry-conjunction', 'nat-reverse-triple-sum', 'nat-double-zero-comm', 'nat-four-term-reassoc', 'nat-hyp-at-reverse-chain', 'and-assoc-left', 'and-or-distrib-left', 'or-and-factor-left', 'or-elim-imp-pair', 'imp-s-combinator', 'forall-and-rewrite-capstone');

commit;
