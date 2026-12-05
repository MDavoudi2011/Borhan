-- End-of-Unit Review & Exam Nodes (`lesson_kind = 'exam'`, Units 0-5) + Secure `unlock_via_unit_exam` RPC
-- Transaction-safe atomic upsert migration (zero downtime, zero destructive deletes).

begin;

-- 1. Distinguish regular lessons from unit review/exam nodes
alter table public.lessons
  add column if not exists lesson_kind text not null default 'lesson';

alter table public.lessons
  drop constraint if exists lessons_lesson_kind_check;

alter table public.lessons
  add constraint lessons_lesson_kind_check
  check (lesson_kind in ('lesson', 'exam'));

-- 2. Secure SECURITY DEFINER RPC for unlocking chapters via jump-ahead unit exam
create or replace function public.unlock_via_unit_exam(p_target_lesson_slug text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_target_unit_order integer;
  v_target_lesson_order integer;
  v_curr_slug text;
  v_curr_unit_order integer;
  v_curr_lesson_order integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  if nullif(trim(coalesce(p_target_lesson_slug, '')), '') is null then
    raise exception 'invalid_target_lesson';
  end if;

  select u.order_index, l.order_index
  into v_target_unit_order, v_target_lesson_order
  from public.lessons l
  join public.units u on u.id = l.unit_id
  where l.slug = p_target_lesson_slug
    and l.is_published = true
    and l.coming_soon = false
    and u.is_published = true
    and u.coming_soon = false;

  if v_target_unit_order is null then
    raise exception 'invalid_target_lesson';
  end if;

  select p.placement_lesson_slug
  into v_curr_slug
  from public.profiles p
  where p.id = v_user_id;

  if v_curr_slug is not null then
    select u.order_index, l.order_index
    into v_curr_unit_order, v_curr_lesson_order
    from public.lessons l
    join public.units u on u.id = l.unit_id
    where l.slug = v_curr_slug
      and l.is_published = true
      and l.coming_soon = false
      and u.is_published = true
      and u.coming_soon = false;
  end if;

  -- Never downgrade a learner who has already unlocked further ahead
  if v_curr_unit_order is not null and (
    v_curr_unit_order > v_target_unit_order
    or (v_curr_unit_order = v_target_unit_order and v_curr_lesson_order >= v_target_lesson_order)
  ) then
    return v_curr_slug;
  end if;

  insert into public.profiles (
    id,
    placement_lesson_slug,
    updated_at
  )
  values (
    v_user_id,
    p_target_lesson_slug,
    now()
  )
  on conflict (id) do update
    set placement_lesson_slug = excluded.placement_lesson_slug,
        updated_at = now();

  return p_target_lesson_slug;
end;
$$;

revoke all on function public.unlock_via_unit_exam(text) from public;
grant execute on function public.unlock_via_unit_exam(text) to authenticated;

-- 3. Upsert 6 End-of-Unit Review & Exam lessons (`unit-0-exam` .. `unit-5-exam`)
insert into public.lessons (
  unit_id,
  slug,
  order_index,
  title,
  short_title,
  summary,
  xp_reward,
  steps,
  coming_soon,
  is_published,
  lesson_kind
)
values
  (
    (select id from public.units where slug = 'unit-0'),
    'unit-0-exam',
    4,
    'مرور و آزمون فصل ۰',
    'مرور و آزمون',
    'مرور سریع مفاهیم پایهٔ Lean 4 و دو اثبات کوتاه برای ورود به فصل ۱.',
    40,
    $json$[
  {
    "id": "u0-exam-recap",
    "type": "concept",
    "title": "مرور سریع مفاهیم فصل ۰",
    "prompt": "پیش از شروع آزمون پایان فصل، کلیدی‌ترین مفاهیم این فصل را در یک نگاه مرور می‌کنیم:",
    "body": [
      "**اثبات صوری** یعنی تبدیل استدلال ریاضی به گام‌های دقیق و قابل بررسی توسط رایانه؛ به‌طوری‌که Lean 4 صحت هر گام را تضمین کند.",
      "علامت دوتقطه `:` نوع هر داده یا گزاره را مشخص می‌کند (مثل `n : Nat` برای عدد طبیعی و `P : Prop` برای گزارهٔ منطقی). در پنل وضعیت اثبات، خطوط بالایی **فرض‌ها** هستند و خط زیر علامت `⊢` **هدف** فعلی ماست."
    ],
    "proofTitle": "نمایش ساختار فرض‌ها و هدف",
    "proofState": {
      "hypotheses": [
        { "name": "P", "type": "Prop" },
        { "name": "hp", "type": "P" }
      ],
      "goal": "P",
      "codeLines": [
        "example (P : Prop) (hp : P) : P := by",
        "  exact hp"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "وقتی `⊢` دقیقاً برابر یک فرض باشد یا دو طرف تساوی یکسان باشند، بستن هدف تنها با یک تاکتیک ساده انجام می‌شود."
  },
  {
    "id": "u0-exam-q1",
    "type": "code-write",
    "title": "آزمون ۱: بستن تساوی عددی",
    "prompt": "برای محک زدن درک از اولین تساوی در Lean 4، دستور `rfl` را جایگزین `sorry` کنید تا تساوی $4 + 3 = 7$ اثبات شود.",
    "starterCode": "theorem exam_u0_arith : 4 + 3 = 7 := by\n  sorry",
    "solutionCode": "theorem exam_u0_arith : 4 + 3 = 7 := by\n  rfl",
    "successMessage": "آفرین! هر دو طرف پس از محاسبه دقیقاً برابر $7$ شدند و با `rfl` اثبات پایان یافت.",
    "hint": "خط `sorry` را با تاکتیک `rfl` جایگزین کنید."
  },
  {
    "id": "u0-exam-q2",
    "type": "code-write",
    "title": "آزمون ۲: پاسخ مستقیم با فرض موجود",
    "prompt": "فرض `hp : P` دقیقاً همان هدفی است که پس از `⊢` قرار دارد. با تاکتیک `exact` اثبات را کامل کنید.",
    "starterCode": "theorem exam_u0_exact (P : Prop) (hp : P) : P := by\n  sorry",
    "solutionCode": "theorem exam_u0_exact (P : Prop) (hp : P) : P := by\n  exact hp",
    "successMessage": "عالی بود! فرض `hp` دقیقاً با هدف `P` منطبق بود و پروندهٔ فصل ۰ بسته شد.",
    "hint": "بنویسید `exact hp` تا هدف دقیقاً با فرض `hp` بسته شود."
  }
]$json$::jsonb,
    false,
    true,
    'exam'
  ),
  (
    (select id from public.units where slug = 'unit-1'),
    'unit-1-exam',
    7,
    'مرور و آزمون فصل ۱',
    'مرور و آزمون',
    'جمع‌بندی تساوی، بازنویسی مستقیم و معکوس و لم‌های اعداد طبیعی برای باز کردن فصل ۲.',
    50,
    $json$[
  {
    "id": "u1-exam-recap",
    "type": "concept",
    "title": "مرور ابزارهای فصل ۱",
    "prompt": "در این فصل یاد گرفتیم چگونه تساوی‌ها را مرحله‌به‌مرحله ساده کنیم و به هم پیوند دهیم:",
    "body": [
      "• تاکتیک `rfl` تساوی‌های یکسان پس از ساده‌سازی و `exact h` هدف منطبق با فرض را می‌بندد.",
      "• تاکتیک `rw [h]` طرف چپ فرض `h` را در هدف با طرف راست جایگزین می‌کند و `rw [← h]` برعکس عمل می‌کند؛ همچنین می‌توانیم چند بازنویسی را درون براکت زنجیر کنیم: `rw [Nat.add_zero, h1, ← h2]`.",
      "• لم‌های آمادهٔ `Nat.add_zero`، `Nat.zero_add`، `Nat.mul_one` و `Nat.one_mul` صفر و یکِ همانی را حذف می‌کنند."
    ],
    "proofTitle": "الگوی بازنویسی زنجیره‌ای",
    "proofState": {
      "hypotheses": [
        { "name": "a b c", "type": "Nat" },
        { "name": "h1", "type": "a = b" },
        { "name": "h2", "type": "c = b" }
      ],
      "goal": "c = c",
      "codeLines": [
        "example (a b c : Nat) (h1 : a = b) (h2 : c = b) : a + 0 = c := by",
        "  rw [Nat.add_zero, h1, ← h2]"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "ترکیب لم‌های `Nat` با بازنویسی مستقیم و معکوس `←` اغلب هدف را خودکار به `x = x` می‌رساند."
  },
  {
    "id": "u1-exam-q1",
    "type": "code-write",
    "title": "آزمون ۱: زنجیرهٔ تساوی مستقیم و معکوس",
    "prompt": "با حذف صفر با `Nat.add_zero` و سپس ترکیب `h1` و بازنویسی معکوس `← h2` نشان دهید `a + 0 = c` است.",
    "starterCode": "theorem exam_u1_chain (a b c : Nat) (h1 : a = b) (h2 : c = b) : a + 0 = c := by\n  sorry",
    "solutionCode": "theorem exam_u1_chain (a b c : Nat) (h1 : a = b) (h2 : c = b) : a + 0 = c := by\n  rw [Nat.add_zero, h1, ← h2]",
    "successMessage": "فوق‌العاده! زنجیرهٔ بازنویسی به‌درستی دو طرف را به `c = c` رساند و اثبات کامل شد.",
    "hint": "می‌توانید بنویسید `rw [Nat.add_zero, h1, ← h2]`."
  },
  {
    "id": "u1-exam-q2",
    "type": "code-write",
    "title": "آزمون ۲: ساده‌سازی و جایگذاری در جمع",
    "prompt": "با فرض `h : a = b` ثابت کنید `(a + 0) + b = b + b` برقرار است.",
    "starterCode": "theorem exam_u1_nat (a b : Nat) (h : a = b) : (a + 0) + b = b + b := by\n  sorry",
    "solutionCode": "theorem exam_u1_nat (a b : Nat) (h : a = b) : (a + 0) + b = b + b := by\n  rw [Nat.add_zero, h]",
    "successMessage": "دقیقاً درست است! با حذف $+0$ و جایگذاری `h` دو طرف یکسان شدند.",
    "hint": "ابتدا `Nat.add_zero` را اعمال کنید و سپس `h` را بازنویسی کنید."
  },
  {
    "id": "u1-exam-q3",
    "type": "code-write",
    "title": "آزمون ۳: همانی ضرب و بازنویسی معکوس",
    "prompt": "با فرض `h : y = x` ثابت کنید `x * 1 = y` برقرار است.",
    "starterCode": "theorem exam_u1_mul (x y : Nat) (h : y = x) : x * 1 = y := by\n  sorry",
    "solutionCode": "theorem exam_u1_mul (x y : Nat) (h : y = x) : x * 1 = y := by\n  rw [Nat.mul_one, ← h]",
    "successMessage": "آفرین! هر سه بخش فصل ۱ را با تسلط کامل گذراندید.",
    "hint": "از `Nat.mul_one` برای حذف ضرب در $1$ و از `← h` برای هم‌نام کردن دو طرف استفاده کنید."
  }
]$json$::jsonb,
    false,
    true,
    'exam'
  ),
  (
    (select id from public.units where slug = 'unit-2'),
    'unit-2-exam',
    6,
    'مرور و آزمون فصل ۲',
    'مرور و آزمون',
    'جمع‌بندی استلزام، سور عمومی، عطف و فصل منطقی برای ورود به فصل ۳.',
    50,
    $json$[
  {
    "id": "u2-exam-recap",
    "type": "concept",
    "title": "مرور ابزارهای استنتاج منطقی",
    "prompt": "در فصل ۲ با پیوندهای منطقی و سور عمومی آشنا شدیم:",
    "body": [
      "• برای اثبات استلزام `P → Q` یا سور `∀ x, ...` با `intro h` مقدمه یا متغیر را به بخش فرض‌ها می‌آوریم.",
      "• برای استفاده از یک استلزام می‌توانیم با `apply f` هدف را به پیش‌نیاز آن عقب ببریم یا مستقیماً بنویسیم `exact f h`.",
      "• برای عطف `P ∧ Q`: در هدف با `constructor` دو زیرهدف می‌سازیم و در فرض با `rcases h with ⟨hp, hq⟩` آن را باز می‌کنیم. برای فصل `P ∨ Q` در هدف با `left` یا `right` شاخه را انتخاب می‌کنیم."
    ],
    "proofTitle": "باز کردن و ساختن عطف منطقی",
    "proofState": {
      "hypotheses": [
        { "name": "P Q", "type": "Prop" },
        { "name": "h", "type": "P ∧ Q" }
      ],
      "goal": "Q ∧ P",
      "codeLines": [
        "example (P Q : Prop) (h : P ∧ Q) : Q ∧ P := by",
        "  rcases h with ⟨hp, hq⟩",
        "  constructor",
        "  · exact hq",
        "  · exact hp"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "takeaway": "هماهنگی بین `intro`، `apply`، `constructor`، `rcases` و `left`/`right` پایهٔ کل منطق گزاره‌هاست."
  },
  {
    "id": "u2-exam-q1",
    "type": "code-write",
    "title": "آزمون ۱: زنجیرهٔ استلزام",
    "prompt": "با داشتن `hpq : P → Q` و `hqr : Q → R`، گزارهٔ `P → R` را ثابت کنید.",
    "starterCode": "theorem exam_u2_imp (P Q R : Prop) (hpq : P → Q) (hqr : Q → R) : P → R := by\n  sorry",
    "solutionCode": "theorem exam_u2_imp (P Q R : Prop) (hpq : P → Q) (hqr : Q → R) : P → R := by\n  intro hp\n  apply hqr\n  exact hpq hp",
    "successMessage": "عالی! استلزام تودرتو با زنجیرهٔ تمیز بسته شد.",
    "hint": "ابتدا `intro hp` بزنید، سپس `apply hqr` و در نهایت `exact hpq hp` را بنویسید."
  },
  {
    "id": "u2-exam-q2",
    "type": "code-write",
    "title": "آزمون ۲: جابه‌جایی عطف منطقی",
    "prompt": "فرض `h : P ∧ Q` را باز کنید و `Q ∧ P` را بسازید.",
    "starterCode": "theorem exam_u2_and (P Q : Prop) (h : P ∧ Q) : Q ∧ P := by\n  sorry",
    "solutionCode": "theorem exam_u2_and (P Q : Prop) (h : P ∧ Q) : Q ∧ P := by\n  rcases h with ⟨hp, hq⟩\n  constructor\n  · exact hq\n  · exact hp",
    "successMessage": "دقیق! عطف را باز کردید و در ترتیب معکوس دوباره ساختید.",
    "hint": "با `rcases h with ⟨hp, hq⟩` دو فرض بگیرید و با `constructor` دو شاخه را ببندید."
  },
  {
    "id": "u2-exam-q3",
    "type": "code-write",
    "title": "آزمون ۳: ساختن فصل منطقی",
    "prompt": "با فرض `hp : P` شاخهٔ درستِ هدف `Q ∨ P` را انتخاب و اثبات را تمام کنید.",
    "starterCode": "theorem exam_u2_or (P Q : Prop) (hp : P) : Q ∨ P := by\n  sorry",
    "solutionCode": "theorem exam_u2_or (P Q : Prop) (hp : P) : Q ∨ P := by\n  right\n  exact hp",
    "successMessage": "تبریک! آزمون فصل ۲ را با موفقیت گذراندید.",
    "hint": "گزارهٔ `P` در سمت راست `∨` قرار دارد؛ بنابراین از `right` استفاده کنید."
  }
]$json$::jsonb,
    false,
    true,
    'exam'
  ),
  (
    (select id from public.units where slug = 'unit-3'),
    'unit-3-exam',
    5,
    'مرور و آزمون فصل ۳',
    'مرور و آزمون',
    'مرور ساختار اعداد طبیعی و دو اثبات استقرایی برای باز کردن فصل ۴.',
    60,
    $json$[
  {
    "id": "u3-exam-recap",
    "type": "concept",
    "title": "مرور استقرای ریاضی در Lean 4",
    "prompt": "برای اثبات قضایای همگانی روی `Nat` که به ازای همهٔ $n$ برقرارند، از ساختار بازگشتی استفاده می‌کنیم:",
    "body": [
      "• دستور `induction n with` مسئله را به دو زیرهدف تقسیم می‌کند: حالت پایه `| zero => ...` و گام استقرا `| succ k ih => ...` که در آن `ih` فرض استقرا برای `k` است.",
      "• همراهان همیشگی استقرا روی جمع و ضرب عبارت‌اند از: `Nat.add_zero`، `Nat.add_succ`، `Nat.mul_zero` و `Nat.mul_succ`."
    ],
    "proofTitle": "الگوی استاندارد induction",
    "proofState": {
      "hypotheses": [
        { "name": "k", "type": "Nat" },
        { "name": "ih", "type": "0 + k = k" }
      ],
      "goal": "0 + Nat.succ k = Nat.succ k",
      "codeLines": [
        "induction n with",
        "| zero => rw [Nat.add_zero]",
        "| succ k ih => rw [Nat.add_succ, ih]"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "takeaway": "در گام `succ k ih` کافی است با `Nat.add_succ` یا `Nat.mul_succ` عبارت را بشکنید تا جای `ih` پیدا شود."
  },
  {
    "id": "u3-exam-q1",
    "type": "code-write",
    "title": "آزمون ۱: صفر همانی چپ برای جمع",
    "prompt": "قضیهٔ `0 + n = n` را با استقرا روی `n` ثابت کنید.",
    "starterCode": "theorem exam_u3_zero_add (n : Nat) : 0 + n = n := by\n  sorry",
    "solutionCode": "theorem exam_u3_zero_add (n : Nat) : 0 + n = n := by\n  induction n with\n  | zero =>\n    rw [Nat.add_zero]\n  | succ k ih =>\n    rw [Nat.add_succ, ih]",
    "successMessage": "عالی بود! حالت پایه و گام استقرا هر دو بی‌نقص بسته شدند.",
    "hint": "از `induction n with` و سپس `Nat.add_zero` در پایه و `Nat.add_succ, ih` در گام تالی استفاده کنید."
  },
  {
    "id": "u3-exam-q2",
    "type": "code-write",
    "title": "آزمون ۲: ضرب صفر از سمت چپ",
    "prompt": "با استقرا روی `n` ثابت کنید `0 * n = 0` برقرار است.",
    "starterCode": "theorem exam_u3_zero_mul (n : Nat) : 0 * n = 0 := by\n  sorry",
    "solutionCode": "theorem exam_u3_zero_mul (n : Nat) : 0 * n = 0 := by\n  induction n with\n  | zero =>\n    rw [Nat.mul_zero]\n  | succ k ih =>\n    rw [Nat.mul_succ, ih, Nat.add_zero]",
    "successMessage": "فوق‌العاده! بر استقرای ریاضی روی جمع و ضرب مسلط شدید.",
    "hint": "در شاخهٔ `succ k ih` بنویسید `rw [Nat.mul_succ, ih, Nat.add_zero]`."
  }
]$json$::jsonb,
    false,
    true,
    'exam'
  ),
  (
    (select id from public.units where slug = 'unit-4'),
    'unit-4-exam',
    5,
    'مرور و آزمون فصل ۴',
    'مرور و آزمون',
    'جمع‌بندی نقیض، تحلیل حالت، هم‌ارزی دوجهتی و سور وجودی برای ورود به فصل ۵.',
    60,
    $json$[
  {
    "id": "u4-exam-recap",
    "type": "concept",
    "title": "مرور ابزارهای منطق کامل و سور وجودی",
    "prompt": "در فصل ۴ مجموعه تاکتیک‌های خود را برای کل منطق گزاره‌ها و سورهای وجودی کامل کردیم:",
    "body": [
      "• **نقیض و تناقض:** گزارهٔ `¬P` همان `P → False` است؛ با `exfalso` هدف را به `False` تبدیل می‌کنیم و از تناقض با `contradiction` یا `exact hnp hp` می‌بندیم.",
      "• **تحلیل حالت و دوجهتی:** فرض `h : P ∨ Q` را با `rcases h with hp | hq` و هم‌ارزی `P ↔ Q` را در هدف با `constructor` یا در فرض با `rcases h with ⟨mp, mpr⟩` مدیریت می‌کنیم.",
      "• **سور وجودی (`∃`):** برای اثبات در هدف با `use v` شاهد معرفی می‌کنیم و در فرض با `rcases h with ⟨x, hx⟩` شاهد و ویژگی را استخراج می‌کنیم."
    ],
    "proofTitle": "معرفی شاهد با تاکتیک use",
    "proofState": {
      "hypotheses": [{ "name": "n", "type": "Nat" }],
      "goal": "n + 0 = n",
      "codeLines": [
        "example (n : Nat) : ∃ k : Nat, n + k = n := by",
        "  use 0",
        "  rw [Nat.add_zero]"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "takeaway": "ترکیب `rcases` و `use` همراه با `exfalso` کل جعبهٔ ابزار منطقی Lean 4 را تکمیل می‌کند."
  },
  {
    "id": "u4-exam-q1",
    "type": "code-write",
    "title": "آزمون ۱: استنتاج از تناقض",
    "prompt": "با داشتن `hp : P` و `hnp : ¬P`، هدف دلخواه `Q` را اثبات کنید.",
    "starterCode": "theorem exam_u4_contra (P Q : Prop) (hp : P) (hnp : ¬P) : Q := by\n  sorry",
    "solutionCode": "theorem exam_u4_contra (P Q : Prop) (hp : P) (hnp : ¬P) : Q := by\n  exfalso\n  exact hnp hp",
    "successMessage": "آفرین! با `exfalso` هدف را به تناقض برگرداندید و پرونده را بستید.",
    "hint": "با `exfalso` هدف را به `False` تغییر دهید و سپس از `hnp hp` استفاده کنید."
  },
  {
    "id": "u4-exam-q2",
    "type": "code-write",
    "title": "آزمون ۲: تحلیل حالت روی «یا»",
    "prompt": "با تحلیل حالت روی `h : P ∨ Q`، هم‌ارزی جابه‌جایی آن `Q ∨ P` را ثابت کنید.",
    "starterCode": "theorem exam_u4_or_comm (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by\n  sorry",
    "solutionCode": "theorem exam_u4_or_comm (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by\n  rcases h with hp | hq\n  · right\n    exact hp\n  · left\n    exact hq",
    "successMessage": "بسیار تمیز! هر دو شاخهٔ فصل منطقی به‌درستی مدیریت شدند.",
    "hint": "با `rcases h with hp | hq` دو حالت بسازید و در اولی `right` و در دومی `left` بزنید."
  },
  {
    "id": "u4-exam-q3",
    "type": "code-write",
    "title": "آزمون ۳: معرفی شاهد وجودی",
    "prompt": "نشان دهید عددی طبیعی `k` وجود دارد که `n + k = n` باشد.",
    "starterCode": "theorem exam_u4_exists (n : Nat) : ∃ k : Nat, n + k = n := by\n  sorry",
    "solutionCode": "theorem exam_u4_exists (n : Nat) : ∃ k : Nat, n + k = n := by\n  use 0\n  rw [Nat.add_zero]",
    "successMessage": "عالی! آزمون فصل ۴ تکمیل شد و اکنون آمادهٔ فصل آخر هستید.",
    "hint": "شاهد `0` را با `use 0` معرفی کنید و سپس از `Nat.add_zero` کمک بگیرید."
  }
]$json$::jsonb,
    false,
    true,
    'exam'
  ),
  (
    (select id from public.units where slug = 'unit-5'),
    'unit-5-exam',
    4,
    'مرور و آزمون جامع پایانی',
    'آزمون جامع',
    'مرور گام‌های میانی، بازنویسی در فرض و ساده‌سازی خودکار به همراه سه اثبات پایانی دوره.',
    75,
    $json$[
  {
    "id": "u5-exam-recap",
    "type": "concept",
    "title": "مرور تاکتیک‌های ساختاردهی اثبات",
    "prompt": "در فصل پایانی، مهارت نوشتن اثبات‌های خوانا و ترکیبی را تمرین کردیم:",
    "body": [
      "• با `have hq : Q := ...` حقایق میانی را به فرض‌ها می‌افزاییم تا مسیر اثبات روشن و کوتاه شود.",
      "• با `rw [...] at h` تساوی‌ها و لم‌ها را مستقیماً درون یک فرض `h` اعمال می‌کنیم و با `simp` ساده‌سازی‌های تکراری را می‌بندیم.",
      "• در آزمون نهایی، ترکیبی از `have`، `rw at`، `rcases` و ساخت عطف/فصل را روی سه قضیهٔ واقعی پیاده می‌کنید."
    ],
    "proofTitle": "استنتاج میانی با have",
    "proofState": {
      "hypotheses": [
        { "name": "hp", "type": "P" },
        { "name": "hpq", "type": "P → Q" },
        { "name": "hq", "type": "Q" }
      ],
      "goal": "R",
      "codeLines": [
        "have hq : Q := hpq hp",
        "exact hqr hq"
      ],
      "activeLine": 1,
      "accomplished": false
    },
    "takeaway": "ترکیب لم‌های میانی (`have`) با تحلیل فرض‌ها و بازنویسی، اثبات‌های پیچیده را به گام‌های ساده می‌شکند."
  },
  {
    "id": "u5-exam-q1",
    "type": "code-write",
    "title": "آزمون ۱: لم میانی با have",
    "prompt": "ابتدا با `have hq : Q := hpq hp` گزارهٔ میانی `Q` را به فرض‌ها اضافه کنید و سپس `R` را ببندید.",
    "starterCode": "theorem exam_u5_have (P Q R : Prop) (hp : P) (hpq : P → Q) (hqr : Q → R) : R := by\n  sorry",
    "solutionCode": "theorem exam_u5_have (P Q R : Prop) (hp : P) (hpq : P → Q) (hqr : Q → R) : R := by\n  have hq : Q := hpq hp\n  exact hqr hq",
    "successMessage": "بسیار دقیق! استفاده از گام میانی `have` استدلال را کاملاً شفاف کرد.",
    "hint": "خط اول `have hq : Q := hpq hp` و خط دوم `exact hqr hq` را بنویسید."
  },
  {
    "id": "u5-exam-q2",
    "type": "code-write",
    "title": "آزمون ۲: بازنویسی درون فرض",
    "prompt": "فرض `h : 0 + a = b` را با `Nat.zero_add` ساده کنید تا مستقیماً `a = b` شود.",
    "starterCode": "theorem exam_u5_rw_at (a b : Nat) (h : 0 + a = b) : a = b := by\n  sorry",
    "solutionCode": "theorem exam_u5_rw_at (a b : Nat) (h : 0 + a = b) : a = b := by\n  rw [Nat.zero_add] at h\n  exact h",
    "successMessage": "عالی! فرض با `at h` مستقیم بازنویسی شد و هدف را بست.",
    "hint": "از دستور `rw [Nat.zero_add] at h` استفاده کنید."
  },
  {
    "id": "u5-exam-q3",
    "type": "code-write",
    "title": "آزمون نهایی: ترکیب دوجهتی، have و فصل",
    "prompt": "از هم‌ارزی `h : P ↔ Q`، فرض `hp : P` و `hqr : Q → R` استفاده کنید تا `R ∧ (Q ∨ P)` ثابت شود.",
    "starterCode": "theorem exam_u5_capstone (P Q R : Prop) (h : P ↔ Q) (hp : P) (hqr : Q → R) : R ∧ (Q ∨ P) := by\n  sorry",
    "solutionCode": "theorem exam_u5_capstone (P Q R : Prop) (h : P ↔ Q) (hp : P) (hqr : Q → R) : R ∧ (Q ∨ P) := by\n  rcases h with ⟨mp, mpr⟩\n  have hq : Q := mp hp\n  constructor\n  · exact hqr hq\n  · left\n    exact hq",
    "successMessage": "تبریک! تمام دورهٔ برهان را با تسلط کامل به پایان رساندید.",
    "hint": "با `rcases h with ⟨mp, mpr⟩` استلزام‌ها را بگیرید، با `have hq : Q := mp hp` گزارهٔ `Q` را بسازید و با `constructor` هر دو بخش را ببندید."
  }
]$json$::jsonb,
    false,
    true,
    'exam'
  )
on conflict (slug) do update set
  unit_id = excluded.unit_id,
  order_index = excluded.order_index,
  title = excluded.title,
  short_title = excluded.short_title,
  summary = excluded.summary,
  xp_reward = excluded.xp_reward,
  steps = excluded.steps,
  coming_soon = excluded.coming_soon,
  is_published = excluded.is_published,
  lesson_kind = excluded.lesson_kind;

commit;

