-- Units 3, 4 & 5: Mathematical Induction, Full Logic & Existentials, Advanced Tactics & Capstone
-- Transaction-safe atomic upsert migration (zero downtime, zero destructive deletes).

begin;

-- 1. Upsert Units 3, 4 & 5 as live published chapters
insert into public.units (slug, order_index, title, summary, coming_soon, is_published)
values
  ('unit-3', 3, 'استقرای ریاضی و ساختارهای طبیعی', 'اثبات قضایای ساختاری جمع و ضرب روی اعداد طبیعی با استقرای ریاضی.', false, true),
  ('unit-4', 4, 'منطق کامل و سور وجودی', 'تسلط بر نقیض، تناقض، تحلیل حالت روی «یا»، رابطهٔ دوجهتی و اثبات وجود عدد.', false, true),
  ('unit-5', 5, 'تاکتیک‌های پیشرفته و اثبات‌های جامع', 'ساختاردهی اثبات‌های بلند با have، ساده‌سازی با simp و حل قضایای ترکیبی.', false, true)
on conflict (slug) do update set
  order_index = excluded.order_index,
  title = excluded.title,
  summary = excluded.summary,
  coming_soon = excluded.coming_soon,
  is_published = excluded.is_published;

-- 2. Upsert all 11 live lessons across Units 3, 4 & 5
insert into public.lessons (unit_id, slug, order_index, title, short_title, summary, xp_reward, steps, coming_soon, is_published)
values
  (
    (select id from public.units where slug = 'unit-3'),
    'nat-structure-succ',
    1,
    'ساختار اعداد طبیعی (0 و succ) و لم‌های بازگشتی',
    'ساختار Nat و succ',
    'آشنایی با سازنده‌های 0 و Nat.succ و نحوهٔ تعریف بازگشتی جمع در Lean 4.',
    30,
    $json$[
  {
    "id": "u3l1-concept-1",
    "type": "concept",
    "title": "اعداد طبیعی چگونه ساخته می‌شوند؟",
    "prompt": "در Lean 4، نوع `Nat` تنها از دو بلوک بنیادی ساخته می‌شود: عدد پایهٔ `0` و تابع **تالی** (`Nat.succ`).",
    "body": [
      "هر عدد طبیعی غیرصفر دقیقاً یک گام پس از عدد قبلی خود است: عدد $1$ برابر `Nat.succ 0`، عدد $2$ برابر `Nat.succ (Nat.succ 0)` و به‌طور کلی $k + 1$ همان `Nat.succ k` است.",
      "این ساختارِ پله‌پله باعث می‌شود بتوانیم عملگرها و اثبات‌ها را روی دو حالت مشخص تعریف کنیم: حالت **پایه** (`0`) و حالت **تالی** (`Nat.succ k`)."
    ],
    "proofTitle": "نمایش سازنده‌های Nat",
    "proofState": {
      "hypotheses": [
        {
          "name": "k",
          "type": "Nat"
        }
      ],
      "goal": "Nat.succ 2 = 3",
      "codeLines": [
        "-- 0 پایه است و Nat.succ یک واحد اضافه می‌کند",
        "example : Nat.succ 2 = 3 := by",
        "  rfl"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "takeaway": "هر عدد طبیعی یا برابر $0$ است یا برابر `Nat.succ k` برای یک عدد طبیعی کوچکتر $k$."
  },
  {
    "id": "u3l1-concept-2",
    "type": "concept",
    "title": "تعریف بازگشتی جمع روی عملوند راست",
    "prompt": "عملگر جمع ($+$) در Lean 4 با **بازگشت روی عدد سمت راست** تعریف شده است.",
    "body": [
      "قانون اول `Nat.add_zero` می‌گوید هر عدد به علاوهٔ صفر برابر خودش است: $a + 0 = a$.",
      "قانون دوم `Nat.add_succ` می‌گوید افزودن `Nat.succ b` معادل بیرون کشیدن `Nat.succ` به پشت جمع است: $a + \\text{succ}(b) = \\text{succ}(a + b)$.",
      "همین دو قانون هستهٔ اصلی تمام اثبات‌های استقرایی روی جمع در درس‌های بعدی هستند."
    ],
    "proofTitle": "قانون Nat.add_succ",
    "proofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        }
      ],
      "goal": "a + Nat.succ b = Nat.succ (a + b)",
      "codeLines": [
        "theorem add_succ_demo (a b : Nat) :",
        "    a + Nat.succ b = Nat.succ (a + b) := by",
        "  rw [Nat.add_succ]"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "takeaway": "لم `Nat.add_succ` نماد `Nat.succ` را از سمت راست جمع بیرون می‌کشد: `a + Nat.succ b = Nat.succ (a + b)`."
  },
  {
    "id": "u3l1-predict-1",
    "type": "goal-predict",
    "title": "پیش‌بینی اثر Nat.add_succ",
    "prompt": "با فرض `h : a + k = c`، پس از اجرای `rw [Nat.add_succ]` روی هدف زیر، شکل جدید هدف چه می‌شود؟",
    "proofTitle": "اعمال لم بازگشتی جمع",
    "appliedTactic": "rw [Nat.add_succ]",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a k c",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a + k = c"
        }
      ],
      "goal": "a + Nat.succ k = Nat.succ c",
      "codeLines": [
        "theorem step_demo (a k c : Nat) (h : a + k = c) :",
        "    a + Nat.succ k = Nat.succ c := by",
        "  rw [Nat.add_succ]"
      ],
      "activeLine": 3
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a k c",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a + k = c"
        }
      ],
      "goal": "Nat.succ (a + k) = Nat.succ c",
      "codeLines": [
        "theorem step_demo (a k c : Nat) (h : a + k = c) :",
        "    a + Nat.succ k = Nat.succ c := by",
        "  rw [Nat.add_succ]"
      ],
      "activeLine": 3
    },
    "options": [
      {
        "id": "u3l1-p1-ok",
        "label": "⊢ Nat.succ (a + k) = Nat.succ c",
        "feedbackFa": "دقیقاً؛ `Nat.add_succ` عبارت `a + Nat.succ k` را به `Nat.succ (a + k)` تبدیل می‌کند و اکنون می‌توان با `rw [h]` کار را تمام کرد."
      },
      {
        "id": "u3l1-p1-wrong1",
        "label": "⊢ a + k = c",
        "feedbackFa": "`Nat.add_succ` تالی‌ها را حذف نمی‌کند؛ بلکه `Nat.succ` را به بیرونِ جمع `a + k` منتقل می‌کند."
      },
      {
        "id": "u3l1-p1-wrong2",
        "label": "⊢ Nat.succ a + k = Nat.succ c",
        "feedbackFa": "`Nat.add_succ` تالی را به پشت کل جمع می‌برد (`Nat.succ (a + k)`) نه روی `a`."
      }
    ],
    "correctOptionId": "u3l1-p1-ok",
    "hint": "به الگوی لم نگاه کنید: `a + Nat.succ b = Nat.succ (a + b)`."
  },
  {
    "id": "u3l1-fill-1",
    "type": "fill-blank",
    "title": "انتخاب لم بازگشتی مناسب",
    "prompt": "جای خالی را طوری پر کنید که ابتدا `Nat.succ` از سمت چپ بیرون کشیده شود و سپس با فرض `h` هدف بسته شود.",
    "proofTitle": "بازنویسی با لم تالی",
    "templatePrefix": "rw [",
    "templateSuffix": ", h]",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a k",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a + k = k + a"
        }
      ],
      "goal": "a + Nat.succ k = Nat.succ (k + a)",
      "codeLines": [
        "theorem pull_succ (a k : Nat) (h : a + k = k + a) :",
        "    a + Nat.succ k = Nat.succ (k + a) := by",
        "  rw [___, h]"
      ],
      "activeLine": 3
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a k",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a + k = k + a"
        }
      ],
      "goal": "Nat.succ (k + a) = Nat.succ (k + a)",
      "codeLines": [
        "theorem pull_succ (a k : Nat) (h : a + k = k + a) :",
        "    a + Nat.succ k = Nat.succ (k + a) := by",
        "  rw [Nat.add_succ, h]"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "options": [
      {
        "id": "u3l1-f1-ok",
        "label": "Nat.add_succ",
        "feedbackFa": "عالی؛ `Nat.add_succ` عبارت را به `Nat.succ (a + k)` تبدیل می‌کند و سپس `h` آن را با سمت راست برابر می‌سازد."
      },
      {
        "id": "u3l1-f1-wrong1",
        "label": "Nat.succ_add",
        "feedbackFa": "`Nat.succ_add` زمانی کاربرد دارد که `Nat.succ` روی عدد سمت چپ باشد (`Nat.succ a + k`)، اما اینجا روی سمت راست است."
      },
      {
        "id": "u3l1-f1-wrong2",
        "label": "Nat.add_zero",
        "feedbackFa": "در هدف فعلی عددی با صفر جمع نشده است؛ باید از `Nat.add_succ` استفاده کنید."
      }
    ],
    "correctOptionId": "u3l1-f1-ok",
    "hint": "`Nat.succ` در سمت راست عملگر `+` قرار گرفته است."
  },
  {
    "id": "u3l1-code-1",
    "type": "code-write",
    "title": "تمرین کدنویسی: گام تالی جمع",
    "prompt": "با استفاده از `Nat.add_succ` و فرض `h` تساوی زیر را در Lean 4 اثبات کنید.",
    "starterCode": "theorem succ_add_step (a b : Nat) (h : a + b = b + a) : a + Nat.succ b = Nat.succ (b + a) := by\n  sorry",
    "solutionCode": "theorem succ_add_step (a b : Nat) (h : a + b = b + a) : a + Nat.succ b = Nat.succ (b + a) := by\n  rw [Nat.add_succ, h]",
    "successMessage": "آفرین! دقیقاً همین الگو (بیرون کشیدن `Nat.succ` و سپس جایگذاری فرض) قلب گام استقرا در درس بعدی است.",
    "hint": "ابتدا `rw [Nat.add_succ]` را بنویسید و سپس با `rw [h]` هدف را ببندید."
  }
]$json$::jsonb,
    false,
    true
  ),
  (
    (select id from public.units where slug = 'unit-3'),
    'nat-induction-intro',
    2,
    'آشنایی با استقرای ریاضی (induction)',
    'استقرای ریاضی (induction)',
    'شکستن اثبات روی اعداد طبیعی به حالت پایه (0) و گام استقرا (succ k ih) برای اثبات 0 + n = n.',
    35,
    $json$[
  {
    "id": "u3l2-concept-1",
    "type": "concept",
    "title": "چرا rfl برای 0 + n = n کافی نیست؟",
    "prompt": "در حالی که $n + 0 = n$ با یک `rfl` بسته می‌شود، تساوی $0 + n = n$ با `rfl` بسته نمی‌شود!",
    "body": [
      "علت ساده است: جمع در Lean 4 روی **سمت راست** تعریف شده است. وقتی سمت راست متغیر نامعلوم $n$ باشد، Lean نمی‌داند $n$ برابر $0$ است یا `Nat.succ k`.",
      "برای بررسی همهٔ حالت‌های ممکن یک عدد طبیعی، از **استقرای ریاضی** (`induction`) استفاده می‌کنیم؛ مانند ردیفی از دومینوها: اگر دومینوی شمارهٔ $0$ بیفتد (**حالت پایه**) و افتادن هر دومینوی $k$ باعث افتادن دومینوی بعدی `Nat.succ k` شود (**گام استقرا**)، همهٔ دومینوها می‌افتند."
    ],
    "proofTitle": "ساختار induction در Lean 4",
    "proofState": {
      "hypotheses": [
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "0 + n = n",
      "codeLines": [
        "theorem zero_add_demo (n : Nat) : 0 + n = n := by",
        "  induction n with",
        "  | zero =>",
        "    rfl",
        "  | succ k ih =>",
        "    rw [Nat.add_succ, ih]"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "تاکتیک `induction n with` دو زیرهدف می‌سازد: `| zero =>` برای $n = 0$ و `| succ k ih =>` برای `Nat.succ k` همراه با **فرض استقرا** `ih`."
  },
  {
    "id": "u3l2-concept-2",
    "type": "concept",
    "title": "آناتومی دو شاخهٔ استقرا",
    "prompt": "نام متغیرها در شاخهٔ `succ` دلخواه است (`k` و `ih` یا `d` و `hd`)؛ مهم نقشی است که دارند.",
    "body": [
      "در شاخهٔ اول (`| zero =>`)، هرجا $n$ بوده با $0$ جایگزین می‌شود و هدف `0 + 0 = 0` به‌سادگی با `rfl` بسته می‌شود.",
      "در شاخهٔ دوم (`| succ k ih =>`)، Lean فرض ارزشمند `ih : 0 + k = k` را رایگان به محیط اثبات اضافه می‌کند و از ما می‌خواهد `0 + Nat.succ k = Nat.succ k` را ثابت کنیم.",
      "کافی است با `rw [Nat.add_succ]` تالی را بیرون بکشیم (`Nat.succ (0 + k) = Nat.succ k`) و سپس `rw [ih]` را بزنیم!"
    ],
    "proofTitle": "وضعیت شاخهٔ succ k ih",
    "proofState": {
      "hypotheses": [
        {
          "name": "k",
          "type": "Nat"
        },
        {
          "name": "ih",
          "type": "0 + k = k"
        }
      ],
      "goal": "0 + Nat.succ k = Nat.succ k",
      "codeLines": [
        "  | succ k ih =>",
        "    rw [Nat.add_succ]",
        "    rw [ih]"
      ],
      "activeLine": 2
    },
    "takeaway": "همیشه در شاخهٔ `succ k ih` هدف را طوری بازنویسی کنید که الگوی موجود در `ih` ظاهر شود."
  },
  {
    "id": "u3l2-select-1",
    "type": "tactic-select",
    "title": "آغاز اثبات استقرایی",
    "prompt": "برای اثبات $0 + n = n$ (بدون استفاده از لم آمادهٔ `Nat.zero_add`)، کدام تاکتیک باید در خط اول نوشته شود؟",
    "proofTitle": "شروع اثبات 0 + n = n",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "0 + n = n",
      "codeLines": [
        "theorem zero_add_self (n : Nat) : 0 + n = n := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [],
      "goal": "0 + 0 = 0",
      "codeLines": [
        "theorem zero_add_self (n : Nat) : 0 + n = n := by",
        "  induction n with"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u3l2-s1-ok",
        "label": "induction n with",
        "feedbackFa": "درست است؛ با `induction n with` اثبات به حالت پایهٔ `zero` و گام استقرای `succ k ih` شکسته می‌شود."
      },
      {
        "id": "u3l2-s1-wrong1",
        "label": "rfl",
        "feedbackFa": "جمع روی عملوند سمت راست تعریف شده و چون $n$ متغیر است، `0 + n` به‌طور تعریفی ساده نمی‌شود."
      },
      {
        "id": "u3l2-s1-wrong2",
        "label": "intro n",
        "feedbackFa": "متغیر `n : Nat` از قبل در فهرست فرض‌ها وجود دارد و هدف استلزام یا سور نیست."
      }
    ],
    "correctOptionId": "u3l2-s1-ok",
    "hint": "وقتی می‌خواهیم حکمی را برای همهٔ حالت‌های یک عدد طبیعی بررسی کنیم از استقرا کمک می‌گیریم."
  },
  {
    "id": "u3l2-predict-1",
    "type": "goal-predict",
    "title": "هدف پس از Nat.add_succ در گام استقرا",
    "prompt": "در شاخهٔ `| succ k ih =>` با فرض `ih : 0 + k = k`، پس از اجرای `rw [Nat.add_succ]` هدف جدید چه می‌شود؟",
    "proofTitle": "گام استقرای 0 + n = n",
    "appliedTactic": "rw [Nat.add_succ]",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "k",
          "type": "Nat"
        },
        {
          "name": "ih",
          "type": "0 + k = k"
        }
      ],
      "goal": "0 + Nat.succ k = Nat.succ k",
      "codeLines": [
        "  | succ k ih =>",
        "    rw [Nat.add_succ]"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "k",
          "type": "Nat"
        },
        {
          "name": "ih",
          "type": "0 + k = k"
        }
      ],
      "goal": "Nat.succ (0 + k) = Nat.succ k",
      "codeLines": [
        "  | succ k ih =>",
        "    rw [Nat.add_succ]"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u3l2-p1-ok",
        "label": "⊢ Nat.succ (0 + k) = Nat.succ k",
        "feedbackFa": "دقیقاً! حالا `0 + k` دقیقاً هم‌شکل سمت چپ فرض استقرای `ih` است و `rw [ih]` هدف را می‌بندد."
      },
      {
        "id": "u3l2-p1-wrong1",
        "label": "⊢ 0 + k = k",
        "feedbackFa": "`Nat.add_succ` تالی‌ها را خط نمی‌زند؛ `Nat.succ` را به بیرون از جمع می‌برد."
      },
      {
        "id": "u3l2-p1-wrong2",
        "label": "⊢ Nat.succ 0 + k = Nat.succ k",
        "feedbackFa": "دقت کنید که `Nat.succ` به پشت کل عبارت `(0 + k)` منتقل می‌شود."
      }
    ],
    "correctOptionId": "u3l2-p1-ok"
  },
  {
    "id": "u3l2-code-1",
    "type": "code-write",
    "title": "اولین اثبات استقرایی شما: 0 + n = n",
    "prompt": "قضیهٔ $0 + n = n$ را با استفاده از `induction n with` و دو شاخهٔ `| zero =>` و `| succ k ih =>` اثبات کنید.",
    "starterCode": "theorem zero_add_proof (n : Nat) : 0 + n = n := by\n  sorry",
    "solutionCode": "theorem zero_add_proof (n : Nat) : 0 + n = n := by\n  induction n with\n  | zero =>\n    rfl\n  | succ k ih =>\n    rw [Nat.add_succ, ih]",
    "successMessage": "فوق‌العاده! اولین اثبات استقرایی واقعی خود در Lean 4 را بدون کمک لم آماده کامل کردید.",
    "hint": "در شاخهٔ `zero` از `rfl` و در شاخهٔ `succ k ih` از `rw [Nat.add_succ, ih]` استفاده کنید."
  },
  {
    "id": "u3l2-code-2",
    "type": "code-write",
    "title": "اثبات لم تالی در چپ: Nat.succ a + b = Nat.succ (a + b)",
    "prompt": "حالا با استقرا روی متغیر سمت راست (`b`)، ویژگی معروف `Nat.succ a + b = Nat.succ (a + b)` را خودتان ثابت کنید.",
    "starterCode": "theorem succ_add_proof (a b : Nat) : Nat.succ a + b = Nat.succ (a + b) := by\n  sorry",
    "solutionCode": "theorem succ_add_proof (a b : Nat) : Nat.succ a + b = Nat.succ (a + b) := by\n  induction b with\n  | zero =>\n    rfl\n  | succ k ih =>\n    rw [Nat.add_succ, Nat.add_succ, ih]",
    "successMessage": "عالی بود! دیدید که دو بار `Nat.add_succ` تالی را از هر دو طرف بیرون کشید و `ih` کار را یک‌سره کرد.",
    "hint": "روی `b` استقرا بزنید؛ در شاخهٔ `succ k ih` دو بار `Nat.add_succ` و سپس `ih` را اعمال کنید."
  }
]$json$::jsonb,
    false,
    true
  ),
  (
    (select id from public.units where slug = 'unit-3'),
    'nat-induction-add',
    3,
    'اثبات ویژگی‌های جمع با استقرا',
    'ویژگی‌های جمع با استقرا',
    'انتخاب متغیر درست برای استقرا و اثبات شرکت‌پذیری و جابه‌جایی جمع روی اعداد طبیعی.',
    35,
    $json$[
  {
    "id": "u3l3-concept-1",
    "type": "concept",
    "title": "روی کدام متغیر استقرا بزنیم؟",
    "prompt": "در قضیهٔ **شرکت‌پذیری جمع** $(a + b) + c = a + (b + c)$ سه متغیر داریم؛ انتخاب متغیر درست، اثبات را کوتاه و تمیز می‌کند.",
    "body": [
      "چون جمع در Lean 4 روی **عملوند سمت راست** بازگشتی است، متغیر `c` در هر دو طرف تساوی دقیقاً در بیرونی‌ترین جایگاه سمت راست قرار گرفته است.",
      "بنابراین با `induction c with`، در حالت پایه $c = 0$ هر دو طرف به $a + b$ ساده می‌شوند و در حالت `Nat.succ k` قانون `Nat.add_succ` به‌راحتی روی هر دو طرف می‌نشیند!"
    ],
    "proofTitle": "ساختار شرکت‌پذیری جمع",
    "proofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        }
      ],
      "goal": "(a + b) + c = a + (b + c)",
      "codeLines": [
        "theorem add_assoc_demo (a b c : Nat) :",
        "    (a + b) + c = a + (b + c) := by",
        "  induction c with",
        "  | zero => rfl",
        "  | succ k ih =>",
        "    rw [Nat.add_succ, Nat.add_succ, Nat.add_succ, ih]"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "takeaway": "قاعدهٔ طلایی استقرا در Lean 4: همیشه روی متغیری استقرا بزنید که در **سمت راست‌ترین** جایگاه عملگر بازگشتی قرار دارد."
  },
  {
    "id": "u3l3-concept-2",
    "type": "concept",
    "title": "گام‌به‌گام درون شاخهٔ succ برای شرکت‌پذیری",
    "prompt": "بیایید ببینیم چرا سه بار `Nat.add_succ` هدف را به شکل فرض استقرا درمی‌آورد.",
    "body": [
      "هدف ابتدایی شاخهٔ استقرا `(a + b) + Nat.succ k = a + (b + Nat.succ k)` است.",
      "بار اول `Nat.add_succ` سمت چپ را به `Nat.succ ((a + b) + k)` تبدیل می‌کند. بار دوم `b + Nat.succ k` را به `Nat.succ (b + k)` و بار سوم `a + Nat.succ (b + k)` را به `Nat.succ (a + (b + k))` می‌برد.",
      "در پایان، جایگذاری `ih : (a + b) + k = a + (b + k)` دو طرف را دقیقاً یکی می‌کند!"
    ],
    "proofTitle": "گام استقرای شرکت‌پذیری",
    "proofState": {
      "hypotheses": [
        {
          "name": "a b k",
          "type": "Nat"
        },
        {
          "name": "ih",
          "type": "(a + b) + k = a + (b + k)"
        }
      ],
      "goal": "Nat.succ ((a + b) + k) = Nat.succ (a + (b + k))",
      "codeLines": [
        "  | succ k ih =>",
        "    rw [Nat.add_succ, Nat.add_succ, Nat.add_succ]",
        "    rw [ih]"
      ],
      "activeLine": 3
    },
    "takeaway": "در هر بار `rw [Nat.add_succ]` یک لایه `Nat.succ` به بیرون می‌آید تا زمانی که عبارت زیرین دقیقاً با `ih` تطابق یابد."
  },
  {
    "id": "u3l3-select-1",
    "type": "tactic-select",
    "title": "انتخاب هوشمندانهٔ متغیر استقرا",
    "prompt": "برای اثبات $(a + b) + c = a + (b + c)$ با کوتاه‌ترین استقرا، کدام دستور بهترین شروع است؟",
    "proofTitle": "انتخاب متغیر برای شرکت‌پذیری",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        }
      ],
      "goal": "(a + b) + c = a + (b + c)",
      "codeLines": [
        "theorem add_assoc_pick (a b c : Nat) :",
        "    (a + b) + c = a + (b + c) := by",
        "  sorry"
      ],
      "activeLine": 3
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        }
      ],
      "goal": "(a + b) + 0 = a + (b + 0)",
      "codeLines": [
        "theorem add_assoc_pick (a b c : Nat) :",
        "    (a + b) + c = a + (b + c) := by",
        "  induction c with"
      ],
      "activeLine": 3
    },
    "options": [
      {
        "id": "u3l3-s1-ok",
        "label": "induction c with",
        "feedbackFa": "عالی؛ چون `c` در هر دو طرف در سمت راست جمع است، هم حالت پایه و هم `Nat.add_succ` فوراً کار می‌کنند."
      },
      {
        "id": "u3l3-s1-wrong1",
        "label": "induction a with",
        "feedbackFa": "چون `a` در سمت چپ جمع قرار دارد، `a + 0` یا `Nat.add_succ` به‌طور مستقیم روی آن اعمال نمی‌شود."
      },
      {
        "id": "u3l3-s1-wrong2",
        "label": "rfl",
        "feedbackFa": "پرانتزبندی جمع در Lean به‌طور تعریفی یکسان نیست و نیازمند اثبات با استقراست."
      }
    ],
    "correctOptionId": "u3l3-s1-ok",
    "hint": "ببینید کدام متغیر در سمت راست‌ترین جایگاه هر دو طرف تساوی نشسته است."
  },
  {
    "id": "u3l3-fill-1",
    "type": "fill-blank",
    "title": "تکمیل گام پایانی شرکت‌پذیری",
    "prompt": "پس از بیرون کشیدن هر سه `Nat.succ`، کدام فرض هدف را می‌بندد؟",
    "proofTitle": "بستن گام استقرا",
    "templatePrefix": "rw [Nat.add_succ, Nat.add_succ, Nat.add_succ, ",
    "templateSuffix": "]",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a b k",
          "type": "Nat"
        },
        {
          "name": "ih",
          "type": "(a + b) + k = a + (b + k)"
        }
      ],
      "goal": "(a + b) + Nat.succ k = a + (b + Nat.succ k)",
      "codeLines": [
        "  | succ k ih =>",
        "    rw [Nat.add_succ, Nat.add_succ, Nat.add_succ, ___]"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a b k",
          "type": "Nat"
        },
        {
          "name": "ih",
          "type": "(a + b) + k = a + (b + k)"
        }
      ],
      "goal": "Nat.succ (a + (b + k)) = Nat.succ (a + (b + k))",
      "codeLines": [
        "  | succ k ih =>",
        "    rw [Nat.add_succ, Nat.add_succ, Nat.add_succ, ih]"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "u3l3-f1-ok",
        "label": "ih",
        "feedbackFa": "درست است؛ فرض استقرای `ih` عبارت `(a + b) + k` را به `a + (b + k)` تبدیل و تساوی را کامل می‌کند."
      },
      {
        "id": "u3l3-f1-wrong1",
        "label": "Nat.add_zero",
        "feedbackFa": "در گام `succ` هیچ جمعی با صفر نداریم؛ باید از فرض استقرای `ih` استفاده کنید."
      },
      {
        "id": "u3l3-f1-wrong2",
        "label": "Nat.zero_add",
        "feedbackFa": "در هدف فعلی صفر وجود ندارد؛ فرض استقرای `ih` دقیقاً تساوی مورد نیاز را دارد."
      }
    ],
    "correctOptionId": "u3l3-f1-ok"
  },
  {
    "id": "u3l3-code-1",
    "type": "code-write",
    "title": "اثبات کامل شرکت‌پذیری جمع",
    "prompt": "قضیهٔ شرکت‌پذیری $(a + b) + c = a + (b + c)$ را با استقرا روی `c` اثبات کنید.",
    "starterCode": "theorem add_assoc_proof (a b c : Nat) : (a + b) + c = a + (b + c) := by\n  sorry",
    "solutionCode": "theorem add_assoc_proof (a b c : Nat) : (a + b) + c = a + (b + c) := by\n  induction c with\n  | zero =>\n    rw [Nat.add_zero, Nat.add_zero]\n  | succ k ih =>\n    rw [Nat.add_succ, Nat.add_succ, Nat.add_succ, ih]",
    "successMessage": "تبریک! یکی از پایه‌ای‌ترین قوانین جبر، یعنی شرکت‌پذیری جمع، را از پایه با استقرا ثابت کردید.",
    "hint": "روی `c` استقرا بزنید؛ در `zero` از `rfl` یا `rw [Nat.add_zero, Nat.add_zero]` و در `succ k ih` از سه بار `Nat.add_succ` و سپس `ih` استفاده کنید."
  },
  {
    "id": "u3l3-code-2",
    "type": "code-write",
    "title": "اثبات کامل جابه‌جایی جمع",
    "prompt": "اکنون خاصیت **جابه‌جایی جمع** ($a + b = b + a$) را با استقرا روی `b` و کمک لم‌های `Nat.add_zero`، `Nat.zero_add`، `Nat.add_succ` و `Nat.succ_add` ثابت کنید.",
    "starterCode": "theorem add_comm_proof (a b : Nat) : a + b = b + a := by\n  sorry",
    "solutionCode": "theorem add_comm_proof (a b : Nat) : a + b = b + a := by\n  induction b with\n  | zero =>\n    rw [Nat.add_zero, Nat.zero_add]\n  | succ k ih =>\n    rw [Nat.add_succ, Nat.succ_add, ih]",
    "successMessage": "درخشان بود! هر دو قانون بنیادین جمع (شرکت‌پذیری و جابه‌جایی) را به‌صورت صوری و بدون خطا ثابت کردید.",
    "hint": "در شاخهٔ `zero` از `rw [Nat.add_zero, Nat.zero_add]` و در شاخهٔ `succ k ih` از `rw [Nat.add_succ, Nat.succ_add, ih]` استفاده کنید."
  }
]$json$::jsonb,
    false,
    true
  ),
  (
    (select id from public.units where slug = 'unit-3'),
    'nat-induction-mul',
    4,
    'استقرا روی ضرب و جمع‌بندی اعداد طبیعی',
    'استقرا روی ضرب',
    'ترکیب induction با لم‌های Nat.mul_zero و Nat.mul_succ برای اثبات 0 * n = 0 و 1 * n = n.',
    40,
    $json$[
  {
    "id": "u3l4-concept-1",
    "type": "concept",
    "title": "ضرب چگونه روی اعداد طبیعی تعریف می‌شود؟",
    "prompt": "دقیقاً همانند جمع، ضرب نیز در Lean 4 با **بازگشت روی عملوند سمت راست** تعریف شده است.",
    "body": [
      "قانون اول `Nat.mul_zero` بیان می‌کند $a \\times 0 = 0$.",
      "قانون دوم `Nat.mul_succ` بیان می‌کند $a \\times \\text{succ}(b) = a \\times b + a$؛ یعنی یک بار دیگر $a$ به حاصل‌ضرب اضافه می‌شود.",
      "به همین دلیل $a \\times 0 = 0$ یک تساوی تعریفی است، اما برای $0 \\times n = 0$ یا $1 \\times n = n$ باید روی $n$ استقرا بزنیم."
    ],
    "proofTitle": "دو قانون پایهٔ ضرب",
    "proofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        }
      ],
      "goal": "a * Nat.succ b = a * b + a",
      "codeLines": [
        "-- تعریف بازگشتی ضرب روی عملوند راست:",
        "example (a b : Nat) : a * Nat.succ b = a * b + a := by",
        "  rw [Nat.mul_succ]"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "takeaway": "لم `Nat.mul_succ` ضرب در تالی را به جمع می‌شکند: `a * Nat.succ b = a * b + a`."
  },
  {
    "id": "u3l4-concept-2",
    "type": "concept",
    "title": "اثبات گام‌به‌گام 0 * n = 0",
    "prompt": "در اثبات $0 \\times n = 0$ می‌بینیم چگونه لم‌های ضرب و جمع کنار هم کار می‌کنند.",
    "body": [
      "در حالت پایه `| zero =>` هدف `0 * 0 = 0` است که با `rfl` بسته می‌شود.",
      "در حالت `| succ k ih =>` با فرض `ih : 0 * k = 0`، هدف `0 * Nat.succ k = 0` است. با `rw [Nat.mul_succ]` به `0 * k + 0 = 0` می‌رسیم، سپس `rw [Nat.add_zero]` صفرِ جمع را پاک می‌کند و `exact ih` اثبات را می‌بندد."
    ],
    "proofTitle": "الگوی استقرا روی ضرب",
    "proofState": {
      "hypotheses": [
        {
          "name": "k",
          "type": "Nat"
        },
        {
          "name": "ih",
          "type": "0 * k = 0"
        }
      ],
      "goal": "0 * k + 0 = 0",
      "codeLines": [
        "  | succ k ih =>",
        "    rw [Nat.mul_succ]",
        "    rw [Nat.add_zero]",
        "    exact ih"
      ],
      "activeLine": 2
    },
    "takeaway": "در استقرا روی ضرب، اغلب ابتدا با `Nat.mul_succ` ضرب را باز می‌کنیم و سپس با لم‌های جمع و `ih` کار را تمام می‌کنیم."
  },
  {
    "id": "u3l4-predict-1",
    "type": "goal-predict",
    "title": "پیش‌بینی هدف پس از Nat.mul_succ",
    "prompt": "در شاخهٔ `| succ k ih =>` از اثبات $0 \\times n = 0$، پس از اجرای `rw [Nat.mul_succ]` هدف چه شکلی پیدا می‌کند؟",
    "proofTitle": "باز کردن ضرب در تالی",
    "appliedTactic": "rw [Nat.mul_succ]",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "k",
          "type": "Nat"
        },
        {
          "name": "ih",
          "type": "0 * k = 0"
        }
      ],
      "goal": "0 * Nat.succ k = 0",
      "codeLines": [
        "  | succ k ih =>",
        "    rw [Nat.mul_succ]"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "k",
          "type": "Nat"
        },
        {
          "name": "ih",
          "type": "0 * k = 0"
        }
      ],
      "goal": "0 * k + 0 = 0",
      "codeLines": [
        "  | succ k ih =>",
        "    rw [Nat.mul_succ]"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u3l4-p1-ok",
        "label": "⊢ 0 * k + 0 = 0",
        "feedbackFa": "دقیقاً! چون در `a * Nat.succ b = a * b + a` اینجا `a = 0` است، نتیجه برابر `0 * k + 0 = 0` می‌شود."
      },
      {
        "id": "u3l4-p1-wrong1",
        "label": "⊢ 0 * k + k = 0",
        "feedbackFa": "در `Nat.mul_succ` عدد سمت چپ (`0`) به حاصل‌ضرب اضافه می‌شود نه `k`."
      },
      {
        "id": "u3l4-p1-wrong2",
        "label": "⊢ Nat.succ (0 * k) = 0",
        "feedbackFa": "این الگو مربوط به جمع (`Nat.add_succ`) است؛ ضرب در تالی به `0 * k + 0` تبدیل می‌شود."
      }
    ],
    "correctOptionId": "u3l4-p1-ok"
  },
  {
    "id": "u3l4-fill-1",
    "type": "fill-blank",
    "title": "حذف صفر پس از Nat.mul_succ",
    "prompt": "جای خالی را تکمیل کنید تا پس از `Nat.mul_succ` جمع با صفر پاک شود و هدف به `0 * k = 0` برسد.",
    "proofTitle": "ترکیب لم ضرب و جمع",
    "templatePrefix": "rw [Nat.mul_succ, ",
    "templateSuffix": "]",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "k",
          "type": "Nat"
        },
        {
          "name": "ih",
          "type": "0 * k = 0"
        }
      ],
      "goal": "0 * Nat.succ k = 0",
      "codeLines": [
        "  | succ k ih =>",
        "    rw [Nat.mul_succ, ___]",
        "    exact ih"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "k",
          "type": "Nat"
        },
        {
          "name": "ih",
          "type": "0 * k = 0"
        }
      ],
      "goal": "0 * k = 0",
      "codeLines": [
        "  | succ k ih =>",
        "    rw [Nat.mul_succ, Nat.add_zero]",
        "    exact ih"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u3l4-f1-ok",
        "label": "Nat.add_zero",
        "feedbackFa": "عالی! `Nat.add_zero` عبارت `0 * k + 0` را به `0 * k` ساده می‌کند تا دقیقاً با `ih` برابر شود."
      },
      {
        "id": "u3l4-f1-wrong1",
        "label": "Nat.mul_zero",
        "feedbackFa": "پس از `Nat.mul_succ` عبارت `0 * k + 0` داریم که صفر در سمت راست `+` است نه `*`."
      },
      {
        "id": "u3l4-f1-wrong2",
        "label": "Nat.zero_add",
        "feedbackFa": "صفر در سمت راست جمع (`0 * k + 0`) قرار دارد، پس `Nat.add_zero` درست است."
      }
    ],
    "correctOptionId": "u3l4-f1-ok"
  },
  {
    "id": "u3l4-code-1",
    "type": "code-write",
    "title": "اثبات 0 * n = 0 با استقرا",
    "prompt": "قضیهٔ $0 \\times n = 0$ را با استقرا روی `n` و لم‌های `Nat.mul_succ` و `Nat.add_zero` اثبات کنید.",
    "starterCode": "theorem zero_mul_proof (n : Nat) : 0 * n = 0 := by\n  sorry",
    "solutionCode": "theorem zero_mul_proof (n : Nat) : 0 * n = 0 := by\n  induction n with\n  | zero =>\n    rfl\n  | succ k ih =>\n    rw [Nat.mul_succ, Nat.add_zero]\n    exact ih",
    "successMessage": "عالی! استقرا روی ضرب را با ترکیب `Nat.mul_succ` و `Nat.add_zero` به‌زیبایی کامل کردید.",
    "hint": "در `zero` دستور `rfl` و در `succ k ih` دستورات `rw [Nat.mul_succ, Nat.add_zero]` و `exact ih` (یا `rw [ih]`) را بنویسید."
  },
  {
    "id": "u3l4-code-2",
    "type": "code-write",
    "title": "جمع‌بندی فصل ۳: اثبات 1 * n = n",
    "prompt": "به عنوان چالش پایانی این فصل، نشان دهید عدد $1$ از سمت چپ نیز عنصر همانی ضرب است ($1 \\times n = n$). یادآوری: در Lean 4 عبارت `k + 1` هم‌ارز تعریفی `Nat.succ k` است.",
    "starterCode": "theorem one_mul_proof (n : Nat) : 1 * n = n := by\n  sorry",
    "solutionCode": "theorem one_mul_proof (n : Nat) : 1 * n = n := by\n  induction n with\n  | zero =>\n    rfl\n  | succ k ih =>\n    rw [Nat.mul_succ, ih]",
    "successMessage": "فصل ۳ را با موفقیت تمام کردید! اکنون می‌توانید هر قضیهٔ ساختاری روی جمع و ضرب اعداد طبیعی را با استقرا ثابت کنید.",
    "hint": "در `succ k ih` پس از `rw [Nat.mul_succ]` هدف `1 * k + 1 = Nat.succ k` می‌شود و `rw [ih]` آن را می‌بندد."
  }
]$json$::jsonb,
    false,
    true
  ),
  (
    (select id from public.units where slug = 'unit-4'),
    'negation-and-contradiction',
    1,
    'نقیض (¬)، False و تناقض',
    'نقیض و تناقض (¬)',
    'درک نقیض ¬P به‌عنوان استلزام P → False و استفاده از تاکتیک‌های exfalso و contradiction.',
    30,
    $json$[
  {
    "id": "u4l1-concept-1",
    "type": "concept",
    "title": "نقیض در منطق سازنده چیست؟",
    "prompt": "در Lean 4، گزارهٔ `False` گزاره‌ای است که هیچ اثباتی ندارد و **نقیض** یک گزاره (`¬P`) دقیقاً به‌صورت `P → False` تعریف می‌شود.",
    "body": [
      "این تعریف یک پیامد فوق‌العاده دارد: هر وقت هدف شما `¬P` باشد، می‌توانید با `intro hp` فرض کنید $P$ برقرار است و سپس ثابت کنید این فرض به `False` (تناقض) می‌رسد!",
      "برعکس، هر وقت فرضی مانند `hnp : ¬P` و فرضی مانند `hp : P` داشته باشید، اعمال `hnp hp` دقیقاً گواهی از نوع `False` تولید می‌کند."
    ],
    "proofTitle": "اثبات نقیض مضاعف P → ¬¬P",
    "proofState": {
      "hypotheses": [
        {
          "name": "P",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "¬¬P",
      "codeLines": [
        "-- ¬¬P یعنی (¬P) → False",
        "theorem dni (P : Prop) (hp : P) : ¬¬P := by",
        "  intro hnp",
        "  exact hnp hp"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "takeaway": "در Lean 4 همیشه `¬P` همان `P → False` است؛ بنابراین هم با `intro` وارد آن می‌شویم و هم مثل یک تابع روی فرض `P` اعمالش می‌کنیم."
  },
  {
    "id": "u4l1-concept-2",
    "type": "concept",
    "title": "اصل انفجار: exfalso و contradiction",
    "prompt": "از یک تناقض (`False`) هر گزارهٔ دلخواه $Q$ نتیجه می‌شود؛ به این قاعده **اصل انفجار** می‌گویند.",
    "body": [
      "تاکتیک `exfalso` هدف فعلی (هرچه باشد، مثل $Q$) را به `False` تغییر می‌دهد تا بتوانید از فرض‌های متناقضتان به `False` برسید.",
      "اگر در میان فرض‌ها مستقیماً `False` یا یک جفت متناقض (`hp : P` و `hnp : ¬P`) وجود داشته باشد، تاکتیک `contradiction` در یک گام هدف را می‌بندد."
    ],
    "proofTitle": "استفاده از exfalso",
    "proofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        },
        {
          "name": "hnp",
          "type": "¬P"
        }
      ],
      "goal": "False",
      "codeLines": [
        "theorem explode (P Q : Prop) (hp : P) (hnp : ¬P) : Q := by",
        "  exfalso",
        "  exact hnp hp"
      ],
      "activeLine": 2
    },
    "takeaway": "`exfalso` هدف را به `False` عوض می‌کند و `contradiction` هر تناقض آشکار میان فرض‌ها را فوراً تشخیص داده و هدف را می‌بندد."
  },
  {
    "id": "u4l1-select-1",
    "type": "tactic-select",
    "title": "ورود به هدف نقیض‌دار",
    "prompt": "با فرض `hp : P` می‌خواهیم هدف `⊢ ¬¬P` (یعنی `¬P → False`) را ثابت کنیم. اولین گام چیست؟",
    "proofTitle": "شروع اثبات ¬¬P",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "¬¬P",
      "codeLines": [
        "theorem double_neg (P : Prop) (hp : P) : ¬¬P := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "P",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        },
        {
          "name": "hnp",
          "type": "¬P"
        }
      ],
      "goal": "False",
      "codeLines": [
        "theorem double_neg (P : Prop) (hp : P) : ¬¬P := by",
        "  intro hnp"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u4l1-s1-ok",
        "label": "intro hnp",
        "feedbackFa": "دقیقاً! چون `¬¬P` همان `¬P → False` است، دستور `intro hnp` فرض `hnp : ¬P` را وارد می‌کند و هدف `False` می‌شود."
      },
      {
        "id": "u4l1-s1-wrong1",
        "label": "exact hp",
        "feedbackFa": "نوع `hp` برابر `P` است نه `¬¬P`؛ ابتدا باید با `intro hnp` نقیض بیرونی را باز کنید."
      },
      {
        "id": "u4l1-s1-wrong2",
        "label": "constructor",
        "feedbackFa": "`constructor` برای عطف (`∧`) یا دوجهتی (`↔`) است، نه نقیض (`¬`)."
      }
    ],
    "correctOptionId": "u4l1-s1-ok",
    "hint": "به یاد بیاورید که `¬A` به‌معنای `A → False` است."
  },
  {
    "id": "u4l1-predict-1",
    "type": "goal-predict",
    "title": "تغییر هدف با exfalso",
    "prompt": "در وضعیت زیر، اجرای دستور `exfalso` چه هدفی تولید می‌کند؟",
    "proofTitle": "اعمال exfalso",
    "appliedTactic": "exfalso",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        },
        {
          "name": "hnp",
          "type": "¬P"
        }
      ],
      "goal": "Q",
      "codeLines": [
        "theorem from_contra (P Q : Prop) (hp : P) (hnp : ¬P) : Q := by",
        "  exfalso"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        },
        {
          "name": "hnp",
          "type": "¬P"
        }
      ],
      "goal": "False",
      "codeLines": [
        "theorem from_contra (P Q : Prop) (hp : P) (hnp : ¬P) : Q := by",
        "  exfalso"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u4l1-p1-ok",
        "label": "⊢ False",
        "feedbackFa": "درست است؛ `exfalso` هدف را به `False` تغییر می‌دهد تا با `exact hnp hp` آن را ببندیم."
      },
      {
        "id": "u4l1-p1-wrong1",
        "label": "⊢ ¬Q",
        "feedbackFa": "`exfalso` هدف را نقیض نمی‌کند؛ بلکه آن را مستقیم به `False` تبدیل می‌کند."
      },
      {
        "id": "u4l1-p1-wrong2",
        "label": "⊢ P",
        "feedbackFa": "`exfalso` به فرض‌های محیط کاری ندارد و همیشه هدف را به `False` می‌برد."
      }
    ],
    "correctOptionId": "u4l1-p1-ok"
  },
  {
    "id": "u4l1-code-1",
    "type": "code-write",
    "title": "کدنویسی: اثبات P → ¬¬P",
    "prompt": "با استفاده از `intro` و اعمال تابع نقیض (`hnp hp`) قضیهٔ زیر را اثبات کنید.",
    "starterCode": "theorem double_neg_intro (P : Prop) (hp : P) : ¬¬P := by\n  sorry",
    "solutionCode": "theorem double_neg_intro (P : Prop) (hp : P) : ¬¬P := by\n  intro hnp\n  exact hnp hp",
    "successMessage": "عالی! نشان دادید هر گزارهٔ صادق، نقیضِ نقیض خودش را نتیجه می‌دهد.",
    "hint": "ابتدا `intro hnp` را بنویسید تا هدف `False` شود و سپس `exact hnp hp` (یا `contradiction`) را اجرا کنید."
  },
  {
    "id": "u4l1-code-2",
    "type": "code-write",
    "title": "کدنویسی: استنتاج از تناقض",
    "prompt": "با داشتن هم‌زمان `hp : P` و `hnp : ¬P`، گزارهٔ دلخواه `Q` را با `exfalso` یا `contradiction` ثابت کنید.",
    "starterCode": "theorem contra_implies_any (P Q : Prop) (hp : P) (hnp : ¬P) : Q := by\n  sorry",
    "solutionCode": "theorem contra_implies_any (P Q : Prop) (hp : P) (hnp : ¬P) : Q := by\n  exfalso\n  exact hnp hp",
    "successMessage": "آفرین! هم مسیر گام‌به‌گام `exfalso; exact hnp hp` و هم میان‌بر `contradiction` اینجا کاملاً معتبرند.",
    "hint": "می‌توانید بنویسید `exfalso` و در خط بعد `exact hnp hp`، یا یک‌جا بنویسید `contradiction`."
  }
]$json$::jsonb,
    false,
    true
  ),
  (
    (select id from public.units where slug = 'unit-4'),
    'disjunction-cases',
    2,
    'تحلیل حالت روی «یا» (∨) با rcases',
    'تحلیل حالت روی ∨',
    'شکستن فرض فصل منطقی P ∨ Q به دو شاخهٔ جداگانه با rcases h with hp | hq.',
    35,
    $json$[
  {
    "id": "u4l2-concept-1",
    "type": "concept",
    "title": "چگونه از فرض P ∨ Q استفاده کنیم؟",
    "prompt": "پیش‌تر یاد گرفتیم برای **ساختن** هدف $P \\lor Q$ از `left` یا `right` استفاده کنیم؛ اما اگر خودِ $P \\lor Q$ یک **فرض** باشد چطور؟",
    "body": [
      "وقتی فرض `h : P ∨ Q` داریم، نمی‌دانیم کدام‌یک از $P$ یا $Q$ برقرار است؛ فقط می‌دانیم دست‌کم یکی از آن‌ها درست است.",
      "بنابراین برای اثبات هدف، باید **تحلیل حالت** انجام دهیم: یک بار فرض کنیم $P$ درست است و هدف را ثابت کنیم، و یک بار دیگر فرض کنیم $Q$ درست است و دوباره هدف را ثابت کنیم!"
    ],
    "proofTitle": "تحلیل حالت با rcases",
    "proofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "h",
          "type": "P ∨ Q"
        }
      ],
      "goal": "Q ∨ P",
      "codeLines": [
        "theorem or_comm_demo (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by",
        "  rcases h with hp | hq",
        "  · right; exact hp",
        "  · left; exact hq"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "برای شکستن فرض `h : P ∨ Q` از خط عمودی (`|`) استفاده می‌کنیم: `rcases h with hp | hq` دو زیرهدف جداگانه می‌سازد."
  },
  {
    "id": "u4l2-concept-2",
    "type": "concept",
    "title": "تفاوت الگوی عطف (∧) و فصل (∨) در rcases",
    "prompt": "یک نکتهٔ کلیدی برای اینکه هرگز این دو را اشتباه نگیرید:",
    "body": [
      "در عطف (`P ∧ Q`) **هر دو** هم‌زمان برقرارند، پس از براکت جفتی `⟨hp, hq⟩` استفاده می‌کنیم و یک زیرهدف داریم که هر دو فرض در آن حضور دارند.",
      "در فصل (`P ∨ Q`) **یا یکی یا دیگری** برقرار است، پس از خط عمودی `hp | hq` استفاده می‌کنیم و **دو زیرهدف** مستقل به وجود می‌آید که در اولی `hp : P` و در دومی `hq : Q` داریم."
    ],
    "proofTitle": "دو زیرهدف پس از rcases روی ∨",
    "proofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "Q ∨ P",
      "codeLines": [
        "  rcases h with hp | hq",
        "  · right; exact hp   -- حالت ۱: فرض hp : P داریم",
        "  · left; exact hq    -- حالت ۲: فرض hq : Q داریم"
      ],
      "activeLine": 2
    },
    "takeaway": "عطف (`∧`) ⇐ `⟨hp, hq⟩` (یک هدف با دو فرض)؛ فصل (`∨`) ⇐ `hp | hq` (دو هدف جداگانه)."
  },
  {
    "id": "u4l2-select-1",
    "type": "tactic-select",
    "title": "شکستن فرض فصل منطقی",
    "prompt": "فرض `h : P ∨ Q` و دو استلزام `hpr : P → R` و `hqr : Q → R` داریم. با کدام دستور تحلیل حالت را آغاز می‌کنیم؟",
    "proofTitle": "شروع حذف فصل",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q R",
          "type": "Prop"
        },
        {
          "name": "h",
          "type": "P ∨ Q"
        },
        {
          "name": "hpr",
          "type": "P → R"
        },
        {
          "name": "hqr",
          "type": "Q → R"
        }
      ],
      "goal": "R",
      "codeLines": [
        "theorem or_elim_demo (P Q R : Prop) (h : P ∨ Q)",
        "    (hpr : P → R) (hqr : Q → R) : R := by",
        "  sorry"
      ],
      "activeLine": 3
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "P Q R",
          "type": "Prop"
        },
        {
          "name": "hpr",
          "type": "P → R"
        },
        {
          "name": "hqr",
          "type": "Q → R"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "R",
      "codeLines": [
        "theorem or_elim_demo (P Q R : Prop) (h : P ∨ Q)",
        "    (hpr : P → R) (hqr : Q → R) : R := by",
        "  rcases h with hp | hq"
      ],
      "activeLine": 3
    },
    "options": [
      {
        "id": "u4l2-s1-ok",
        "label": "rcases h with hp | hq",
        "feedbackFa": "کاملاً درست؛ در حالت اول با `exact hpr hp` و در حالت دوم با `exact hqr hq` هدف `R` بسته می‌شود."
      },
      {
        "id": "u4l2-s1-wrong1",
        "label": "rcases h with ⟨hp, hq⟩",
        "feedbackFa": "براکت `⟨hp, hq⟩` برای عطف (`∧`) است نه فصل (`∨`)؛ برای «یا» باید از `|` استفاده کرد."
      },
      {
        "id": "u4l2-s1-wrong2",
        "label": "left",
        "feedbackFa": "هدف فعلی `R` است نه یک فصل (`∨`)؛ اینجا باید فرض `h` را تحلیل حالت کنیم."
      }
    ],
    "correctOptionId": "u4l2-s1-ok",
    "hint": "برای تفکیک دو شاخهٔ «یا» از نماد `|` میان نام دو فرض استفاده کنید."
  },
  {
    "id": "u4l2-fill-1",
    "type": "fill-blank",
    "title": "جداکنندهٔ درست برای تحلیل حالت",
    "prompt": "جداکنندهٔ درست میان `hp` و `hq` را برای شکستن `h : P ∨ Q` انتخاب کنید.",
    "proofTitle": "تکمیل الگوی rcases روی ∨",
    "templatePrefix": "rcases h with hp ",
    "templateSuffix": " hq",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "h",
          "type": "P ∨ Q"
        }
      ],
      "goal": "Q ∨ P",
      "codeLines": [
        "theorem or_swap (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by",
        "  rcases h with hp ___ hq"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "Q ∨ P",
      "codeLines": [
        "theorem or_swap (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by",
        "  rcases h with hp | hq"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u4l2-f1-ok",
        "label": "|",
        "feedbackFa": "دقیقاً؛ خط عمودی `|` نشان‌دهندهٔ انشعاب دو حالت مستقل است."
      },
      {
        "id": "u4l2-f1-wrong1",
        "label": ",",
        "feedbackFa": "ویرگول برای باز کردن جفت‌ها (`∧`) داخل `⟨...⟩` به‌کار می‌رود."
      },
      {
        "id": "u4l2-f1-wrong2",
        "label": "→",
        "feedbackFa": "پیکان `→` عملگر استلزام در گزاره‌هاست نه جداکنندهٔ الگو در `rcases`."
      }
    ],
    "correctOptionId": "u4l2-f1-ok"
  },
  {
    "id": "u4l2-code-1",
    "type": "code-write",
    "title": "کدنویسی: جابه‌جایی فصل (P ∨ Q → Q ∨ P)",
    "prompt": "فرض `h : P ∨ Q` را با `rcases` به دو حالت بشکنید و در هر حالت شاخهٔ مناسب از `Q ∨ P` را انتخاب کنید.",
    "starterCode": "theorem or_comm_proof (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by\n  sorry",
    "solutionCode": "theorem or_comm_proof (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by\n  rcases h with hp | hq\n  · right\n    exact hp\n  · left\n    exact hq",
    "successMessage": "آفرین! جابه‌جایی فصل منطقی را با تحلیل حالت کامل ثابت کردید.",
    "hint": "ابتدا `rcases h with hp | hq` بنویسید؛ در حالت اول `right` و `exact hp`، در حالت دوم `left` و `exact hq`."
  },
  {
    "id": "u4l2-code-2",
    "type": "code-write",
    "title": "کدنویسی: استنتاج مشترک از دو حالت",
    "prompt": "نشان دهید اگر بدانیم $P \\lor Q$ برقرار است و هر دو حالت به $R$ می‌رسند، آنگاه $R$ برقرار است.",
    "starterCode": "theorem or_elim_proof (P Q R : Prop) (h : P ∨ Q) (hpr : P → R) (hqr : Q → R) : R := by\n  sorry",
    "solutionCode": "theorem or_elim_proof (P Q R : Prop) (h : P ∨ Q) (hpr : P → R) (hqr : Q → R) : R := by\n  rcases h with hp | hq\n  · exact hpr hp\n  · exact hqr hq",
    "successMessage": "فوق‌العاده! این دقیقاً قاعدهٔ حذف فصل منطقی در ریاضیات صوری است.",
    "hint": "با `rcases h with hp | hq` دو حالت بسازید و در هر حالت استلزام متناظر (`hpr hp` و `hqr hq`) را اعمال کنید."
  }
]$json$::jsonb,
    false,
    true
  ),
  (
    (select id from public.units where slug = 'unit-4'),
    'biconditional-iff',
    3,
    'رابطهٔ دوجهتی (↔)',
    'رابطهٔ دوجهتی (↔)',
    'ساختن هم‌ارزی منطقی P ↔ Q با constructor و باز کردن آن به دو استلزام با rcases.',
    35,
    $json$[
  {
    "id": "u4l3-concept-1",
    "type": "concept",
    "title": "«اگر و تنها اگر» در Lean 4",
    "prompt": "گزارهٔ دوجهتی $P \\leftrightarrow Q$ (به‌معنای «$P$ اگر و تنها اگر $Q$») ترکیبی از دو استلزام هم‌زمان است: `P → Q` و `Q → P`.",
    "body": [
      "وقتی هدف شما یک هم‌ارزی مانند `⊢ P ↔ Q` است، درست مانند عطف (`∧`) با تاکتیک `constructor` آن را به **دو زیرهدف** می‌شکنید: جهت رفت (`⊢ P → Q`) و جهت برگشت (`⊢ Q → P`).",
      "پس از `constructor` هر زیرهدف یک استلزام عادی است که با `intro` و تاکتیک‌های آشنا حل می‌شود."
    ],
    "proofTitle": "تقسیم P ↔ Q با constructor",
    "proofState": {
      "hypotheses": [
        {
          "name": "P",
          "type": "Prop"
        }
      ],
      "goal": "P → P",
      "codeLines": [
        "theorem iff_refl_demo (P : Prop) : P ↔ P := by",
        "  constructor",
        "  · intro hp; exact hp",
        "  · intro hp; exact hp"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "برای اثبات هدف `P ↔ Q` از `constructor` استفاده کنید تا به دو زیرهدف `P → Q` و `Q → P` تبدیل شود."
  },
  {
    "id": "u4l3-concept-2",
    "type": "concept",
    "title": "استخراج دو جهت از فرض h : P ↔ Q",
    "prompt": "اگر در فرض‌ها هم‌ارزی `h : P ↔ Q` داشته باشیم، دو راه تمیز برای استخراج جهت‌های آن داریم.",
    "body": [
      "راه اول استفاده از `rcases h with ⟨mp, mpr⟩` است که دو فرض جدید `mp : P → Q` (جهت رفت) و `mpr : Q → P` (جهت برگشت) به محیط اضافه می‌کند.",
      "راه دوم استفادهٔ مستقیم از `h.mp` (برای `P → Q`) و `h.mpr` (برای `Q → P`) درون `exact` یا `apply` است."
    ],
    "proofTitle": "باز کردن h : P ↔ Q",
    "proofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "mp",
          "type": "P → Q"
        },
        {
          "name": "mpr",
          "type": "Q → P"
        }
      ],
      "goal": "Q ↔ P",
      "codeLines": [
        "theorem iff_symm_demo (P Q : Prop) (h : P ↔ Q) : Q ↔ P := by",
        "  rcases h with ⟨mp, mpr⟩",
        "  constructor",
        "  · exact mpr",
        "  · exact mp"
      ],
      "activeLine": 2
    },
    "takeaway": "تاکتیک `rcases h with ⟨mp, mpr⟩` هم‌ارزی `P ↔ Q` را به دو استلزام `P → Q` و `Q → P` تفکیک می‌کند."
  },
  {
    "id": "u4l3-predict-1",
    "type": "goal-predict",
    "title": "زیرهدف اول پس از constructor روی ↔",
    "prompt": "اگر هدف فعلی `⊢ (P ∧ Q) ↔ (Q ∧ P)` باشد، اجرای `constructor` چه زیرهدف اولی می‌سازد؟",
    "proofTitle": "اعمال constructor روی هم‌ارزی",
    "appliedTactic": "constructor",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        }
      ],
      "goal": "(P ∧ Q) ↔ (Q ∧ P)",
      "codeLines": [
        "theorem and_iff_demo (P Q : Prop) : (P ∧ Q) ↔ (Q ∧ P) := by",
        "  constructor"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        }
      ],
      "goal": "P ∧ Q → Q ∧ P",
      "codeLines": [
        "theorem and_iff_demo (P Q : Prop) : (P ∧ Q) ↔ (Q ∧ P) := by",
        "  constructor"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u4l3-p1-ok",
        "label": "⊢ P ∧ Q → Q ∧ P",
        "feedbackFa": "دقیقاً؛ زیرهدف اول جهت رفت (`P ∧ Q → Q ∧ P`) و زیرهدف دوم جهت برگشت (`Q ∧ P → P ∧ Q`) است."
      },
      {
        "id": "u4l3-p1-wrong1",
        "label": "⊢ P ∧ Q",
        "feedbackFa": "`constructor` روی `A ↔ B` استلزام `A → B` می‌سازد، نه خود `A` به‌تنهایی."
      },
      {
        "id": "u4l3-p1-wrong2",
        "label": "⊢ P → Q",
        "feedbackFa": "`constructor` فقط عملگر بیرونی (`↔`) را می‌شکند و ساختار داخلی `P ∧ Q` دست‌نخورده می‌ماند."
      }
    ],
    "correctOptionId": "u4l3-p1-ok"
  },
  {
    "id": "u4l3-select-1",
    "type": "tactic-select",
    "title": "باز کردن فرض دوجهتی",
    "prompt": "در وضعیت زیر فرض `h : P ↔ Q` داریم. با کدام دستور هر دو استلزام آن را استخراج می‌کنیم؟",
    "proofTitle": "استخراج جهت‌های ↔",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "h",
          "type": "P ↔ Q"
        }
      ],
      "goal": "Q ↔ P",
      "codeLines": [
        "theorem swap_iff (P Q : Prop) (h : P ↔ Q) : Q ↔ P := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "mp",
          "type": "P → Q"
        },
        {
          "name": "mpr",
          "type": "Q → P"
        }
      ],
      "goal": "Q ↔ P",
      "codeLines": [
        "theorem swap_iff (P Q : Prop) (h : P ↔ Q) : Q ↔ P := by",
        "  rcases h with ⟨mp, mpr⟩"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u4l3-s1-ok",
        "label": "rcases h with ⟨mp, mpr⟩",
        "feedbackFa": "درست است؛ پس از این دستور، `mp : P → Q` و `mpr : Q → P` در اختیار شما هستند."
      },
      {
        "id": "u4l3-s1-wrong1",
        "label": "rcases h with mp | mpr",
        "feedbackFa": "در هم‌ارزی هر دو جهت هم‌زمان برقرارند، پس مانند `∧` از `⟨mp, mpr⟩` استفاده می‌کنیم نه `|`."
      },
      {
        "id": "u4l3-s1-wrong2",
        "label": "symm",
        "feedbackFa": "`symm` برای تساوی (`=`) است؛ برای `↔` باید `h` را باز کنیم و `constructor` بزنیم."
      }
    ],
    "correctOptionId": "u4l3-s1-ok"
  },
  {
    "id": "u4l3-code-1",
    "type": "code-write",
    "title": "کدنویسی: قرینگی هم‌ارزی (P ↔ Q → Q ↔ P)",
    "prompt": "فرض `h : P ↔ Q` را باز کنید و با `constructor` هم‌ارزی `Q ↔ P` را اثبات کنید.",
    "starterCode": "theorem iff_symm_proof (P Q : Prop) (h : P ↔ Q) : Q ↔ P := by\n  sorry",
    "solutionCode": "theorem iff_symm_proof (P Q : Prop) (h : P ↔ Q) : Q ↔ P := by\n  rcases h with ⟨mp, mpr⟩\n  constructor\n  · exact mpr\n  · exact mp",
    "successMessage": "عالی! قرینگی رابطهٔ «اگر و تنها اگر» را به‌صورت کاملاً صوری ثابت کردید.",
    "hint": "ابتدا `rcases h with ⟨mp, mpr⟩`، سپس `constructor` و در دو شاخه `exact mpr` و `exact mp` را بنویسید."
  },
  {
    "id": "u4l3-code-2",
    "type": "code-write",
    "title": "کدنویسی: هم‌ارزی جابه‌جایی عطف",
    "prompt": "نشان دهید دو گزارهٔ $P \\land Q$ و $Q \\land P$ با هم هم‌ارزند (`(P ∧ Q) ↔ (Q ∧ P)`).",
    "starterCode": "theorem and_comm_iff (P Q : Prop) : (P ∧ Q) ↔ (Q ∧ P) := by\n  sorry",
    "solutionCode": "theorem and_comm_iff (P Q : Prop) : (P ∧ Q) ↔ (Q ∧ P) := by\n  constructor\n  · intro h\n    rcases h with ⟨hp, hq⟩\n    exact ⟨hq, hp⟩\n  · intro h\n    rcases h with ⟨hq, hp⟩\n    exact ⟨hp, hq⟩",
    "successMessage": "فوق‌العاده! ترکیب `constructor`، `intro` و `rcases` برای اثبات یک هم‌ارزی کامل را به‌خوبی پیاده کردید.",
    "hint": "با `constructor` به دو جهت بروید؛ در هر جهت `intro h` و `rcases h with ⟨a, b⟩` بزنید و با `exact ⟨b, a⟩` (یا `constructor`) ببندید."
  }
]$json$::jsonb,
    false,
    true
  ),
  (
    (select id from public.units where slug = 'unit-4'),
    'exists-quantifier',
    4,
    'سور وجودی (∃) با use و rcases',
    'سور وجودی (∃)',
    'اثبات گزاره‌های وجودی با معرفی شاهد توسط use و استخراج شاهد از فرض‌ها با rcases.',
    40,
    $json$[
  {
    "id": "u4l4-concept-1",
    "type": "concept",
    "title": "اثبات وجود با معرفی شاهد (use)",
    "prompt": "گزارهٔ `∃ x : Nat, P x` (بخوانید: **وجود دارد** یک عدد طبیعی $x$ که شرط $P(x)$ را برآورده کند) وقتی ثابت می‌شود که یک نمونهٔ مشخص — به نام **شاهد** — ارائه دهیم.",
    "body": [
      "برای اثبات هدف `⊢ ∃ x : Nat, x + 3 = 7`، کافی است با تاکتیک `use 4` عدد $4$ را به عنوان شاهد معرفی کنیم.",
      "پس از `use 4`، سور `∃` حذف می‌شود و هدف جدید `⊢ 4 + 3 = 7` است که به‌سادگی با `rfl` بسته می‌شود!"
    ],
    "proofTitle": "ارائهٔ شاهد با use",
    "proofState": {
      "hypotheses": [],
      "goal": "4 + 3 = 7",
      "codeLines": [
        "theorem exists_demo : ∃ x : Nat, x + 3 = 7 := by",
        "  use 4",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "برای اثبات هدف `∃ x : Nat, ...`، با `use <عبارت>` یک شاهد معرفی کنید و سپس شرط باقی‌مانده را ثابت کنید."
  },
  {
    "id": "u4l4-concept-2",
    "type": "concept",
    "title": "استخراج شاهد از یک فرض وجودی",
    "prompt": "اگر یک فرض وجودی مانند `h : ∃ n : Nat, n + 0 = 5` در اختیار ما باشد چطور از آن استفاده کنیم؟",
    "body": [
      "یک فرض وجودی مثل جعبه‌ای مهروموم‌شده است که دو چیز درونش قرار دارد: یک عدد (شاهد `n`) و یک گواه که آن عدد ویژگیِ گفته‌شده را دارد (`hn : n + 0 = 5`).",
      "با دستور `rcases h with ⟨k, hk⟩` جعبه را باز می‌کنیم؛ نام متغیرها (`k` و `hk`) کاملاً به انتخاب شماست و بلافاصله به فرض‌های محیط اضافه می‌شوند!"
    ],
    "proofTitle": "باز کردن فرض ∃ با rcases",
    "proofState": {
      "hypotheses": [
        {
          "name": "k",
          "type": "Nat"
        },
        {
          "name": "hk",
          "type": "k + 0 = 5"
        }
      ],
      "goal": "∃ m : Nat, m = 5",
      "codeLines": [
        "theorem unpack_ex (h : ∃ n : Nat, n + 0 = 5) :",
        "    ∃ m : Nat, m = 5 := by",
        "  rcases h with ⟨k, hk⟩",
        "  use k",
        "  rw [Nat.add_zero] at hk",
        "  exact hk"
      ],
      "activeLine": 3
    },
    "takeaway": "`rcases h with ⟨x, hx⟩` از فرض وجودی `h` هم خودِ شاهد (`x : Nat`) و هم اثبات ویژگی آن (`hx`) را بیرون می‌آورد."
  },
  {
    "id": "u4l4-predict-1",
    "type": "goal-predict",
    "title": "هدف پس از اجرای use",
    "prompt": "اگر روی هدف `⊢ ∃ x : Nat, x + 3 = 7` دستور `use 4` را اجرا کنیم، هدف جدید چیست؟",
    "proofTitle": "جایگذاری شاهد در ∃",
    "appliedTactic": "use 4",
    "initialProofState": {
      "hypotheses": [],
      "goal": "∃ x : Nat, x + 3 = 7",
      "codeLines": [
        "theorem find_four : ∃ x : Nat, x + 3 = 7 := by",
        "  use 4"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [],
      "goal": "4 + 3 = 7",
      "codeLines": [
        "theorem find_four : ∃ x : Nat, x + 3 = 7 := by",
        "  use 4"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u4l4-p1-ok",
        "label": "⊢ 4 + 3 = 7",
        "feedbackFa": "دقیقاً؛ `use 4` متغیر `x` را در بدنهٔ گزاره با `4` جایگزین می‌کند و حالا `rfl` آن را می‌بندد."
      },
      {
        "id": "u4l4-p1-wrong1",
        "label": "⊢ ∃ x : Nat, 4 + 3 = 7",
        "feedbackFa": "با معرفی شاهد توسط `use 4`، سور وجودی `∃ x : Nat,` دیگر باقی نمی‌ماند و حذف می‌شود."
      },
      {
        "id": "u4l4-p1-wrong2",
        "label": "⊢ x = 4",
        "feedbackFa": "شاهد `4` مستقیم داخل تساوی `x + 3 = 7` جایگذاری می‌شود و هدف `4 + 3 = 7` به دست می‌آید."
      }
    ],
    "correctOptionId": "u4l4-p1-ok"
  },
  {
    "id": "u4l4-fill-1",
    "type": "fill-blank",
    "title": "انتخاب شاهد عددی مناسب",
    "prompt": "کدام عدد را باید پس از `use` بنویسیم تا هدف باقی‌مانده با `rfl` بسته شود؟",
    "proofTitle": "یافتن شاهد برای ∃",
    "templatePrefix": "use ",
    "templateSuffix": "",
    "initialProofState": {
      "hypotheses": [],
      "goal": "∃ n : Nat, n * 2 = 6",
      "codeLines": [
        "theorem half_six : ∃ n : Nat, n * 2 = 6 := by",
        "  use ___",
        "  rfl"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [],
      "goal": "3 * 2 = 6",
      "codeLines": [
        "theorem half_six : ∃ n : Nat, n * 2 = 6 := by",
        "  use 3",
        "  rfl"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u4l4-f1-ok",
        "label": "3",
        "feedbackFa": "عالی! قرار دادن $n = 3$ تساوی `3 * 2 = 6` را می‌دهد که با `rfl` بلافاصله تأیید می‌شود."
      },
      {
        "id": "u4l4-f1-wrong1",
        "label": "2",
        "feedbackFa": "اگر $n = 2$ بگذاریم هدف `2 * 2 = 6` می‌شود که نادرست است."
      },
      {
        "id": "u4l4-f1-wrong2",
        "label": "6",
        "feedbackFa": "اگر $n = 6$ بگذاریم هدف `6 * 2 = 6` (یعنی $12 = 6$) می‌شود که نادرست است."
      }
    ],
    "correctOptionId": "u4l4-f1-ok"
  },
  {
    "id": "u4l4-code-1",
    "type": "code-write",
    "title": "کدنویسی: اثبات وجود عدد",
    "prompt": "با استفاده از `use` و `rfl` نشان دهید عددی طبیعی وجود دارد که مجموع آن با $3$ برابر $7$ است.",
    "starterCode": "theorem exists_sum_seven : ∃ x : Nat, x + 3 = 7 := by\n  sorry",
    "solutionCode": "theorem exists_sum_seven : ∃ x : Nat, x + 3 = 7 := by\n  use 4\n  rfl",
    "successMessage": "عالی! اولین اثبات سور وجودی خود را با ارائهٔ شاهد دقیق کامل کردید.",
    "hint": "عدد $4$ را با `use 4` معرفی کنید و در خط بعد `rfl` بنویسید."
  },
  {
    "id": "u4l4-code-2",
    "type": "code-write",
    "title": "جمع‌بندی فصل ۴: استخراج و تحویل شاهد",
    "prompt": "از فرض `h : ∃ n : Nat, n + 0 = 5` شاهد و گواهش را با `rcases` بیرون بکشید و سپس برای هدف `∃ m : Nat, m = 5` همان شاهد را معرفی کنید.",
    "starterCode": "theorem exists_shift (h : ∃ n : Nat, n + 0 = 5) : ∃ m : Nat, m = 5 := by\n  sorry",
    "solutionCode": "theorem exists_shift (h : ∃ n : Nat, n + 0 = 5) : ∃ m : Nat, m = 5 := by\n  rcases h with ⟨k, hk⟩\n  use k\n  rw [Nat.add_zero] at hk\n  exact hk",
    "successMessage": "آفرین! فصل ۴ به پایان رسید و حالا به تمام ابزارهای منطق مرتبهٔ اول (¬، ∨، ∧، ↔، ∀، ∃) مسلط شدید.",
    "hint": "ابتدا `rcases h with ⟨k, hk⟩`، سپس `use k`، بعد `rw [Nat.add_zero] at hk` و در نهایت `exact hk` را بنویسید."
  }
]$json$::jsonb,
    false,
    true
  ),
  (
    (select id from public.units where slug = 'unit-5'),
    'intermediate-have',
    1,
    'ساخت گام‌های میانی با have',
    'گام‌های میانی (have)',
    'شکستن اثبات‌های چندمرحله‌ای به لم‌های محلی خوانا با دستور have به دو شکل خطی و بلوکی.',
    35,
    $json$[
  {
    "id": "u5l1-concept-1",
    "type": "concept",
    "title": "چرا به لم‌های میانی نیاز داریم؟",
    "prompt": "در اثبات‌های بزرگ‌تر، حرکت روبه‌جلو در گام‌های کوتاه و خوانا بسیار ساده‌تر از حل یک‌جای کل هدف است. تاکتیک `have` دقیقاً برای همین ساخته شده است.",
    "body": [
      "دستور `have hq : Q := ...` یک **واقعیت میانی** جدید به نام `hq` از نوع $Q$ می‌سازد، ابتدا از شما می‌خواهد درستی آن را نشان دهید و سپس `hq : Q` را به فهرست فرض‌های محیط اضافه می‌کند.",
      "این کار دقیقاً مثل نوشتن «ابتدا نشان می‌دهیم $Q$ برقرار است؛ سپس از $Q$ نتیجه می‌گیریم $R$» در ریاضیات کلاسیک است."
    ],
    "proofTitle": "ساخت لم محلی با have",
    "proofState": {
      "hypotheses": [
        {
          "name": "P Q R",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        },
        {
          "name": "hpq",
          "type": "P → Q"
        },
        {
          "name": "hqr",
          "type": "Q → R"
        },
        {
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "R",
      "codeLines": [
        "theorem chain_demo (P Q R : Prop) (hp : P)",
        "    (hpq : P → Q) (hqr : Q → R) : R := by",
        "  have hq : Q := hpq hp",
        "  exact hqr hq"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "takeaway": "`have h : T := ...` یک فرض محلی جدید با نام و نوع دلخواه می‌سازد و اثبات‌های بلند را مرحله‌بندی و خوانا می‌کند."
  },
  {
    "id": "u5l1-concept-2",
    "type": "concept",
    "title": "دو شکل کاربردی have: تک‌خطی و بلوکی (:= by)",
    "prompt": "بسته به سادگی یا پیچیدگی ادعای میانی، می‌توانید یکی از دو سبک زیر را بنویسید:",
    "body": [
      "**سبک تک‌خطی:** وقتی اثبات ادعای میانی یک عبارت کوتاه است، مستقیم آن را بعد از `:=` می‌نویسیم: `have hq : Q := hpq hp`.",
      "**سبک بلوکی (`:= by`):** وقتی برای اثبات ادعای میانی به چند تاکتیک نیاز دارید، بعد از `:= by` در خطوط تو‌رفته اثبات آن را می‌نویسید و پس از تمام شدنش به هدف اصلی برمی‌گردید."
    ],
    "proofTitle": "have با بلوک تاکتیکی",
    "proofState": {
      "hypotheses": [
        {
          "name": "P Q R",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        },
        {
          "name": "hpq",
          "type": "P → Q"
        },
        {
          "name": "hqr",
          "type": "Q → R"
        }
      ],
      "goal": "R",
      "codeLines": [
        "  have hq : Q := by",
        "    apply hpq",
        "    exact hp",
        "  exact hqr hq"
      ],
      "activeLine": 1
    },
    "takeaway": "در سبک بلوکی `have h : T := by`، خطوط تو‌رفته فقط زیرهدف `T` را ثابت می‌کنند و خط هم‌تراز بعدی دوباره روی هدف اصلی اجرا می‌شود."
  },
  {
    "id": "u5l1-predict-1",
    "type": "goal-predict",
    "title": "اثر have روی محیط فرض‌ها",
    "prompt": "با اجرای `have hq : Q := hpq hp`، کدام فرض جدید به محیط اضافه می‌شود و هدف چه تغییری می‌کند؟",
    "proofTitle": "بررسی وضعیت پس از have",
    "appliedTactic": "have hq : Q := hpq hp",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q R",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        },
        {
          "name": "hpq",
          "type": "P → Q"
        },
        {
          "name": "hqr",
          "type": "Q → R"
        }
      ],
      "goal": "R",
      "codeLines": [
        "theorem forward_step (P Q R : Prop) (hp : P)",
        "    (hpq : P → Q) (hqr : Q → R) : R := by",
        "  have hq : Q := hpq hp"
      ],
      "activeLine": 3
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "P Q R",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        },
        {
          "name": "hpq",
          "type": "P → Q"
        },
        {
          "name": "hqr",
          "type": "Q → R"
        },
        {
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "R",
      "codeLines": [
        "theorem forward_step (P Q R : Prop) (hp : P)",
        "    (hpq : P → Q) (hqr : Q → R) : R := by",
        "  have hq : Q := hpq hp"
      ],
      "activeLine": 3
    },
    "options": [
      {
        "id": "u5l1-p1-ok",
        "label": "فرض hq : Q اضافه می‌شود و هدف همچنان ⊢ R می‌ماند",
        "feedbackFa": "دقیقاً! `have` هدف اصلی را تغییر نمی‌دهد؛ فقط فرض اثبات‌شدهٔ `hq : Q` را به ابزارهای شما اضافه می‌کند."
      },
      {
        "id": "u5l1-p1-wrong1",
        "label": "هدف به ⊢ Q تغییر می‌کند",
        "feedbackFa": "چون اثبات `hq` همان‌جا با `hpq hp` کامل شده است، هدف اصلی بدون تغییر (`⊢ R`) باقی می‌ماند."
      },
      {
        "id": "u5l1-p1-wrong2",
        "label": "هدف بلافاصله بسته می‌شود",
        "feedbackFa": "ما فقط `Q` را ثابت کردیم؛ برای بستن `R` هنوز باید `exact hqr hq` را بنویسیم."
      }
    ],
    "correctOptionId": "u5l1-p1-ok"
  },
  {
    "id": "u5l1-fill-1",
    "type": "fill-blank",
    "title": "تکمیل دستور have تک‌خطی",
    "prompt": "جای خالی را با عبارت مناسب برای ساخت گواه `hq : Q` پر کنید.",
    "proofTitle": "تکمیل have",
    "templatePrefix": "have hq : Q := ",
    "templateSuffix": "",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q R",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        },
        {
          "name": "hpq",
          "type": "P → Q"
        },
        {
          "name": "hqr",
          "type": "Q → R"
        }
      ],
      "goal": "R",
      "codeLines": [
        "  have hq : Q := ___",
        "  exact hqr hq"
      ],
      "activeLine": 1
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "P Q R",
          "type": "Prop"
        },
        {
          "name": "hp",
          "type": "P"
        },
        {
          "name": "hpq",
          "type": "P → Q"
        },
        {
          "name": "hqr",
          "type": "Q → R"
        },
        {
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "R",
      "codeLines": [
        "  have hq : Q := hpq hp",
        "  exact hqr hq"
      ],
      "activeLine": 1
    },
    "options": [
      {
        "id": "u5l1-f1-ok",
        "label": "hpq hp",
        "feedbackFa": "درست است؛ اعمال `hpq : P → Q` روی `hp : P` دقیقاً گواهی از نوع `Q` می‌سازد."
      },
      {
        "id": "u5l1-f1-wrong1",
        "label": "hqr hp",
        "feedbackFa": "`hqr` ورودی از نوع `Q` می‌خواهد نه `P`؛ باید از `hpq hp` استفاده کنید."
      },
      {
        "id": "u5l1-f1-wrong2",
        "label": "hp",
        "feedbackFa": "`hp` از نوع `P` است نه `Q`."
      }
    ],
    "correctOptionId": "u5l1-f1-ok"
  },
  {
    "id": "u5l1-code-1",
    "type": "code-write",
    "title": "کدنویسی: زنجیرهٔ استنتاج با have",
    "prompt": "با ساختن یک گام میانی `have hq : Q := ...` (تک‌خطی یا بلوکی)، از `hp` به `R` برسید.",
    "starterCode": "theorem chain_with_have (P Q R : Prop) (hp : P) (hpq : P → Q) (hqr : Q → R) : R := by\n  sorry",
    "solutionCode": "theorem chain_with_have (P Q R : Prop) (hp : P) (hpq : P → Q) (hqr : Q → R) : R := by\n  have hq : Q := by\n    apply hpq\n    exact hp\n  exact hqr hq",
    "successMessage": "عالی! هم سبک `have hq : Q := hpq hp` و هم سبک بلوکی `:= by` ساختار اثبات شما را فوق‌العاده خوانا می‌کنند.",
    "hint": "ابتدا `have hq : Q := hpq hp` (یا بلوک `:= by`) را بنویسید و در خط آخر `exact hqr hq` را اجرا کنید."
  },
  {
    "id": "u5l1-code-2",
    "type": "code-write",
    "title": "کدنویسی: لم میانی عددی با have",
    "prompt": "ابتدا با `have h1 : a + 0 = b := by` تساوی میانی را ثابت کنید و سپس با `rw [Nat.add_zero, h1]` هدف اصلی را ببندید.",
    "starterCode": "theorem nat_have_step (a b : Nat) (h : a = b) : (a + 0) + 0 = b := by\n  sorry",
    "solutionCode": "theorem nat_have_step (a b : Nat) (h : a = b) : (a + 0) + 0 = b := by\n  have h1 : a + 0 = b := by\n    rw [Nat.add_zero]\n    exact h\n  rw [Nat.add_zero, h1]",
    "successMessage": "آفرین! به‌خوبی دیدید که چطور یک بلوک `have` می‌تواند چند تاکتیک `rw` و `exact` را در خود جای دهد.",
    "hint": "یک بلوک `have h1 : a + 0 = b := by` بسازید، درونش `rw [Nat.add_zero]` و `exact h` بنویسید و بیرونش `rw [Nat.add_zero, h1]` را بزنید."
  }
]$json$::jsonb,
    false,
    true
  ),
  (
    (select id from public.units where slug = 'unit-5'),
    'rewrite-at-and-simp',
    2,
    'بازنویسی درون فرض‌ها (at h) و ساده‌سازی با simp',
    'at h و ساده‌سازی simp',
    'تمیز کردن فرض‌های شلوغ با rw [...] at h و ساده‌سازی خودکار عبارت‌ها با simp.',
    35,
    $json$[
  {
    "id": "u5l2-concept-1",
    "type": "concept",
    "title": "بازنویسی درون فرض‌ها با at h",
    "prompt": "گاهی هدف شما تمیز و ساده است (مثلاً `⊢ a = b`)، اما خودِ **فرض** شلوغ است (`h : a + 0 = b * 1`).",
    "body": [
      "تاکتیک `rw [rule]` به‌طور پیش‌فرض فقط روی هدف عمل می‌کند. اما اگر در انتهای آن بنویسید `at h`، بازنویسی دقیقاً **درون فرض `h`** انجام می‌شود!",
      "مثلاً دستور `rw [Nat.add_zero, Nat.mul_one] at h` فرض شلوغ `h : a + 0 = b * 1` را مستقیم به فرض تمیز `h : a = b` تبدیل می‌کند."
    ],
    "proofTitle": "تمیز کردن فرض با at h",
    "proofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a = b"
        }
      ],
      "goal": "a = b",
      "codeLines": [
        "theorem clean_hyp_demo (a b : Nat) (h : a + 0 = b * 1) : a = b := by",
        "  rw [Nat.add_zero, Nat.mul_one] at h",
        "  exact h"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "هرگاه لازم شد فرضی را قبل از استفاده ساده یا تغییر شکل دهید، از پسوند `at h` پس از `rw [...]` استفاده کنید."
  },
  {
    "id": "u5l2-concept-2",
    "type": "concept",
    "title": "ساده‌ساز خودکار: تاکتیک simp",
    "prompt": "وقتی عبارتی پر از صفرهای اضافه و ضریب‌های $1$ است (مانند `(0 + a) * 1 = b + 0`)، نوشتن تک‌تک لم‌ها زمان‌بر است.",
    "body": [
      "تاکتیک `simp` مجموعه‌ای از قوانین استاندارد ساده‌سازی (`+ 0`، `0 +`، `* 1`، `1 *`، `* 0`، `0 *`) را تا رسیدن به ساده‌ترین شکل ممکن به‌طور خودکار اعمال می‌کند.",
      "علاوه بر این، می‌توانید با `simp [h]` فرض‌های محلی خود را هم به فهرست ساده‌سازی اضافه کنید تا یک‌جا هدف را ساده کرده و ببندد!"
    ],
    "proofTitle": "قدرت simp [h]",
    "proofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a = b"
        }
      ],
      "goal": "(0 + a) * 1 = b + 0",
      "codeLines": [
        "theorem simp_demo (a b : Nat) (h : a = b) :",
        "    (0 + a) * 1 = b + 0 := by",
        "  simp [h]"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "takeaway": "`simp` ساده‌سازی‌های تکراری حسابی را خودکار انجام می‌دهد و `simp [h]` فرض `h` را نیز در ساده‌سازی به‌کار می‌برد."
  },
  {
    "id": "u5l2-select-1",
    "type": "tactic-select",
    "title": "انتخاب دستور بازنویسی روی فرض",
    "prompt": "فرض `h : a + 0 = b` داریم و هدف `⊢ a = b` است. کدام دستور فرض `h` را مستقیماً به `a = b` تبدیل می‌کند؟",
    "proofTitle": "بازنویسی در فرض h",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a + 0 = b"
        }
      ],
      "goal": "a = b",
      "codeLines": [
        "theorem use_at_h (a b : Nat) (h : a + 0 = b) : a = b := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a = b"
        }
      ],
      "goal": "a = b",
      "codeLines": [
        "theorem use_at_h (a b : Nat) (h : a + 0 = b) : a = b := by",
        "  rw [Nat.add_zero] at h"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u5l2-s1-ok",
        "label": "rw [Nat.add_zero] at h",
        "feedbackFa": "دقیقاً! با `at h` بازنویسی روی فرض `h` اجرا می‌شود و سپس `exact h` هدف را می‌بندد."
      },
      {
        "id": "u5l2-s1-wrong1",
        "label": "rw [Nat.add_zero]",
        "feedbackFa": "در هدف فعلی (`a = b`) عبارت `+ 0` وجود ندارد؛ پس `rw` بدون `at h` الگو را پیدا نمی‌کند."
      },
      {
        "id": "u5l2-s1-wrong2",
        "label": "rw [h]",
        "feedbackFa": "سمت چپ `h` برابر `a + 0` است که در هدف `a = b` وجود ندارد."
      }
    ],
    "correctOptionId": "u5l2-s1-ok",
    "hint": "به یاد داشته باشید که برای تغییر دادن یک فرض باید `at h` را به انتهای `rw` اضافه کنید."
  },
  {
    "id": "u5l2-predict-1",
    "type": "goal-predict",
    "title": "پیش‌بینی نتیجهٔ simp",
    "prompt": "اجرای دستور `simp` (بدون فرض `h`) روی هدف `⊢ (a + 0) * 1 = b + 0` چه هدفی باقی می‌گذارد؟",
    "proofTitle": "اثر simp روی هدف",
    "appliedTactic": "simp",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        }
      ],
      "goal": "(a + 0) * 1 = b + 0",
      "codeLines": [
        "  simp"
      ],
      "activeLine": 1
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        }
      ],
      "goal": "a = b",
      "codeLines": [
        "  simp"
      ],
      "activeLine": 1
    },
    "options": [
      {
        "id": "u5l2-p1-ok",
        "label": "⊢ a = b",
        "feedbackFa": "عالی! `simp` هر سه عبارت `+ 0` و `* 1` را پاک می‌کند و هستهٔ سادهٔ `a = b` را باقی می‌گذارد."
      },
      {
        "id": "u5l2-p1-wrong1",
        "label": "⊢ a * 1 = b",
        "feedbackFa": "`simp` قانون `Nat.mul_one` را نیز می‌شناسد، پس `* 1` را هم حذف می‌کند."
      },
      {
        "id": "u5l2-p1-wrong2",
        "label": "⊢ 0 = 0",
        "feedbackFa": "ضرب در $1$ و جمع با $0$ متغیرهای `a` و `b` را صفر نمی‌کنند."
      }
    ],
    "correctOptionId": "u5l2-p1-ok"
  },
  {
    "id": "u5l2-code-1",
    "type": "code-write",
    "title": "کدنویسی: بازنویسی درون فرض",
    "prompt": "فرض `h : a + 0 = b * 1` را با `rw [...] at h` (یا `simp at h`) ساده کنید و سپس هدف `a = b` را ببندید.",
    "starterCode": "theorem hyp_clean_rw (a b : Nat) (h : a + 0 = b * 1) : a = b := by\n  sorry",
    "solutionCode": "theorem hyp_clean_rw (a b : Nat) (h : a + 0 = b * 1) : a = b := by\n  rw [Nat.add_zero, Nat.mul_one] at h\n  exact h",
    "successMessage": "دقیق و تمیز! توانستید پیش از تحویل فرض، شلوغی‌های آن را با `at h` پاک‌سازی کنید.",
    "hint": "بنویسید `rw [Nat.add_zero, Nat.mul_one] at h` و در خط بعدی `exact h`."
  },
  {
    "id": "u5l2-code-2",
    "type": "code-write",
    "title": "کدنویسی: ساده‌سازی یک‌مرحله‌ای با simp",
    "prompt": "قضیهٔ زیر را تنها با یک دستور `simp [h]` (یا ترکیب `simp` و `exact h`) ثابت کنید.",
    "starterCode": "theorem simp_arith_identity (a b : Nat) (h : a = b) : (0 + a) * 1 = b + 0 := by\n  sorry",
    "solutionCode": "theorem simp_arith_identity (a b : Nat) (h : a = b) : (0 + a) * 1 = b + 0 := by\n  simp [h]",
    "successMessage": "فوق‌العاده! یک خط `simp [h]` کار چندین گام `rw` را با دقت کامل ریاضی انجام داد.",
    "hint": "کافی است بنویسید `simp [h]`."
  }
]$json$::jsonb,
    false,
    true
  ),
  (
    (select id from public.units where slug = 'unit-5'),
    'course-capstone',
    3,
    'جمع‌بندی و اثبات‌های جامع پایانی',
    'اثبات‌های جامع پایانی',
    'ترکیب همهٔ تاکتیک‌های دوره در اثبات‌های چندمرحله‌ای شامل سورها، منطق، have و simp.',
    50,
    $json$[
  {
    "id": "u5l3-concept-1",
    "type": "concept",
    "title": "نقشهٔ کامل جعبه‌ابزار اثبات شما",
    "prompt": "از اولین آشنایی با مفهوم اثبات صوری تا اینجا، اکنون جعبه‌ابزاری کامل از تاکتیک‌های Lean 4 در اختیار دارید.",
    "body": [
      "برای **تساوی و اعداد طبیعی**: `rfl`، `rw` (مستقیم، معکوس `←` و `at h`)، `simp` و **استقرای ریاضی** (`induction`).",
      "برای **منطق و سورها**: `intro` و `apply` (برای `→` و `∀`)، `constructor` و `rcases` (برای `∧`، `∨`، `↔` و `∃`)، `left`/`right`، `exfalso`/`contradiction`، `use` و ساختاردهی با `have`.",
      "در این درس پایانی، این ابزارها را در دو اثبات ترکیبی واقعی کنار هم می‌آوریم."
    ],
    "proofTitle": "الگوی یک اثبات ترکیبی تمیز",
    "proofState": {
      "hypotheses": [],
      "goal": "∀ n : Nat, ∃ m : Nat, m + 0 = n",
      "codeLines": [
        "theorem combo_preview : ∀ n : Nat, ∃ m : Nat, m + 0 = n := by",
        "  intro n",
        "  use n",
        "  simp"
      ],
      "activeLine": 1,
      "accomplished": true
    },
    "takeaway": "راز حل قضایای ترکیبی این است که همیشه به **عملگر بیرونی‌ترین لایهٔ هدف** نگاه کنید و تاکتیک متناظر آن را بزنید."
  },
  {
    "id": "u5l3-select-1",
    "type": "tactic-select",
    "title": "تشخیص لایهٔ بیرونی هدف",
    "prompt": "در هدف `⊢ ∀ n : Nat, ∃ m : Nat, m + 0 = n`، ابتدا باید کدام عملگر بیرونی را باز کنیم؟",
    "proofTitle": "شروع اثبات ترکیبی ∀ و ∃",
    "initialProofState": {
      "hypotheses": [],
      "goal": "∀ n : Nat, ∃ m : Nat, m + 0 = n",
      "codeLines": [
        "theorem forall_ex_step : ∀ n : Nat, ∃ m : Nat, m + 0 = n := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "∃ m : Nat, m + 0 = n",
      "codeLines": [
        "theorem forall_ex_step : ∀ n : Nat, ∃ m : Nat, m + 0 = n := by",
        "  intro n"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u5l3-s1-ok",
        "label": "intro n",
        "feedbackFa": "دقیقاً! لایهٔ بیرونی سور عمومی `∀ n : Nat` است، پس ابتدا `n` را با `intro n` وارد می‌کنیم و بعد با `use n` شاهد را می‌دهیم."
      },
      {
        "id": "u5l3-s1-wrong1",
        "label": "use n",
        "feedbackFa": "هنوز `n` وارد محیط نشده و لایهٔ بیرونی `∀` است نه `∃`؛ ابتدا `intro n` لازم است."
      },
      {
        "id": "u5l3-s1-wrong2",
        "label": "simp",
        "feedbackFa": "ابتدا باید سورهای بیرونی را با `intro` و `use` باز کنید تا به تساوی عددی برسید."
      }
    ],
    "correctOptionId": "u5l3-s1-ok"
  },
  {
    "id": "u5l3-predict-1",
    "type": "goal-predict",
    "title": "هدف پس از معرفی متغیر و شاهد",
    "prompt": "پس از اجرای `intro n` و سپس `use n` روی `∀ n : Nat, ∃ m : Nat, m + 0 = n`، چه تساوی ساده‌ای باقی می‌ماند؟",
    "proofTitle": "پس از use n",
    "appliedTactic": "use n",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "∃ m : Nat, m + 0 = n",
      "codeLines": [
        "  intro n",
        "  use n"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "n + 0 = n",
      "codeLines": [
        "  intro n",
        "  use n"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "u5l3-p1-ok",
        "label": "⊢ n + 0 = n",
        "feedbackFa": "درست است؛ که در یک گام با `rfl` یا `simp` بسته می‌شود!"
      },
      {
        "id": "u5l3-p1-wrong1",
        "label": "⊢ 0 + n = n",
        "feedbackFa": "در گزارهٔ اصلی `m + 0 = n` بود، پس با جایگذاری `n` به‌جای `m` هدف `n + 0 = n` می‌شود."
      },
      {
        "id": "u5l3-p1-wrong2",
        "label": "⊢ ∃ m : Nat, n + 0 = n",
        "feedbackFa": "دستور `use n` سور وجودی `∃` را مصرف و حذف می‌کند."
      }
    ],
    "correctOptionId": "u5l3-p1-ok"
  },
  {
    "id": "u5l3-code-1",
    "type": "code-write",
    "title": "چالش جامع ۱: ترکیب ∀، ∃ و ساده‌سازی",
    "prompt": "قضیهٔ `∀ n : Nat, ∃ m : Nat, m + 0 = n` را با ترکیب `intro`، `use` و `simp` (یا `rfl`) اثبات کنید.",
    "starterCode": "theorem forall_exists_clean : ∀ n : Nat, ∃ m : Nat, m + 0 = n := by\n  sorry",
    "solutionCode": "theorem forall_exists_clean : ∀ n : Nat, ∃ m : Nat, m + 0 = n := by\n  intro n\n  use n\n  simp",
    "successMessage": "عالی بود! حرکت روان میان سور عمومی، سور وجودی و ساده‌سازی حسابی را به‌زیبایی اجرا کردید.",
    "hint": "به‌ترتیب `intro n`، سپس `use n` و در نهایت `simp` (یا `rfl`) را بنویسید."
  },
  {
    "id": "u5l3-code-2",
    "type": "code-write",
    "title": "چالش جامع ۲: اثبات ترکیبی منطق و have",
    "prompt": "در آخرین چالش دوره، با ترکیب `rcases` (روی `↔`)، `have`، `constructor` و `left` قضیهٔ زیر را اثبات کنید.",
    "starterCode": "theorem capstone_logic_bridge (P Q R : Prop) (h : P ↔ Q) (hqr : Q → R) (hp : P) : R ∧ (P ∨ Q) := by\n  sorry",
    "solutionCode": "theorem capstone_logic_bridge (P Q R : Prop) (h : P ↔ Q) (hqr : Q → R) (hp : P) : R ∧ (P ∨ Q) := by\n  rcases h with ⟨mp, mpr⟩\n  have hq : Q := mp hp\n  constructor\n  · exact hqr hq\n  · left\n    exact hp",
    "successMessage": "باشکوه بود! تمام مهارت‌های منطقی و ساختاری دوره را در یک اثبات کامل و بی‌نقص ترکیب کردید.",
    "hint": "ابتدا `rcases h with ⟨mp, mpr⟩` و `have hq : Q := mp hp` بنویسید؛ سپس با `constructor` دو بخش `R` (با `exact hqr hq`) و `P ∨ Q` (با `left; exact hp`) را ببندید."
  },
  {
    "id": "u5l3-concept-2",
    "type": "concept",
    "title": "پایان مسیر آموزشی؛ آغاز اثبات‌نویسی مستقل",
    "prompt": "تبریک می‌گوییم! شما تمام فصل‌های مسیر یادگیری برهان (از آشنایی با Lean 4 تا استقرا، منطق کامل و تاکتیک‌های پیشرفته) را با موفقیت به پایان رساندید.",
    "body": [
      "اکنون می‌توانید یک قضیهٔ ریاضی را بخوانید، هدف‌ها و فرض‌هایش را تحلیل کنید، لم‌های میانی بسازید و اثبات صوری آن را به‌گونه‌ای بنویسید که توسط ماشین به‌طور قطعی تأیید شود.",
      "برای تسلط عمیق‌تر و محک زدن مهارتتان در چالش‌های متنوع، به بخش **تمرین‌ها** سر بزنید و چالش روزانه را هر روز امتحان کنید!"
    ],
    "proofTitle": "Q.E.D. — تمام هدف‌ها بسته شدند",
    "proofState": {
      "hypotheses": [],
      "goal": "True",
      "codeLines": [
        "-- مسیر آموزشی کامل شد!",
        "theorem borhan_mastery : True := by",
        "  trivial"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "takeaway": "مهارت اثبات‌نویسی با حل مسئله زنده می‌ماند؛ چالش روزانه و بانک ۴۰ تمرین برهان آمادهٔ شماست!"
  }
]$json$::jsonb,
    false,
    true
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
  is_published = excluded.is_published;

-- 3. Retire the two legacy coming-soon placeholder rows from Unit 3 cleanly
update public.lessons
set is_published = false
where slug in ('induction-basics', 'nat-add-comm')
  and coming_soon = true;

commit;
