-- Add 20 verified practice exercises covering Units 3, 4 & 5 (5 per difficulty tier -> 60 total).
-- Transaction-safe atomic upsert migration (zero downtime, zero deletes).

begin;

insert into public.practice_exercises (
  slug, title, summary, statement, difficulty, tactics, xp_reward,
  starter_code, solution_code, steps, is_published, created_at
)
values
  (
    'nat-add-succ-step',
    'بیرون کشیدن تالی از جمع',
    'استفاده از لم Nat.add_succ و فرض تساوی برای بستن هدف.',
    $stmt$با فرض $a + b = c$ نشان دهید $a + \text{succ}(b) = \text{succ}(c)$ برقرار است. ابتدا با `Nat.add_succ` تالی را از جمع بیرون بکشید و سپس از فرض `h` استفاده کنید.$stmt$,
    'easy',
    array['rw', 'Nat.add_succ'],
    20,
    $code$theorem nat_add_succ_step (a b c : Nat) (h : a + b = c) : a + Nat.succ b = Nat.succ c := by
  sorry$code$,
    $sol$theorem nat_add_succ_step (a b c : Nat) (h : a + b = c) : a + Nat.succ b = Nat.succ c := by
  rw [Nat.add_succ, h]$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:01+00'
  ),
  (
    'neg-double-intro',
    'معرفی نقیض مضاعف',
    'اثبات P → ¬¬P با باز کردن نقیض به‌عنوان استلزام به False.',
    $stmt$با فرض $P$ ثابت کنید $\neg\neg P$ برقرار است. به یاد داشته باشید در Lean 4 گزارهٔ $\neg A$ هم‌ارز $A \to \text{False}$ است.$stmt$,
    'easy',
    array['intro', 'exact'],
    20,
    $code$theorem neg_double_intro (P : Prop) (hp : P) : ¬¬P := by
  sorry$code$,
    $sol$theorem neg_double_intro (P : Prop) (hp : P) : ¬¬P := by
  intro hnp
  exact hnp hp$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:02+00'
  ),
  (
    'exists-witness-basic',
    'معرفی شاهد عددی با use',
    'اثبات یک گزارهٔ وجودی ساده با انتخاب شاهد عددی مناسب.',
    $stmt$نشان دهید عددی طبیعی $x$ وجود دارد که در تساوی $x + 4 = 9$ صدق کند ($\exists x : \mathbb{N},\; x + 4 = 9$).$stmt$,
    'easy',
    array['use', 'rfl'],
    20,
    $code$theorem exists_witness_basic : ∃ x : Nat, x + 4 = 9 := by
  sorry$code$,
    $sol$theorem exists_witness_basic : ∃ x : Nat, x + 4 = 9 := by
  use 5
  rfl$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:03+00'
  ),
  (
    'iff-refl-basic',
    'هم‌ارزی بازتابی گزاره',
    'اثبات P ↔ P با تقسیم به دو استلزام توسط constructor.',
    $stmt$ثابت کنید هر گزارهٔ دلخواه $P$ با خودش هم‌ارز است: $P \leftrightarrow P$. از `constructor` و `intro` استفاده کنید.$stmt$,
    'easy',
    array['constructor', 'intro', 'exact'],
    20,
    $code$theorem iff_refl_basic (P : Prop) : P ↔ P := by
  sorry$code$,
    $sol$theorem iff_refl_basic (P : Prop) : P ↔ P := by
  constructor
  · intro hp
    exact hp
  · intro hp
    exact hp$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:04+00'
  ),
  (
    'simp-zero-one-basic',
    'ساده‌سازی خودکار با simp',
    'حذف صفر و یک اضافه در یک گام با تاکتیک simp.',
    $stmt$برای هر عدد طبیعی $a$، با کمک تاکتیک `simp` تساوی $(a + 0) \times 1 = 0 + a$ را اثبات کنید.$stmt$,
    'easy',
    array['simp'],
    20,
    $code$theorem simp_zero_one_basic (a : Nat) : (a + 0) * 1 = 0 + a := by
  sorry$code$,
    $sol$theorem simp_zero_one_basic (a : Nat) : (a + 0) * 1 = 0 + a := by
  simp$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:05+00'
  ),
  (
    'induction-zero-add-ex',
    'اثبات استقرایی 0 + n = n',
    'کاربرد استقرای ریاضی روی n بدون استفاده از لم آمادهٔ Nat.zero_add.',
    $stmt$با استفاده از **استقرای ریاضی** (`induction n with`) نشان دهید برای هر عدد طبیعی $n$ داریم $0 + n = n$.$stmt$,
    'medium',
    array['induction', 'rfl', 'rw', 'Nat.add_succ'],
    30,
    $code$theorem induction_zero_add_ex (n : Nat) : 0 + n = n := by
  sorry$code$,
    $sol$theorem induction_zero_add_ex (n : Nat) : 0 + n = n := by
  induction n with
  | zero =>
    rfl
  | succ k ih =>
    rw [Nat.add_succ, ih]$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:06+00'
  ),
  (
    'neg-exfalso-contra',
    'استنتاج از تناقض با exfalso',
    'نتیجه‌گیری گزارهٔ دلخواه Q از دو فرض متناقض P و ¬P.',
    $stmt$با فرض هم‌زمان $P$ و $\neg P$، نشان دهید هر گزارهٔ دلخواه $Q$ قابل اثبات است (از `exfalso` و `exact` یا از `contradiction` استفاده کنید).$stmt$,
    'medium',
    array['exfalso', 'exact', 'contradiction'],
    30,
    $code$theorem neg_exfalso_contra (P Q : Prop) (hp : P) (hnp : ¬P) : Q := by
  sorry$code$,
    $sol$theorem neg_exfalso_contra (P Q : Prop) (hp : P) (hnp : ¬P) : Q := by
  exfalso
  exact hnp hp$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:07+00'
  ),
  (
    'or-comm-cases-ex',
    'جابه‌جایی فصل با تحلیل حالت',
    'شکستن فرض P ∨ Q با rcases و بستن هر دو شاخه برای Q ∨ P.',
    $stmt$با تحلیل حالت روی فرض $P \lor Q$ (توسط `rcases h with hp | hq`)، تساوی منطقی $Q \lor P$ را اثبات کنید.$stmt$,
    'medium',
    array['rcases', 'left', 'right', 'exact'],
    30,
    $code$theorem or_comm_cases_ex (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by
  sorry$code$,
    $sol$theorem or_comm_cases_ex (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by
  rcases h with hp | hq
  · right
    exact hp
  · left
    exact hq$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:08+00'
  ),
  (
    'iff-symm-ex',
    'قرینگی رابطهٔ دوجهتی',
    'باز کردن فرض P ↔ Q و ساختن هم‌ارزی معکوس Q ↔ P.',
    $stmt$با فرض هم‌ارزی $P \leftrightarrow Q$، ثابت کنید $Q \leftrightarrow P$ نیز برقرار است.$stmt$,
    'medium',
    array['rcases', 'constructor', 'exact'],
    30,
    $code$theorem iff_symm_ex (P Q : Prop) (h : P ↔ Q) : Q ↔ P := by
  sorry$code$,
    $sol$theorem iff_symm_ex (P Q : Prop) (h : P ↔ Q) : Q ↔ P := by
  rcases h with ⟨mp, mpr⟩
  constructor
  · exact mpr
  · exact mp$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:09+00'
  ),
  (
    'have-chain-three',
    'زنجیرهٔ استنتاج با لم میانی have',
    'ساختن گام میانی Q با have و بستن هدف نهایی R.',
    $stmt$با فرض‌های $P$، $P \to Q$ و $Q \to R$، ابتدا با دستور `have` گزارهٔ میانی $Q$ را بسازید و سپس $R$ را نتیجه بگیرید.$stmt$,
    'medium',
    array['have', 'exact'],
    30,
    $code$theorem have_chain_three (P Q R : Prop) (hp : P) (hpq : P → Q) (hqr : Q → R) : R := by
  sorry$code$,
    $sol$theorem have_chain_three (P Q R : Prop) (hp : P) (hpq : P → Q) (hqr : Q → R) : R := by
  have hq : Q := hpq hp
  exact hqr hq$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:10+00'
  ),
  (
    'induction-add-assoc-ex',
    'شرکت‌پذیری جمع با استقرا',
    'اثبات (a + b) + c = a + (b + c) با استقرا روی c.',
    $stmt$برای اعداد طبیعی دلخواه $a, b, c$، با استقرا روی $c$ و لم `Nat.add_succ` شرکت‌پذیری جمع $(a + b) + c = a + (b + c)$ را اثبات کنید.$stmt$,
    'hard',
    array['induction', 'rw', 'Nat.add_zero', 'Nat.add_succ'],
    40,
    $code$theorem induction_add_assoc_ex (a b c : Nat) : (a + b) + c = a + (b + c) := by
  sorry$code$,
    $sol$theorem induction_add_assoc_ex (a b c : Nat) : (a + b) + c = a + (b + c) := by
  induction c with
  | zero =>
    rw [Nat.add_zero, Nat.add_zero]
  | succ k ih =>
    rw [Nat.add_succ, Nat.add_succ, Nat.add_succ, ih]$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:11+00'
  ),
  (
    'induction-zero-mul-ex',
    'ضرب صفر از چپ با استقرا',
    'ترکیب induction با Nat.mul_succ و Nat.add_zero برای 0 * n = 0.',
    $stmt$با استقرا روی $n$ و ترکیب لم‌های `Nat.mul_succ` و `Nat.add_zero` نشان دهید برای هر عدد طبیعی $n$ داریم $0 \times n = 0$.$stmt$,
    'hard',
    array['induction', 'rfl', 'rw', 'Nat.mul_succ', 'Nat.add_zero'],
    40,
    $code$theorem induction_zero_mul_ex (n : Nat) : 0 * n = 0 := by
  sorry$code$,
    $sol$theorem induction_zero_mul_ex (n : Nat) : 0 * n = 0 := by
  induction n with
  | zero =>
    rfl
  | succ k ih =>
    rw [Nat.mul_succ, Nat.add_zero]
    exact ih$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:12+00'
  ),
  (
    'exists-unpack-shift',
    'استخراج شاهد و بازنویسی در فرض',
    'باز کردن فرض وجودی با rcases، ساده‌سازی با at h و تحویل شاهد.',
    $stmt$با فرض $\exists n : \mathbb{N},\; n + 0 = 7$، شاهد را با `rcases` استخراج کنید، فرضش را ساده کنید و نشان دهید $\exists m : \mathbb{N},\; m = 7$.$stmt$,
    'hard',
    array['rcases', 'use', 'rw', 'exact'],
    40,
    $code$theorem exists_unpack_shift (h : ∃ n : Nat, n + 0 = 7) : ∃ m : Nat, m = 7 := by
  sorry$code$,
    $sol$theorem exists_unpack_shift (h : ∃ n : Nat, n + 0 = 7) : ∃ m : Nat, m = 7 := by
  rcases h with ⟨k, hk⟩
  use k
  rw [Nat.add_zero] at hk
  exact hk$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:13+00'
  ),
  (
    'iff-and-comm-ex',
    'هم‌ارزی جابه‌جایی عطف',
    'اثبات (P ∧ Q) ↔ (Q ∧ P) با constructor و rcases.',
    $stmt$نشان دهید عطف دو گزارهٔ دلخواه $P$ و $Q$ دوطرفه جابه‌جایی‌پذیر است: $(P \land Q) \leftrightarrow (Q \land P)$.$stmt$,
    'hard',
    array['constructor', 'intro', 'rcases', 'exact'],
    40,
    $code$theorem iff_and_comm_ex (P Q : Prop) : (P ∧ Q) ↔ (Q ∧ P) := by
  sorry$code$,
    $sol$theorem iff_and_comm_ex (P Q : Prop) : (P ∧ Q) ↔ (Q ∧ P) := by
  constructor
  · intro h
    rcases h with ⟨hp, hq⟩
    exact ⟨hq, hp⟩
  · intro h
    rcases h with ⟨hq, hp⟩
    exact ⟨hp, hq⟩$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:14+00'
  ),
  (
    'have-with-rw-at',
    'ترکیب have و بازنویسی درون فرض',
    'ساده‌سازی فرض با rw at h و استفاده از لم میانی have.',
    $stmt$با فرض $a + 0 = b \times 1$ و هدف $(a + 0) + 0 = b$، ابتدا فرض `h` را با `at h` تمیز کنید و سپس با `have` یا `rw` هدف را ببندید.$stmt$,
    'hard',
    array['rw', 'have', 'exact'],
    40,
    $code$theorem have_with_rw_at (a b : Nat) (h : a + 0 = b * 1) : (a + 0) + 0 = b := by
  sorry$code$,
    $sol$theorem have_with_rw_at (a b : Nat) (h : a + 0 = b * 1) : (a + 0) + 0 = b := by
  rw [Nat.add_zero, Nat.mul_one] at h
  have h1 : a + 0 = b := by
    rw [Nat.add_zero]
    exact h
  rw [Nat.add_zero, h1]$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:15+00'
  ),
  (
    'induction-add-comm-ex',
    'جابه‌جایی جمع با استقرا',
    'اثبات a + b = b + a با استقرا روی b و چهار لم بازگشتی.',
    $stmt$خاصیت جابه‌جایی جمع ($a + b = b + a$) را با استقرا روی $b$ و استفاده از لم‌های `Nat.add_zero`، `Nat.zero_add`، `Nat.add_succ` و `Nat.succ_add` ثابت کنید.$stmt$,
    'expert',
    array['induction', 'rw', 'Nat.add_succ', 'Nat.succ_add'],
    50,
    $code$theorem induction_add_comm_ex (a b : Nat) : a + b = b + a := by
  sorry$code$,
    $sol$theorem induction_add_comm_ex (a b : Nat) : a + b = b + a := by
  induction b with
  | zero =>
    rw [Nat.add_zero, Nat.zero_add]
  | succ k ih =>
    rw [Nat.add_succ, Nat.succ_add, ih]$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:16+00'
  ),
  (
    'induction-one-mul-ex',
    'ضرب یک از چپ با استقرا',
    'اثبات استقرایی 1 * n = n با استفاده از Nat.mul_succ و ih.',
    $stmt$با استقرا روی عدد طبیعی $n$ نشان دهید عدد $1$ از سمت چپ عنصر همانی ضرب است: $1 \times n = n$.$stmt$,
    'expert',
    array['induction', 'rfl', 'rw', 'Nat.mul_succ'],
    50,
    $code$theorem induction_one_mul_ex (n : Nat) : 1 * n = n := by
  sorry$code$,
    $sol$theorem induction_one_mul_ex (n : Nat) : 1 * n = n := by
  induction n with
  | zero =>
    rfl
  | succ k ih =>
    rw [Nat.mul_succ, ih]$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:17+00'
  ),
  (
    'neg-contrapositive-ex',
    'عکس نقیض استلزام',
    'اثبات (P → Q) → ¬Q → ¬P با زنجیره‌سازی نقیض و استلزام.',
    $stmt$قانون **عکس نقیض** را اثبات کنید: اگر $P \to Q$ و $\neg Q$ برقرار باشند، آنگاه $\neg P$ نتیجه می‌شود ($(P \to Q) \to \neg Q \to \neg P$).$stmt$,
    'expert',
    array['intro', 'have', 'exact'],
    50,
    $code$theorem neg_contrapositive_ex (P Q : Prop) : (P → Q) → ¬Q → ¬P := by
  sorry$code$,
    $sol$theorem neg_contrapositive_ex (P Q : Prop) : (P → Q) → ¬Q → ¬P := by
  intro hpq hnq hp
  have hq : Q := hpq hp
  exact hnq hq$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:18+00'
  ),
  (
    'forall-exists-add-zero',
    'ترکیب سور عمومی، وجودی و simp',
    'اثبات ∀ n : Nat, ∃ m : Nat, m * 1 + 0 = n با intro، use و simp.',
    $stmt$با ترکیب سور عمومی، سور وجودی و ساده‌سازی حسابی نشان دهید: $\forall n : \mathbb{N},\; \exists m : \mathbb{N},\; m \times 1 + 0 = n$.$stmt$,
    'expert',
    array['intro', 'use', 'simp'],
    50,
    $code$theorem forall_exists_add_zero : ∀ n : Nat, ∃ m : Nat, m * 1 + 0 = n := by
  sorry$code$,
    $sol$theorem forall_exists_add_zero : ∀ n : Nat, ∃ m : Nat, m * 1 + 0 = n := by
  intro n
  use n
  simp$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:19+00'
  ),
  (
    'capstone-iff-have-or',
    'چالش ترکیبی دوجهتی، have و فصل',
    'ترکیب rcases روی ↔، لم میانی have، عطف و فصل منطقی.',
    $stmt$با فرض‌های $P \leftrightarrow Q$، $Q \to R$ و $P$، ثابت کنید گزارهٔ ترکیبی $R \land (Q \lor S)$ برقرار است.$stmt$,
    'expert',
    array['rcases', 'have', 'constructor', 'left', 'exact'],
    50,
    $code$theorem capstone_iff_have_or (P Q R S : Prop) (h : P ↔ Q) (hqr : Q → R) (hp : P) : R ∧ (Q ∨ S) := by
  sorry$code$,
    $sol$theorem capstone_iff_have_or (P Q R S : Prop) (h : P ↔ Q) (hqr : Q → R) (hp : P) : R ∧ (Q ∨ S) := by
  rcases h with ⟨mp, mpr⟩
  have hq : Q := mp hp
  constructor
  · exact hqr hq
  · left
    exact hq$sol$,
    null,
    true,
    timestamptz '2026-12-04 12:00:20+00'
  )
on conflict (slug) do update set
  title = excluded.title,
  summary = excluded.summary,
  statement = excluded.statement,
  difficulty = excluded.difficulty,
  tactics = excluded.tactics,
  xp_reward = excluded.xp_reward,
  starter_code = excluded.starter_code,
  solution_code = excluded.solution_code,
  steps = null,
  is_published = excluded.is_published;

commit;
