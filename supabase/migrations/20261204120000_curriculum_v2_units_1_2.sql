-- Phase 9: Full Beginner-Friendly Curriculum (Unit 1 & Unit 2 + Unit 3 Preview) with code-write Steps
-- Replaces earlier placeholder units/lessons cleanly while preserving compatible slugs.

begin;

insert into public.units (slug, order_index, title, summary, coming_soon, is_published)
values
('unit-1', 1, 'مبانی و زبان Lean 4', 'آشنایی از صفر با ساختار قضیه، نوع‌ها، تساوی و بازنویسی گام‌به‌گام.', false, true),
('unit-2', 2, 'منطق گزاره‌ای و اثبات‌های چندمرحله‌ای', 'تسلط بر استلزام، سور عمومی و ترکیب‌های «و» و «یا» در اثبات‌های چندگامی.', false, true),
('unit-3', 3, 'استقرای ریاضی و ساختارهای طبیعی', 'اثبات قضایای ساختاری جمع و ضرب روی اعداد طبیعی با استقرا.', true, true)
on conflict (slug) do update
  set order_index = excluded.order_index,
      title = excluded.title,
      summary = excluded.summary,
      coming_soon = excluded.coming_soon,
      is_published = excluded.is_published;

insert into public.lessons (unit_id, slug, order_index, title, short_title, summary, xp_reward, steps, coming_soon, is_published)
values
(
  (select id from public.units where slug = 'unit-1'),
  'anatomy-of-proof',
  1,
  'آناتومی یک قضیه',
  'آناتومی قضیه',
  'شناخت نوع‌ها، ساختار قضیه، فرض‌ها و هدف در محیط اثبات.',
  25,
  $json$[
  {
    "id": "u1-l1-s1-types",
    "type": "concept",
    "title": "هر شیء یک «نوع» دارد",
    "prompt": "در اثبات صوری، پیش از کار با هر متغیر، نوع آن را دقیق مشخص می‌کنیم.",
    "proofTitle": "معرفی متغیر عدد طبیعی",
    "body": [
      "نوشتهٔ `a : Nat` به این معناست که $a$ یک عدد طبیعی ($a \\in \\mathbb{N}$) است. علامت دونقطه `:` را «از نوعِ» بخوانید.",
      "وقتی می‌نویسیم `(a b : Nat)`، هر دو متغیر $a$ و $b$ را به‌عنوان عددهای طبیعی دلخواه معرفی کرده‌ایم تا حکم برای همهٔ مقادیر ممکن آن‌ها درست باشد."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "a",
          "type": "Nat"
        }
      ],
      "goal": "a = a",
      "codeLines": [
        "example (a : Nat) : a = a := by",
        "  rfl"
      ],
      "activeLine": 1
    },
    "takeaway": "عبارت `x : T` یعنی «متغیر $x$ از نوع $T$ است»؛ مثلاً `n : Nat` یعنی $n$ یک عدد طبیعی است."
  },
  {
    "id": "u1-l1-s2-header",
    "type": "concept",
    "title": "ساختار خط قضیه و شروع اثبات",
    "prompt": "بیایید هر تکه از سرآیند یک قضیه را از چپ به راست بخوانیم.",
    "proofTitle": "تفاوت theorem و example",
    "body": [
      "کلمهٔ `theorem` یک قضیهٔ نام‌دار تعریف می‌کند تا بعداً بتوان به نام آن ارجاع داد؛ در مقابل `example` برای تمرین‌های بی‌نام به کار می‌رود.",
      "پس از نام قضیه و ورودی‌ها، علامت `:` حکم اصلی را مشخص می‌کند. در نهایت عبارت `:= by` دروازهٔ ورود به «حالت تاکتیک» است؛ یعنی جایی که اثبات را خط‌به‌خط می‌نویسیم."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "a",
          "type": "Nat"
        }
      ],
      "goal": "a = a",
      "codeLines": [
        "theorem self_eq (a : Nat) : a = a := by",
        "  sorry"
      ],
      "activeLine": 1
    },
    "takeaway": "هر قضیه از سه بخش ساخته می‌شود: ورودی‌ها، حکم پس از `:`، و بدنهٔ اثبات پس از `:= by`."
  },
  {
    "id": "u1-l1-s3-tactic-state",
    "type": "concept",
    "title": "خواندن کادر وضعیت اثبات",
    "prompt": "در هر لحظه از اثبات، کادر وضعیت دقیقاً نشان می‌دهد چه داریم و به کجا باید برسیم.",
    "proofTitle": "فرض‌ها در بالا، هدف کنار ⊢",
    "body": [
      "سطرهای بالایی کادر وضعیت، **فرض‌ها (Hypotheses)** هستند؛ یعنی متغیرها و تساوی‌هایی که در اختیار داریم (مانند `h : a = b`).",
      "سطر پایینی که با نماد `⊢` شروع می‌شود، **هدف (Goal)** نام دارد. کار ما این است که با اجرای تاکتیک‌ها، هدف را کاملاً ببندیم تا هیچ هدفی باقی نماند."
    ],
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
      "goal": "a + 1 = b + 1",
      "codeLines": [
        "theorem add_one_demo (a b : Nat) (h : a = b) : a + 1 = b + 1 := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "takeaway": "نماد `⊢` همیشه نشانهٔ «هدف فعلی» است که باید ثابت شود."
  },
  {
    "id": "u1-l1-s4-tactic-select-first",
    "type": "tactic-select",
    "title": "اولین تجربهٔ بستن یک هدف",
    "prompt": "هدف ما تساوی عددی $2 + 2 = 4$ است. کدام دستور اثبات این تساوی بدیهی را می‌بندد؟",
    "proofTitle": "تمرین ۱: بستن تساوی عددی",
    "hint": "وقتی دو طرف تساوی پس از محاسبه دقیقاً برابرند، تاکتیک `rfl` هدف را می‌بندد.",
    "initialProofState": {
      "hypotheses": [],
      "goal": "2 + 2 = 4",
      "codeLines": [
        "example : 2 + 2 = 4 := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [],
      "goal": "2 + 2 = 4",
      "codeLines": [
        "example : 2 + 2 = 4 := by",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "opt-rfl",
        "label": "rfl",
        "feedbackFa": "عالی! دو طرف تساوی $2 + 2 = 4$ پس از محاسبه یکسان‌اند و `rfl` هدف را فوراً می‌بندد."
      },
      {
        "id": "opt-sorry",
        "label": "sorry",
        "feedbackFa": "`sorry` فقط یک جای‌خالی موقت است و اثبات واقعی به حساب نمی‌آید."
      },
      {
        "id": "opt-nat",
        "label": "Nat",
        "feedbackFa": "`Nat` نام نوع اعداد طبیعی است، نه یک دستور برای بستن هدف."
      }
    ],
    "correctOptionId": "opt-rfl"
  },
  {
    "id": "u1-l1-s5-fill-blank-header",
    "type": "fill-blank",
    "title": "شروع بلوک تاکتیک‌ها",
    "prompt": "برای بستن تساوی $5 = 5$ پس از `:= by` کدام کلمه باید در جای خالی قرار بگیرد؟",
    "proofTitle": "تمرین ۲: تکمیل بدنهٔ اثبات",
    "hint": "همان تاکتیکی که در گام پیشین تساوی عددی را بست انتخاب کنید.",
    "templatePrefix": "  ",
    "templateSuffix": "",
    "initialProofState": {
      "hypotheses": [],
      "goal": "5 = 5",
      "codeLines": [
        "theorem five_eq_five : 5 = 5 := by",
        "  ___"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [],
      "goal": "5 = 5",
      "codeLines": [
        "theorem five_eq_five : 5 = 5 := by",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "tok-rfl",
        "label": "rfl",
        "feedbackFa": "درست است؛ دو طرف تساوی عیناً برابرند و `rfl` اثبات را کامل می‌کند."
      },
      {
        "id": "tok-by",
        "label": "by",
        "feedbackFa": "کلمهٔ `by` قبلاً در خط سرآیند نوشته شده و خودش هدف را نمی‌بندد."
      },
      {
        "id": "tok-theorem",
        "label": "theorem",
        "feedbackFa": "`theorem` فقط در آغاز تعریف قضیه می‌آید و یک تاکتیک نیست."
      }
    ],
    "correctOptionId": "tok-rfl"
  },
  {
    "id": "u1-l1-s6-goal-predict-anatomy",
    "type": "goal-predict",
    "title": "شناخت هدف واقعی یک قضیه",
    "prompt": "با توجه به کد زیر، پس از اجرای `rfl` روی تساوی $3 + 2 = 5$ وضعیت اثبات چه می‌شود؟",
    "proofTitle": "تمرین ۳: نتیجهٔ بستن آخرین هدف",
    "hint": "در این قضیه تنها یک هدف داریم و `rfl` همان را می‌بندد.",
    "appliedTactic": "rfl",
    "initialProofState": {
      "hypotheses": [],
      "goal": "3 + 2 = 5",
      "codeLines": [
        "example : 3 + 2 = 5 := by",
        "  rfl"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [],
      "goal": "3 + 2 = 5",
      "codeLines": [
        "example : 3 + 2 = 5 := by",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "opt-done",
        "label": "Goals accomplished",
        "feedbackFa": "دقیقاً! وقتی آخرین هدف بسته شود، هیچ هدفی باقی نمی‌ماند و اثبات تأیید می‌شود."
      },
      {
        "id": "opt-goal-5",
        "label": "⊢ 5 = 5",
        "feedbackFa": "`rfl` هدف را باز نگه نمی‌دارد؛ بلافاصله تساوی یکسان را می‌بندد."
      },
      {
        "id": "opt-goal-nat",
        "label": "⊢ Nat",
        "feedbackFa": "هدف یک گزارهٔ تساوی بود و پس از `rfl` به‌کلی بسته می‌شود."
      }
    ],
    "correctOptionId": "opt-done"
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'unit-1'),
  'intro-rfl-rw',
  2,
  'تساوی بدیهی و تاکتیک rfl',
  'تساوی و rfl',
  'درک دقیق بازتاب (rfl)، مرز کاربرد آن و نوشتن اولین کد اثبات.',
  25,
  $json$[
  {
    "id": "u1-l2-s1-concept-rfl",
    "type": "concept",
    "title": "خاصیت بازتاب: هر چیز برابر خودش است",
    "prompt": "تاکتیک `rfl` (کوتاه‌شدهٔ Reflexivity) زمانی موفق می‌شود که دو طرف تساوی از نظر تعریفی یکسان باشند.",
    "proofTitle": "کاربردهای مجاز rfl",
    "body": [
      "نه تنها عبارت‌های ظاهراً یکسان مانند $x = x$ یا $x + 1 = x + 1$، بلکه تساوی‌هایی که با محاسبهٔ مستقیم یکی می‌شوند (مانند $3 + 4 = 7$ و حتی $n + 0 = n$) نیز با `rfl` بسته می‌شوند.",
      "زیرا جمع روی اعداد طبیعی طوری تعریف شده که افزودن $0$ در سمت راست، عبارت را بدون تغییر برمی‌گرداند."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "n + 0 = n",
      "codeLines": [
        "theorem add_zero_def (n : Nat) : n + 0 = n := by",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "اگر دو طرف تساوی پس از ساده‌سازی تعریفی کاملاً یکی باشند، یک `rfl` ساده کل اثبات است."
  },
  {
    "id": "u1-l2-s2-concept-rfl-limit",
    "type": "concept",
    "title": "چه زمانی rfl شکست می‌خورد؟",
    "prompt": "یک اشتباه رایج تازه‌کارها این است که فکر می‌کنند `rfl` می‌تواند از فرض‌ها استفاده کند.",
    "proofTitle": "مرز توانایی rfl",
    "body": [
      "فرض کنید در کادر وضعیت داریم `h : a = b` و هدف ما `⊢ a = b` است. اگر `rfl` بزنیم، خطا می‌گیریم!",
      "چرا؟ چون `rfl` اصلاً به فرض `h` نگاه نمی‌کند؛ فقط دو طرف هدف یعنی $a$ و $b$ را مقایسه می‌کند و می‌بیند دو متغیر متفاوت‌اند. در درس بعد یاد می‌گیریم چگونه از فرض `h` استفاده کنیم."
    ],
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
        "theorem needs_hyp (a b : Nat) (h : a = b) : a = b := by",
        "  sorry -- rfl اینجا کار نمی‌کند"
      ],
      "activeLine": 2
    },
    "takeaway": "`rfl` فقط خودِ هدف را بررسی می‌کند و به فرض‌های بالای خط کاری ندارد."
  },
  {
    "id": "u1-l2-s3-tactic-select-rfl",
    "type": "tactic-select",
    "title": "تشخیص تساوی تعریفی",
    "prompt": "برای هر عدد طبیعی $x$، هدف زیر `⊢ (x + 1) = (x + 1)` است. کدام دستور آن را می‌بندد؟",
    "proofTitle": "تمرین ۱: تساوی عبارت یکسان",
    "hint": "سمت چپ و راست تساوی دقیقاً یکی هستند و نیازی به هیچ فرضی نداریم.",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "x",
          "type": "Nat"
        }
      ],
      "goal": "x + 1 = x + 1",
      "codeLines": [
        "theorem same_expr (x : Nat) : x + 1 = x + 1 := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "x",
          "type": "Nat"
        }
      ],
      "goal": "x + 1 = x + 1",
      "codeLines": [
        "theorem same_expr (x : Nat) : x + 1 = x + 1 := by",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "opt-rfl",
        "label": "rfl",
        "feedbackFa": "درست است؛ دو طرف تساوی دقیقاً $x + 1$ هستند و `rfl` بلافاصله اثبات را می‌بندد."
      },
      {
        "id": "opt-exact-x",
        "label": "exact x",
        "feedbackFa": "نوع `x` برابر `Nat` است، در حالی که هدف یک تساوی (`x + 1 = x + 1`) است."
      },
      {
        "id": "opt-symm",
        "label": "symm",
        "feedbackFa": "`symm` فقط دو طرف تساوی را جابه‌جا می‌کند و هدف همچنان باز می‌ماند."
      }
    ],
    "correctOptionId": "opt-rfl"
  },
  {
    "id": "u1-l2-s4-fill-blank-calc",
    "type": "fill-blank",
    "title": "تکمیل اثبات جمع با صفر",
    "prompt": "می‌دانیم $a + 0$ طبق تعریف برابر $a$ است. جای خالی را کامل کنید.",
    "proofTitle": "تمرین ۲: تساوی تعریفی با صفر",
    "hint": "نیازی به فرض اضافه نداریم؛ از تاکتیک بازتاب استفاده کنید.",
    "templatePrefix": "  ",
    "templateSuffix": "",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a",
          "type": "Nat"
        }
      ],
      "goal": "a + 0 = a",
      "codeLines": [
        "theorem right_zero (a : Nat) : a + 0 = a := by",
        "  ___"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a",
          "type": "Nat"
        }
      ],
      "goal": "a + 0 = a",
      "codeLines": [
        "theorem right_zero (a : Nat) : a + 0 = a := by",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "tok-rfl",
        "label": "rfl",
        "feedbackFa": "آفرین؛ $a + 0$ طبق تعریف به $a$ ساده می‌شود و `rfl` آن را تأیید می‌کند."
      },
      {
        "id": "tok-assumption",
        "label": "assumption",
        "feedbackFa": "در فرض‌ها هیچ تساوی‌ای نداریم؛ فقط متغیر `a : Nat` تعریف شده است."
      },
      {
        "id": "tok-sorry",
        "label": "sorry",
        "feedbackFa": "`sorry` اثبات را ناتمام می‌گذارد و قابل قبول نیست."
      }
    ],
    "correctOptionId": "tok-rfl"
  },
  {
    "id": "u1-l2-s5-code-write-rfl",
    "type": "code-write",
    "title": "اولین کد اثبات شما",
    "prompt": "نوبت شماست! کلمهٔ `sorry` را پاک کنید و اثبات کامل تساوی $3 + 4 = 7$ را بنویسید، سپس «بررسی اثبات» را بزنید.",
    "hint": "به جای `sorry` تنها بنویسید `rfl`.",
    "starterCode": "theorem three_plus_four : 3 + 4 = 7 := by\n  sorry",
    "solutionCode": "theorem three_plus_four : 3 + 4 = 7 := by\n  rfl",
    "successMessage": "تبریک! اولین اثبات واقعی خود را با کد نوشتید؛ دو طرف پس از محاسبه برابر $7$ هستند و `rfl` آن را بست."
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'unit-1'),
  'hypotheses-exact',
  3,
  'کار با فرض‌ها و تاکتیک exact',
  'فرض‌ها و exact',
  'بستن مستقیم هدف با فرض‌های موجود از طریق exact و assumption.',
  25,
  $json$[
  {
    "id": "u1-l3-s1-concept-exact",
    "type": "concept",
    "title": "تحویل مستقیم فرض با exact",
    "prompt": "وقتی پاسخ هدف از قبل در فهرست فرض‌ها آماده است، با `exact` آن را ارائه می‌دهیم.",
    "proofTitle": "بستن هدف با فرض h",
    "body": [
      "در قضیهٔ زیر، فرض `h : a = b` دقیقاً همان حکمی است که در هدف (`⊢ a = b`) از ما خواسته شده است.",
      "با نوشتن `exact h` اعلام می‌کنیم که فرض `h` دقیقاً همان گواه مورد نیاز برای بستن هدف است."
    ],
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
        "theorem from_hyp (a b : Nat) (h : a = b) : a = b := by",
        "  exact h"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "هر زمان یک فرض دقیقاً هم‌نوع با هدف فعلی بود، با `exact <نام فرض>` کار تمام است."
  },
  {
    "id": "u1-l3-s2-concept-assumption",
    "type": "concept",
    "title": "تاکتیک assumption و مقایسه با rfl",
    "prompt": "دو ابزار مکمل در اختیار دارید: `exact` با نام دقیق، و `assumption` به‌صورت خودکار.",
    "proofTitle": "یافتن خودکار فرض با assumption",
    "body": [
      "اگر نام فرض را ننویسید و تنها بنویسید `assumption`، موتور اثبات خودش میان تمام فرض‌های موجود می‌گردد و اگر فرضی دقیقاً برابر هدف پیدا کرد، آن را می‌بندد.",
      "به یاد بسپارید: برای تساوی بدیهی دو عبارت یکسان مثل $a = a$ از `rfl` استفاده کنید، اما برای تکیه بر فرض `h : a = b` باید `exact h` یا `assumption` بنویسید."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h1",
          "type": "a = b"
        },
        {
          "name": "h2",
          "type": "b = c"
        }
      ],
      "goal": "b = c",
      "codeLines": [
        "theorem auto_hyp (a b c : Nat) (h1 : a = b) (h2 : b = c) : b = c := by",
        "  assumption"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "`exact h` خوانایی اثبات را بالا می‌برد چون دقیقاً نشان می‌دهد از کدام فرض استفاده کرده‌اید."
  },
  {
    "id": "u1-l3-s3-tactic-select-exact",
    "type": "tactic-select",
    "title": "انتخاب فرض منطبق با هدف",
    "prompt": "دو فرض `h1 : a = b` و `h2 : b = c` داریم و هدف `⊢ a = b` است. کدام دستور درست است؟",
    "proofTitle": "تمرین ۱: تشخیص فرض درست",
    "hint": "سمت راست هر فرض را با هدف `⊢ a = b` مقایسه کنید.",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h1",
          "type": "a = b"
        },
        {
          "name": "h2",
          "type": "b = c"
        }
      ],
      "goal": "a = b",
      "codeLines": [
        "theorem choose_h1 (a b c : Nat) (h1 : a = b) (h2 : b = c) : a = b := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h1",
          "type": "a = b"
        },
        {
          "name": "h2",
          "type": "b = c"
        }
      ],
      "goal": "a = b",
      "codeLines": [
        "theorem choose_h1 (a b c : Nat) (h1 : a = b) (h2 : b = c) : a = b := by",
        "  exact h1"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "opt-h1",
        "label": "exact h1",
        "feedbackFa": "درست است؛ فرض `h1` دقیقاً تساوی $a = b$ را بیان می‌کند."
      },
      {
        "id": "opt-h2",
        "label": "exact h2",
        "feedbackFa": "فرض `h2` تساوی $b = c$ است، در حالی که هدف ما $a = b$ است."
      },
      {
        "id": "opt-rfl",
        "label": "rfl",
        "feedbackFa": "`a` و `b` دو متغیر متفاوت‌اند و `rfl` از فرض `h1` استفاده نمی‌کند."
      }
    ],
    "correctOptionId": "opt-h1"
  },
  {
    "id": "u1-l3-s4-fill-blank-exact",
    "type": "fill-blank",
    "title": "تکمیل دستور exact",
    "prompt": "برای بستن هدف `⊢ x = y` نام فرض درست را در جای خالی قرار دهید.",
    "proofTitle": "تمرین ۲: انتخاب نام فرض",
    "hint": "به نوع دو فرض `h1` و `h2` در کادر وضعیت دقت کنید.",
    "templatePrefix": "exact ",
    "templateSuffix": "",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "x y z",
          "type": "Nat"
        },
        {
          "name": "h1",
          "type": "x = z"
        },
        {
          "name": "h2",
          "type": "x = y"
        }
      ],
      "goal": "x = y",
      "codeLines": [
        "theorem match_goal (x y z : Nat) (h1 : x = z) (h2 : x = y) : x = y := by",
        "  exact ___"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "x y z",
          "type": "Nat"
        },
        {
          "name": "h1",
          "type": "x = z"
        },
        {
          "name": "h2",
          "type": "x = y"
        }
      ],
      "goal": "x = y",
      "codeLines": [
        "theorem match_goal (x y z : Nat) (h1 : x = z) (h2 : x = y) : x = y := by",
        "  exact h2"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "tok-h2",
        "label": "h2",
        "feedbackFa": "عالی؛ نوع `h2` دقیقاً `x = y` و منطبق با هدف است."
      },
      {
        "id": "tok-h1",
        "label": "h1",
        "feedbackFa": "فرض `h1` بیانگر $x = z$ است و با هدف $x = y$ هم‌خوان نیست."
      },
      {
        "id": "tok-x",
        "label": "x",
        "feedbackFa": "`x` یک عدد طبیعی (`Nat`) است، نه گواهی برای تساوی."
      }
    ],
    "correctOptionId": "tok-h2"
  },
  {
    "id": "u1-l3-s5-code-write-1",
    "type": "code-write",
    "title": "اثبات کدی ۱: بستن هدف با فرض",
    "prompt": "با استفاده از فرض `h : a = b` هدف را ببندید. (هم `exact h` و هم `assumption` پذیرفته می‌شوند.)",
    "hint": "به جای `sorry` بنویسید `exact h`.",
    "starterCode": "theorem use_hyp (a b : Nat) (h : a = b) : a = b := by\n  sorry",
    "solutionCode": "theorem use_hyp (a b : Nat) (h : a = b) : a = b := by\n  exact h",
    "successMessage": "آفرین! هدف دقیقاً با فرض `h` مطابقت داشت و بدون هیچ مرحلهٔ اضافه بسته شد."
  },
  {
    "id": "u1-l3-s6-code-write-2",
    "type": "code-write",
    "title": "اثبات کدی ۲: گزینش از میان دو فرض",
    "prompt": "در میان دو فرض موجود، فرضی را که دقیقاً هدف $b = c$ را ثابت می‌کند تحویل دهید.",
    "hint": "کدام فرض از نوع `b = c` است؟ آن را پس از `exact` بنویسید.",
    "starterCode": "theorem pick_second (a b c : Nat) (h1 : a = b) (h2 : b = c) : b = c := by\n  sorry",
    "solutionCode": "theorem pick_second (a b c : Nat) (h1 : a = b) (h2 : b = c) : b = c := by\n  exact h2",
    "successMessage": "درست است؛ تشخیص دقیق فرض منطبق با هدف، پایهٔ اثبات‌های بزرگ‌تر است."
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'unit-1'),
  'rewriting-rw',
  4,
  'جایگذاری و بازنویسی با rw',
  'بازنویسی با rw',
  'جایگذاری تساوی‌ها در هدف با تاکتیک rw و دنبال‌کردن تغییر وضعیت اثبات.',
  30,
  $json$[
  {
    "id": "u1-l4-s1-concept-rw",
    "type": "concept",
    "title": "جایگذاری هدف با تاکتیک rw [h]",
    "prompt": "بیشتر وقت‌ها فرض ما تنها بخشی از هدف است، نه کل آن. اینجاست که `rw` وارد میدان می‌شود.",
    "proofTitle": "جایگذاری a با b در هدف",
    "body": [
      "فرض کنید `h : a = b` داریم و هدف ما `⊢ a + 1 = b + 1` است. نه `rfl` جواب می‌دهد و نه `exact h`.",
      "تاکتیک `rw [h]` (کوتاه‌شدهٔ Rewrite) سمت چپ تساوی `h` یعنی $a$ را در هدف پیدا می‌کند و آن را با سمت راست یعنی $b$ جایگزین می‌نماید."
    ],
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
      "goal": "b + 1 = b + 1",
      "codeLines": [
        "theorem add_one_rw (a b : Nat) (h : a = b) : a + 1 = b + 1 := by",
        "  rw [h]"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "دستور `rw [h]` همیشه سمت چپ تساوی `h` را در هدف با سمت راست آن جایگزین می‌کند."
  },
  {
    "id": "u1-l4-s2-concept-autoclose",
    "type": "concept",
    "title": "بستن خودکار تساوی پس از بازنویسی",
    "prompt": "بیایید ببینیم پس از `rw [h]` چه اتفاقی در کادر وضعیت می‌افتد.",
    "proofTitle": "گام‌به‌گام اثر rw",
    "body": [
      "وقتی `rw [h]` هدف `a + 1 = b + 1` را به `b + 1 = b + 1` تبدیل کرد، دو طرف تساوی یکسان شدند.",
      "تاکتیک `rw` پس از جایگذاری به‌طور خودکار `rfl` را هم بررسی می‌کند؛ پس اگر دو طرف یکسان شده باشند، هدف بی‌درنگ بسته می‌شود و نیازی به خط اضافی نیست."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a = b"
        }
      ],
      "goal": "b + c = d",
      "codeLines": [
        "theorem partial_rw (a b c d : Nat) (h : a = b) (h2 : b + c = d) : a + c = d := by",
        "  rw [h]",
        "  exact h2"
      ],
      "activeLine": 2
    },
    "takeaway": "اگر پس از `rw [h]` دو طرف هدف یکسان نشدند، هدف جدید را با گام بعدی (مثلاً `exact` یا یک `rw` دیگر) ادامه می‌دهیم."
  },
  {
    "id": "u1-l4-s3-goal-predict-rw",
    "type": "goal-predict",
    "title": "پیش‌بینی هدف پس از rw [h]",
    "prompt": "با فرض `h : a = b` و هدف `⊢ a + c = d`، پس از اجرای `rw [h]` هدف جدید چه خواهد بود؟",
    "proofTitle": "تمرین ۱: ردگیری تغییر هدف",
    "hint": "`rw [h]` هر جا $a$ ببیند آن را به $b$ تبدیل می‌کند و بقیهٔ عبارت را دست‌نخورده می‌گذارد.",
    "appliedTactic": "rw [h]",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a b c d",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a = b"
        }
      ],
      "goal": "a + c = d",
      "codeLines": [
        "theorem track_rw (a b c d : Nat) (h : a = b) (h2 : b + c = d) : a + c = d := by",
        "  rw [h]"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a b c d",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "a = b"
        }
      ],
      "goal": "b + c = d",
      "codeLines": [
        "theorem track_rw (a b c d : Nat) (h : a = b) (h2 : b + c = d) : a + c = d := by",
        "  rw [h]"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "opt-bc-d",
        "label": "⊢ b + c = d",
        "feedbackFa": "دقیقاً! مقدار $a$ در هدف با $b$ جایگزین شد و عبارت $+ c = d$ ثابت ماند."
      },
      {
        "id": "opt-ac-b",
        "label": "⊢ a + c = b",
        "feedbackFa": "فرض `h` تساوی $a = b$ است و رابطه‌ای با $d$ ندارد."
      },
      {
        "id": "opt-b-d",
        "label": "⊢ b = d",
        "feedbackFa": "`rw [h]` فقط خودِ $a$ را عوض می‌کند و $+ c$ را حذف نمی‌کند."
      }
    ],
    "correctOptionId": "opt-bc-d"
  },
  {
    "id": "u1-l4-s4-fill-blank-rw",
    "type": "fill-blank",
    "title": "تکمیل دستور بازنویسی",
    "prompt": "برای اثبات $a \\cdot 2 = b \\cdot 2$ با فرض `h : a = b`، جای خالی را کامل کنید.",
    "proofTitle": "تمرین ۲: بازنویسی در ضرب",
    "hint": "داخل کروشهٔ `rw [...]` باید نام فرض تساوی قرار بگیرد.",
    "templatePrefix": "rw [",
    "templateSuffix": "]",
    "initialProofState": {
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
      "goal": "a * 2 = b * 2",
      "codeLines": [
        "theorem mul_two_eq (a b : Nat) (h : a = b) : a * 2 = b * 2 := by",
        "  rw [___]"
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
      "goal": "b * 2 = b * 2",
      "codeLines": [
        "theorem mul_two_eq (a b : Nat) (h : a = b) : a * 2 = b * 2 := by",
        "  rw [h]"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "tok-h",
        "label": "h",
        "feedbackFa": "عالی؛ `rw [h]` مقدار $a$ را به $b$ تبدیل می‌کند و تساوی $b \\cdot 2 = b \\cdot 2$ بسته می‌شود."
      },
      {
        "id": "tok-a",
        "label": "a",
        "feedbackFa": "`a` یک عدد است نه تساوی؛ `rw` به یک فرض تساوی مانند `h` نیاز دارد."
      },
      {
        "id": "tok-rfl",
        "label": "rfl",
        "feedbackFa": "`rfl` یک تاکتیک است و داخل `rw [...]` قرار نمی‌گیرد."
      }
    ],
    "correctOptionId": "tok-h"
  },
  {
    "id": "u1-l4-s5-tactic-select-which-hyp",
    "type": "tactic-select",
    "title": "انتخاب فرض درست برای بازنویسی",
    "prompt": "دو فرض `h1 : a = b` و `h2 : c = d` داریم. کدام دستور هدف `⊢ a + c = b + c` را در یک گام می‌بندد؟",
    "proofTitle": "تمرین ۳: تشخیص متغیر کلیدی",
    "hint": "به تفاوت دو طرف هدف نگاه کنید: $c$ در هر دو طرف یکسان است؛ چه چیزی متفاوت است؟",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a b c d",
          "type": "Nat"
        },
        {
          "name": "h1",
          "type": "a = b"
        },
        {
          "name": "h2",
          "type": "c = d"
        }
      ],
      "goal": "a + c = b + c",
      "codeLines": [
        "theorem only_h1 (a b c d : Nat) (h1 : a = b) (h2 : c = d) : a + c = b + c := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a b c d",
          "type": "Nat"
        },
        {
          "name": "h1",
          "type": "a = b"
        },
        {
          "name": "h2",
          "type": "c = d"
        }
      ],
      "goal": "b + c = b + c",
      "codeLines": [
        "theorem only_h1 (a b c d : Nat) (h1 : a = b) (h2 : c = d) : a + c = b + c := by",
        "  rw [h1]"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "opt-rwh1",
        "label": "rw [h1]",
        "feedbackFa": "درست است؛ با جایگزینی $a$ با $b$، دو طرف برابر $b + c$ می‌شوند و هدف بسته می‌شود."
      },
      {
        "id": "opt-rwh2",
        "label": "rw [h2]",
        "feedbackFa": "`rw [h2]` مقدار $c$ را به $d$ تبدیل می‌کند و هنوز $a + d = b + d$ باقی می‌ماند."
      },
      {
        "id": "opt-exacth1",
        "label": "exact h1",
        "feedbackFa": "فرض `h1` فقط $a = b$ است و کل هدف `a + c = b + c` نیست."
      }
    ],
    "correctOptionId": "opt-rwh1"
  },
  {
    "id": "u1-l4-s6-code-write-rw",
    "type": "code-write",
    "title": "اثبات کدی: بازنویسی با rw",
    "prompt": "با فرض $a = b$ ثابت کنید $a + c = b + c$ برقرار است.",
    "hint": "از تاکتیک `rw [h]` به جای `sorry` استفاده کنید.",
    "starterCode": "theorem add_right_rw (a b c : Nat) (h : a = b) : a + c = b + c := by\n  sorry",
    "solutionCode": "theorem add_right_rw (a b c : Nat) (h : a = b) : a + c = b + c := by\n  rw [h]",
    "successMessage": "عالی! با یک خط `rw [h]` متغیر $a$ به $b$ تبدیل شد و تساوی $b + c = b + c$ خودکار بسته شد."
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'unit-1'),
  'reverse-chain-rw',
  5,
  'بازنویسی معکوس و زنجیره‌ای',
  'بازنویسی معکوس',
  'بازنویسی راست‌به‌چپ با ←، زنجیره‌سازی چند بازنویسی و قرینگی با symm.',
  30,
  $json$[
  {
    "id": "u1-l5-s1-concept-reverse",
    "type": "concept",
    "title": "بازنویسی در جهت برعکس: rw [← h]",
    "prompt": "گاهی فرض تساوی ما برعکسِ جهتی است که می‌خواهیم در هدف جایگذاری کنیم.",
    "proofTitle": "استفاده از فلش ← برای جهت معکوس",
    "body": [
      "فرض کنید `h : b = a` داریم و هدف ما `⊢ a + 1 = c` است. اگر `rw [h]` بنویسیم خطا می‌گیریم چون $b$ اصلاً در هدف وجود ندارد!",
      "با افزودن فلش چپ `←` پیش از نام فرض (`rw [← h]`)، بازنویسی از راست به چپ انجام می‌شود؛ یعنی $a$ در هدف با $b$ جایگزین می‌گردد."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "b = a"
        }
      ],
      "goal": "b + 1 = c",
      "codeLines": [
        "theorem rev_demo (a b c : Nat) (h : b = a) (h2 : b + 1 = c) : a + 1 = c := by",
        "  rw [← h]",
        "  exact h2"
      ],
      "activeLine": 2
    },
    "takeaway": "برای تایپ سریع `←` در ویرایشگر، می‌توانید روی دکمهٔ `←` در نوار بالا بزنید یا `<-` بنویسید."
  },
  {
    "id": "u1-l5-s2-concept-chain-symm",
    "type": "concept",
    "title": "زنجیرهٔ بازنویسی و قرینگی با symm",
    "prompt": "می‌توان چند بازنویسی را پشت‌سرهم ترکیب کرد یا دو طرف تساوی هدف را قرینه نمود.",
    "proofTitle": "ترکیب rw [h1, h2] و تاکتیک symm",
    "body": [
      "به‌جای نوشتن دو خط جداگانهٔ `rw [h1]` و `rw [h2]`، می‌توانید آن‌ها را با کاما در یک خط بنویسید: `rw [h1, h2]`.",
      "همچنین اگر هدف شما `⊢ b = a` و فرض شما `h : a = b` باشد، تاکتیک `symm` (مخفف Symmetry / قرینگی) دو طرف هدف را جابه‌جا می‌کند تا به `⊢ a = b` برسید."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h1",
          "type": "a = b"
        },
        {
          "name": "h2",
          "type": "b = c"
        }
      ],
      "goal": "c = c",
      "codeLines": [
        "theorem chain_demo (a b c : Nat) (h1 : a = b) (h2 : b = c) : a = c := by",
        "  rw [h1, h2]"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "دستور `rw [h1, h2]` قوانین را به ترتیب از چپ به راست اعمال می‌کند، و `symm` دو طرف تساوی هدف را عوض می‌کند."
  },
  {
    "id": "u1-l5-s3-goal-predict-rev",
    "type": "goal-predict",
    "title": "پیش‌بینی اثر rw [← h]",
    "prompt": "با فرض `h : b = a` و هدف `⊢ a + 3 = c`، پس از اجرای `rw [← h]` هدف جدید کدام است؟",
    "proofTitle": "تمرین ۱: جهت راست‌به‌چپ",
    "hint": "فلش `←` یعنی سمت راست `h` (یعنی $a$) را با سمت چپ آن (یعنی $b$) جایگزین کن.",
    "appliedTactic": "rw [← h]",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "b = a"
        }
      ],
      "goal": "a + 3 = c",
      "codeLines": [
        "theorem rev_predict (a b c : Nat) (h : b = a) (h2 : b + 3 = c) : a + 3 = c := by",
        "  rw [← h]"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "b = a"
        }
      ],
      "goal": "b + 3 = c",
      "codeLines": [
        "theorem rev_predict (a b c : Nat) (h : b = a) (h2 : b + 3 = c) : a + 3 = c := by",
        "  rw [← h]"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "opt-b3-c",
        "label": "⊢ b + 3 = c",
        "feedbackFa": "درست است؛ `rw [← h]` مقدار $a$ را با $b$ جایگزین کرد."
      },
      {
        "id": "opt-c-a3",
        "label": "⊢ c = a + 3",
        "feedbackFa": "جابه‌جایی دو طرف هدف کار `symm` است، نه `rw [← h]`."
      },
      {
        "id": "opt-a3-b",
        "label": "⊢ a + 3 = b",
        "feedbackFa": "فرض `h` بین $b$ و $a$ است و متغیر $c$ را تغییر نمی‌دهد."
      }
    ],
    "correctOptionId": "opt-b3-c"
  },
  {
    "id": "u1-l5-s4-fill-blank-chain",
    "type": "fill-blank",
    "title": "بستن زنجیرهٔ تساوی",
    "prompt": "پس از `rw [h1]` هدف اکنون `⊢ b = c` است. نام فرض دوم را برای کامل کردن زنجیره انتخاب کنید.",
    "proofTitle": "تمرین ۲: ادامهٔ زنجیرهٔ بازنویسی",
    "hint": "کدام فرض تساوی بین $b$ و $c$ را بیان می‌کند؟",
    "templatePrefix": "rw [",
    "templateSuffix": "]",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h1",
          "type": "a = b"
        },
        {
          "name": "h2",
          "type": "b = c"
        }
      ],
      "goal": "b = c",
      "codeLines": [
        "theorem eq_chain_step (a b c : Nat) (h1 : a = b) (h2 : b = c) : a = c := by",
        "  rw [h1]",
        "  rw [___]"
      ],
      "activeLine": 3
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "a b c",
          "type": "Nat"
        },
        {
          "name": "h1",
          "type": "a = b"
        },
        {
          "name": "h2",
          "type": "b = c"
        }
      ],
      "goal": "c = c",
      "codeLines": [
        "theorem eq_chain_step (a b c : Nat) (h1 : a = b) (h2 : b = c) : a = c := by",
        "  rw [h1]",
        "  rw [h2]"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "options": [
      {
        "id": "tok-h2",
        "label": "h2",
        "feedbackFa": "عالی؛ `rw [h2]` مقدار $b$ را به $c$ تبدیل کرده و $c = c$ را می‌بندد."
      },
      {
        "id": "tok-h1",
        "label": "h1",
        "feedbackFa": "$a$ دیگر در هدف `b = c` وجود ندارد، پس `rw [h1]` الگویی پیدا نمی‌کند."
      },
      {
        "id": "tok-revh2",
        "label": "← h2",
        "feedbackFa": "در این حالت `rw [← h2]` هم کار می‌کند چون $c$ را به $b$ می‌برد، اما انتخاب ساده‌تر و مستقیم‌تر `h2` است."
      }
    ],
    "correctOptionId": "tok-h2"
  },
  {
    "id": "u1-l5-s5-code-write-rev",
    "type": "code-write",
    "title": "اثبات کدی ۱: بازنویسی معکوس",
    "prompt": "فرض ما $b = a$ است (برعکس ترتیب هدف). ثابت کنید $a + 2 = b + 2$.",
    "hint": "می‌توانید بنویسید `rw [← h]` یا حتی `rw [h]` (چون $b$ در سمت راست هدف وجود دارد!). از نوار نمادها برای `←` کمک بگیرید.",
    "starterCode": "theorem rev_add_two (a b : Nat) (h : b = a) : a + 2 = b + 2 := by\n  sorry",
    "solutionCode": "theorem rev_add_two (a b : Nat) (h : b = a) : a + 2 = b + 2 := by\n  rw [← h]",
    "successMessage": "آفرین! با بازنویسی معکوس، هر دو طرف تساوی یکسان شدند و اثبات تأیید شد."
  },
  {
    "id": "u1-l5-s6-code-write-chain",
    "type": "code-write",
    "title": "اثبات کدی ۲: خاصیت تعدی تساوی",
    "prompt": "با فرض‌های $a = b$ و $b = c$، ثابت کنید $a = c$.",
    "hint": "از `rw [h1, h2]` یا دو خط جداگانهٔ `rw [h1]` و `rw [h2]` استفاده کنید.",
    "starterCode": "theorem eq_trans_nat (a b c : Nat) (h1 : a = b) (h2 : b = c) : a = c := by\n  sorry",
    "solutionCode": "theorem eq_trans_nat (a b c : Nat) (h1 : a = b) (h2 : b = c) : a = c := by\n  rw [h1, h2]",
    "successMessage": "درست است! زنجیره‌کردن بازنویسی‌ها یکی از پرکاربردترین مهارت‌ها در اثبات‌های جبری است."
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'unit-1'),
  'nat-lemmas',
  6,
  'استفاده از لم‌های آمادهٔ اعداد طبیعی',
  'لم‌های Nat',
  'بهره‌گیری از لم‌های استاندارد جمع و ضرب در rw و چالش پایانی فصل اول.',
  35,
  $json$[
  {
    "id": "u1-l6-s1-concept-why-lemmas",
    "type": "concept",
    "title": "چرا از لم‌های کتابخانهٔ استاندارد استفاده می‌کنیم؟",
    "prompt": "برای هر تساوی پایه، قرار نیست همه‌چیز را دوباره از صفر ثابت کنیم.",
    "proofTitle": "حذف صفر از سمت چپ با Nat.zero_add",
    "body": [
      "دیدیم که $n + 0 = n$ تعریفی است و با `rfl` بسته می‌شود؛ اما $0 + n = n$ با `rfl` بسته نمی‌شود!",
      "خوشبختانه این قضیه از پیش با نام `Nat.zero_add` ثابت شده است. درست مانند فرض‌های محلی، می‌توانیم نام لم‌های آماده را داخل `rw [...]` قرار دهیم."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "0 + n = n",
      "codeLines": [
        "theorem zero_left (n : Nat) : 0 + n = n := by",
        "  rw [Nat.zero_add]"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "تاکتیک `rw` علاوه بر فرض‌های خودتان، می‌تواند از هر لم آمادهٔ کتابخانه نیز استفاده کند."
  },
  {
    "id": "u1-l6-s2-concept-four-lemmas",
    "type": "concept",
    "title": "چهار لم کلیدی اعداد طبیعی",
    "prompt": "این چهار لم را بشناسید؛ در تمرین‌ها و چالش‌های روزانه بارها به کارتان می‌آیند.",
    "proofTitle": "مرجع سریع لم‌های پایهٔ Nat",
    "body": [
      "`Nat.add_zero` عبارت $a + 0$ را به $a$ و `Nat.zero_add` عبارت $0 + a$ را به $a$ ساده می‌کند.",
      "`Nat.add_comm` جای دو جملهٔ جمع را عوض می‌کند ($a + b = b + a$) و `Nat.mul_one` ضرب در یک ($a \\cdot 1 = a$) را حذف می‌کند."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "a b",
          "type": "Nat"
        }
      ],
      "goal": "b + a = b + a",
      "codeLines": [
        "theorem swap_sum (a b : Nat) : a + b = b + a := by",
        "  rw [Nat.add_comm]"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "می‌توانید لم‌های آماده و فرض‌های محلی را در یک دستور ترکیب کنید؛ مثل `rw [Nat.zero_add, h]`."
  },
  {
    "id": "u1-l6-s3-tactic-select-zero-add",
    "type": "tactic-select",
    "title": "انتخاب لم درست برای ساده‌سازی هدف",
    "prompt": "هدف `⊢ 0 + a = b` است و فرض `h : a = b` را داریم. کدام دستور صفر سمت چپ را حذف می‌کند؟",
    "proofTitle": "تمرین ۱: حذف صفر پیش از exact",
    "hint": "به ترتیب قرارگیری صفر در $0 + a$ دقت کنید: اول `zero` و بعد `add`.",
    "initialProofState": {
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
      "goal": "0 + a = b",
      "codeLines": [
        "theorem zero_add_hyp (a b : Nat) (h : a = b) : 0 + a = b := by",
        "  sorry",
        "  exact h"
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
        "theorem zero_add_hyp (a b : Nat) (h : a = b) : 0 + a = b := by",
        "  rw [Nat.zero_add]",
        "  exact h"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "opt-zero-add",
        "label": "rw [Nat.zero_add]",
        "feedbackFa": "درست است؛ `Nat.zero_add` عبارت $0 + a$ را به $a$ تبدیل می‌کند تا هدف `a = b` شود."
      },
      {
        "id": "opt-add-zero",
        "label": "rw [Nat.add_zero]",
        "feedbackFa": "`Nat.add_zero` برای شکل $a + 0$ است، در حالی که اینجا صفر در سمت چپ ($0 + a$) قرار دارد."
      },
      {
        "id": "opt-mul-one",
        "label": "rw [Nat.mul_one]",
        "feedbackFa": "در هدف هیچ عمل ضربی نداریم؛ باید از لم جمع با صفر استفاده کنیم."
      }
    ],
    "correctOptionId": "opt-zero-add"
  },
  {
    "id": "u1-l6-s4-fill-blank-mul-one",
    "type": "fill-blank",
    "title": "ترکیب لم ضرب در یک با فرض محلی",
    "prompt": "برای اثبات $a \\cdot 1 = b$ با فرض `h : a = b`، نام لم مناسب را در جای خالی بگذارید.",
    "proofTitle": "تمرین ۲: حذف ضرب در یک",
    "hint": "کدام لم عبارت $a \\cdot 1$ را به $a$ ساده می‌کند؟",
    "templatePrefix": "rw [",
    "templateSuffix": ", h]",
    "initialProofState": {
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
      "goal": "a * 1 = b",
      "codeLines": [
        "theorem mul_one_hyp (a b : Nat) (h : a = b) : a * 1 = b := by",
        "  rw [___, h]"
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
      "goal": "b = b",
      "codeLines": [
        "theorem mul_one_hyp (a b : Nat) (h : a = b) : a * 1 = b := by",
        "  rw [Nat.mul_one, h]"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "tok-mul-one",
        "label": "Nat.mul_one",
        "feedbackFa": "عالی؛ ابتدا $a \\cdot 1$ به $a$ ساده می‌شود و سپس `h` آن را به $b$ تبدیل و هدف را می‌بندد."
      },
      {
        "id": "tok-one-mul",
        "label": "Nat.one_mul",
        "feedbackFa": "`Nat.one_mul` برای $1 \\cdot a$ است، نه $a \\cdot 1$."
      },
      {
        "id": "tok-add-zero",
        "label": "Nat.add_zero",
        "feedbackFa": "در هدف عمل ضرب داریم نه جمع با صفر."
      }
    ],
    "correctOptionId": "tok-mul-one"
  },
  {
    "id": "u1-l6-s5-code-write-zeros",
    "type": "code-write",
    "title": "اثبات کدی ۱: ساده‌سازی دو سوی جمع",
    "prompt": "برای هر دو عدد طبیعی $a$ و $b$ ثابت کنید $(0 + a) + (b + 0) = a + b$.",
    "hint": "دو لم `Nat.zero_add` و `Nat.add_zero` را داخل `rw [...]` به کار ببرید.",
    "starterCode": "theorem clean_zeros (a b : Nat) : (0 + a) + (b + 0) = a + b := by\n  sorry",
    "solutionCode": "theorem clean_zeros (a b : Nat) : (0 + a) + (b + 0) = a + b := by\n  rw [Nat.zero_add, Nat.add_zero]",
    "successMessage": "فوق‌العاده! هر دو صفرِ اضافه از دو سمت عبارت حذف شدند و تساوی بسته شد."
  },
  {
    "id": "u1-l6-s6-code-write-capstone",
    "type": "code-write",
    "title": "چالش پایانی فصل اول",
    "prompt": "همهٔ مهارت‌های فصل اول را کنار هم بگذارید: با فرض $a = b$ ثابت کنید $0 + (a \\cdot 1) = b$.",
    "hint": "ابتدا صفر چپ را با `Nat.zero_add`، سپس ضرب در یک را با `Nat.mul_one` حذف کنید و در آخر از فرض `h` استفاده نمایید.",
    "starterCode": "theorem unit1_capstone (a b : Nat) (h : a = b) : 0 + (a * 1) = b := by\n  sorry",
    "solutionCode": "theorem unit1_capstone (a b : Nat) (h : a = b) : 0 + (a * 1) = b := by\n  rw [Nat.zero_add, Nat.mul_one, h]",
    "successMessage": "تبریک! فصل اول را با موفقیت کامل کردید و اکنون به زبان پایهٔ اثبات و بازنویسی مسلط هستید."
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'unit-2'),
  'implication-intro',
  1,
  'استلزام (→) و ورود فرض با intro',
  'استلزام و intro',
  'آشنایی با گزاره‌های منطقی، استلزام و وارد کردن فرض به محیط اثبات.',
  30,
  $json$[
  {
    "id": "u2-l1-s1-concept-prop",
    "type": "concept",
    "title": "گزارهٔ منطقی (Prop) و استلزام (→)",
    "prompt": "تا اینجا با اعداد طبیعی (`Nat`) کار کردیم؛ اکنون وارد دنیای گزاره‌های منطقی می‌شویم.",
    "proofTitle": "ساختار یک استلزام ساده",
    "body": [
      "وقتی می‌نویسیم `(P Q : Prop)`، یعنی $P$ و $Q$ دو گزارهٔ منطقی هستند (جمله‌های ریاضی که می‌توانند برقرار باشند).",
      "نماد `P → Q` به معنای استلزام منطقی است: «اگر $P$ برقرار باشد، آنگاه $Q$ نیز برقرار است» ($P \\to Q$)."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "P",
          "type": "Prop"
        }
      ],
      "goal": "P → P",
      "codeLines": [
        "theorem imp_self (P : Prop) : P → P := by",
        "  intro h",
        "  exact h"
      ],
      "activeLine": 1
    },
    "takeaway": "گزارهٔ `P → Q` را همیشه این‌گونه بخوانید: «با فرض اینکه $P$ را داریم، باید $Q$ را ثابت کنیم.»"
  },
  {
    "id": "u2-l1-s2-concept-intro",
    "type": "concept",
    "title": "وارد کردن فرض با تاکتیک intro",
    "prompt": "برای اثبات `⊢ P → Q`، ابتدا گزارهٔ سمت چپ فلش را به‌عنوان فرض وارد می‌کنیم.",
    "proofTitle": "اثر اجرای intro h روی هدف",
    "body": [
      "دستور `intro h` گزارهٔ $P$ را از جلوی هدف برمی‌دارد و با نام دلخواه `h` (می‌توانید هر نام دیگری مثل `hp` بگذارید) به فهرست فرض‌ها اضافه می‌کند.",
      "پس از `intro h`، هدف ساده شده و تنها به بخش دوم یعنی `⊢ Q` تبدیل می‌شود. همچنین می‌توانید چند فرض را یکجا بیاورید: `intro hp hq`."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "P",
          "type": "Prop"
        },
        {
          "name": "h",
          "type": "P"
        }
      ],
      "goal": "P",
      "codeLines": [
        "theorem imp_self (P : Prop) : P → P := by",
        "  intro h",
        "  exact h"
      ],
      "activeLine": 2
    },
    "takeaway": "هرگاه هدف با استلزام (`→`) شروع شد، نخستین گام طبیعی شما اجرای `intro` است."
  },
  {
    "id": "u2-l1-s3-goal-predict-intro",
    "type": "goal-predict",
    "title": "استلزام تودرتو پس از یک بار intro",
    "prompt": "هدف فعلی `⊢ P → Q → P` است. پس از اجرای یک بار `intro hp`، هدف جدید کدام خواهد بود؟",
    "proofTitle": "تمرین ۱: پرانتزگذاری استلزام از راست",
    "hint": "عبارت $P \\to Q \\to P$ در منطق به‌صورت $P \\to (Q \\to P)$ خوانده می‌شود.",
    "appliedTactic": "intro hp",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        }
      ],
      "goal": "P → Q → P",
      "codeLines": [
        "theorem const_prop (P Q : Prop) : P → Q → P := by",
        "  intro hp"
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
      "goal": "Q → P",
      "codeLines": [
        "theorem const_prop (P Q : Prop) : P → Q → P := by",
        "  intro hp"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "opt-q-imp-p",
        "label": "⊢ Q → P",
        "feedbackFa": "درست است؛ فقط نخستین فرض ($P$) وارد شد و باقی استلزام یعنی $Q \\to P$ هدف جدید است."
      },
      {
        "id": "opt-p-only",
        "label": "⊢ P",
        "feedbackFa": "یک بار `intro hp` تنها یک فرض را وارد می‌کند و هنوز $Q$ باقی مانده است."
      },
      {
        "id": "opt-p-imp-q",
        "label": "⊢ P → Q",
        "feedbackFa": "ترتیب گزاره‌ها تغییر نمی‌کند؛ پس از برداشتن $P$ از آغاز، عبارت `Q → P` می‌ماند."
      }
    ],
    "correctOptionId": "opt-q-imp-p"
  },
  {
    "id": "u2-l1-s4-tactic-select-close",
    "type": "tactic-select",
    "title": "بستن هدف پس از ورود دو فرض",
    "prompt": "با دستور `intro hp hq` هر دو فرض وارد شده‌اند و هدف `⊢ Q` است. کدام تاکتیک اثبات را کامل می‌کند؟",
    "proofTitle": "تمرین ۲: انتخاب گواه درست",
    "hint": "به نوع فرض‌های `hp` و `hq` در کادر وضعیت نگاه کنید.",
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
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "Q",
      "codeLines": [
        "theorem second_prop (P Q : Prop) : P → Q → Q := by",
        "  intro hp hq",
        "  sorry"
      ],
      "activeLine": 3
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
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "Q",
      "codeLines": [
        "theorem second_prop (P Q : Prop) : P → Q → Q := by",
        "  intro hp hq",
        "  exact hq"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "options": [
      {
        "id": "opt-hq",
        "label": "exact hq",
        "feedbackFa": "عالی؛ فرض `hq` گواه دقیق گزارهٔ $Q$ است و هدف را می‌بندد."
      },
      {
        "id": "opt-hp",
        "label": "exact hp",
        "feedbackFa": "نوع `hp` برابر $P$ است، در حالی که هدف فعلی $Q$ است."
      },
      {
        "id": "opt-rfl",
        "label": "rfl",
        "feedbackFa": "`rfl` تنها برای تساوی (`=`) است و گزارهٔ کلی $Q$ را ثابت نمی‌کند."
      }
    ],
    "correctOptionId": "opt-hq"
  },
  {
    "id": "u2-l1-s5-code-write-const",
    "type": "code-write",
    "title": "اثبات کدی: ورود دو فرض با intro",
    "prompt": "ثابت کنید برای هر دو گزارهٔ $P$ و $Q$، استلزام $P \\to Q \\to P$ برقرار است.",
    "hint": "ابتدا دو فرض را با `intro hp hq` وارد کنید و سپس در خط بعد `exact hp` بنویسید.",
    "starterCode": "theorem imp_const (P Q : Prop) : P → Q → P := by\n  sorry",
    "solutionCode": "theorem imp_const (P Q : Prop) : P → Q → P := by\n  intro hp hq\n  exact hp",
    "successMessage": "درست است! با `intro` فرض‌ها را وارد کردید و با گواه منطبق هدف را بستید."
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'unit-2'),
  'chaining-apply',
  2,
  'زنجیرهٔ استنتاج با apply',
  'استنتاج با apply',
  'حرکت روبه‌عقب از هدف با apply و اعمال مستقیم استلزام در اثبات‌های زنجیره‌ای.',
  30,
  $json$[
  {
    "id": "u2-l2-s1-concept-apply",
    "type": "concept",
    "title": "حرکت روبه‌عقب از هدف با apply",
    "prompt": "وقتی فرضی از نوع `hpq : P → Q` داریم و هدف ما `⊢ Q` است، چگونه از آن استفاده کنیم؟",
    "proofTitle": "کارکرد تاکتیک apply",
    "body": [
      "فرض `hpq : P → Q` می‌گوید اگر $P$ ثابت شود، $Q$ به دست می‌آید. با اجرای `apply hpq`، به هدف می‌گوییم: «برای رسیدن به $Q$ کافی است $P$ را ثابت کنیم.»",
      "در نتیجه، هدف فعلی از `⊢ Q` به زیرهدف جدید `⊢ P` تبدیل می‌شود که حالا می‌توانیم آن را مستقیماً ببندیم."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "hpq",
          "type": "P → Q"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "P",
      "codeLines": [
        "theorem modus_ponens (P Q : Prop) (hpq : P → Q) (hp : P) : Q := by",
        "  apply hpq",
        "  exact hp"
      ],
      "activeLine": 2
    },
    "takeaway": "تاکتیک `apply` از انتها به ابتدا فکر می‌کند: نتیجهٔ فرض را با هدف تطبیق می‌دهد و مقدمهٔ آن را هدف جدید می‌گذارد."
  },
  {
    "id": "u2-l2-s2-concept-direct-app",
    "type": "concept",
    "title": "روش دوم: اعمال مستقیم استلزام با exact",
    "prompt": "هر استلزام `hpq : P → Q` دقیقاً مانند یک تابع است که ورودی از نوع $P$ می‌گیرد و خروجی از نوع $Q$ می‌دهد.",
    "proofTitle": "اعمال تابع در یک خط",
    "body": [
      "به همین دلیل به‌جای دو خط `apply hpq` و `exact hp`، می‌توان در یک خط نوشت `exact hpq hp`.",
      "در اثبات‌های چندمرحله‌ای، `apply` ذهن شما را منظم نگه می‌دارد چون در هر گام زیرهدف باقی‌مانده را در کادر وضعیت نشان می‌دهد."
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "hpq",
          "type": "P → Q"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "Q",
      "codeLines": [
        "theorem direct_apply (P Q : Prop) (hpq : P → Q) (hp : P) : Q := by",
        "  exact hpq hp"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "عبارت `f x` یعنی اعمال استلزام (تابع) `f` روی فرض `x`."
  },
  {
    "id": "u2-l2-s3-goal-predict-apply",
    "type": "goal-predict",
    "title": "پیش‌بینی هدف پس از apply h2",
    "prompt": "با فرض‌های `h1 : P → Q` و `h2 : Q → R` و هدف `⊢ R`، پس از اجرای `apply h2` هدف جدید چیست؟",
    "proofTitle": "تمرین ۱: یک گام روبه‌عقب",
    "hint": "`h2` می‌گوید از $Q$ به $R$ می‌رسیم؛ پس برای اثبات $R$ اکنون باید چه چیزی را ثابت کنیم؟",
    "appliedTactic": "apply h2",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q R",
          "type": "Prop"
        },
        {
          "name": "h1",
          "type": "P → Q"
        },
        {
          "name": "h2",
          "type": "Q → R"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "R",
      "codeLines": [
        "theorem chain_step (P Q R : Prop) (h1 : P → Q) (h2 : Q → R) (hp : P) : R := by",
        "  apply h2"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "P Q R",
          "type": "Prop"
        },
        {
          "name": "h1",
          "type": "P → Q"
        },
        {
          "name": "h2",
          "type": "Q → R"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "Q",
      "codeLines": [
        "theorem chain_step (P Q R : Prop) (h1 : P → Q) (h2 : Q → R) (hp : P) : R := by",
        "  apply h2"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "opt-q",
        "label": "⊢ Q",
        "feedbackFa": "دقیقاً! چون `h2 : Q → R` است، اثبات $R$ به اثبات $Q$ کاهش یافت."
      },
      {
        "id": "opt-p",
        "label": "⊢ P",
        "feedbackFa": "`h2` به $Q$ نیاز دارد؛ برای رسیدن به $P$ باید در گام بعدی `apply h1` بزنیم."
      },
      {
        "id": "opt-r",
        "label": "⊢ R",
        "feedbackFa": "`apply h2` هدف را بدون تغییر نمی‌گذارد و آن را به مقدمهٔ `h2` یعنی $Q$ تبدیل می‌کند."
      }
    ],
    "correctOptionId": "opt-q"
  },
  {
    "id": "u2-l2-s4-fill-blank-exact-app",
    "type": "fill-blank",
    "title": "تکمیل اعمال مستقیم استلزام",
    "prompt": "فرض‌های `h : P → Q` و `hp : P` را داریم و هدف `⊢ Q` است. جای خالی را کامل کنید.",
    "proofTitle": "تمرین ۲: ساخت گواه Q در یک خط",
    "hint": "ابتدا نام استلزام (تابع) و سپس نام ورودی آن را با یک فاصله بنویسید.",
    "templatePrefix": "exact ",
    "templateSuffix": "",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "h",
          "type": "P → Q"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "Q",
      "codeLines": [
        "theorem apply_direct (P Q : Prop) (h : P → Q) (hp : P) : Q := by",
        "  exact ___"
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
          "name": "h",
          "type": "P → Q"
        },
        {
          "name": "hp",
          "type": "P"
        }
      ],
      "goal": "Q",
      "codeLines": [
        "theorem apply_direct (P Q : Prop) (h : P → Q) (hp : P) : Q := by",
        "  exact h hp"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "tok-h-hp",
        "label": "h hp",
        "feedbackFa": "آفرین؛ اعمال `h` روی `hp` دقیقاً گواهی از نوع $Q$ تولید می‌کند."
      },
      {
        "id": "tok-hp-h",
        "label": "hp h",
        "feedbackFa": "`hp` یک تابع نیست؛ ابتدا باید `h : P → Q` و بعد ورودی `hp` نوشته شود."
      },
      {
        "id": "tok-h",
        "label": "h",
        "feedbackFa": "نوع `h` برابر `P → Q` است، نه `Q`؛ هنوز ورودی `hp` را به آن نداده‌ایم."
      }
    ],
    "correctOptionId": "tok-h-hp"
  },
  {
    "id": "u2-l2-s5-code-write-apply-twice",
    "type": "code-write",
    "title": "اثبات کدی ۱: دو گام apply",
    "prompt": "با فرض‌های $P \\to Q$، $Q \\to R$ و $P$، گزارهٔ $R$ را ثابت کنید.",
    "hint": "از انتها به ابتدا بروید: `apply h2`، سپس `apply h1` و در نهایت `exact hp`.",
    "starterCode": "theorem apply_twice (P Q R : Prop) (h1 : P → Q) (h2 : Q → R) (hp : P) : R := by\n  sorry",
    "solutionCode": "theorem apply_twice (P Q R : Prop) (h1 : P → Q) (h2 : Q → R) (hp : P) : R := by\n  apply h2\n  apply h1\n  exact hp",
    "successMessage": "عالی! دیدید که چطور `apply` پله‌پله هدف $R$ را به $Q$ و سپس به $P$ رساند."
  },
  {
    "id": "u2-l2-s6-code-write-imp-trans",
    "type": "code-write",
    "title": "اثبات کدی ۲: تعدی استلزام از صفر",
    "prompt": "ترکیب `intro` و `apply`: ثابت کنید $(P \\to Q) \\to (Q \\to R) \\to P \\to R$.",
    "hint": "ابتدا سه فرض را با `intro h1 h2 hp` وارد کنید و سپس با `apply h2`، `apply h1` و `exact hp` کار را تمام کنید.",
    "starterCode": "theorem imp_trans (P Q R : Prop) : (P → Q) → (Q → R) → P → R := by\n  sorry",
    "solutionCode": "theorem imp_trans (P Q R : Prop) : (P → Q) → (Q → R) → P → R := by\n  intro h1 h2 hp\n  apply h2\n  apply h1\n  exact hp",
    "successMessage": "فوق‌العاده! یکی از مهم‌ترین قوانین منطق گزاره‌ای یعنی تعدی استلزام را از صفر ثابت کردید."
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'unit-2'),
  'forall-quantifier',
  3,
  'سور عمومی (∀) و متغیرهای دلخواه',
  'سور عمومی ∀',
  'خواندن سور عمومی، معرفی متغیرهای دلخواه با intro و ترکیب با بازنویسی.',
  35,
  $json$[
  {
    "id": "u2-l3-s1-concept-forall",
    "type": "concept",
    "title": "معنای سور عمومی (∀)",
    "prompt": "وقتی حکمی برای تمام اعضای یک مجموعه برقرار است، از نماد `∀` (برای هر) استفاده می‌کنیم.",
    "proofTitle": "خواندن عبارت دارای سور عمومی",
    "body": [
      "عبارت `∀ a b : Nat, a + b = b + a` را این‌گونه بخوانید: «برای هر دو عدد طبیعی $a$ و $b$، داریم $a + b = b + a$.»",
      "ویرگول `,` بخش معرفی متغیرهای سور را از بدنهٔ اصلی حکم جدا می‌کند."
    ],
    "proofState": {
      "hypotheses": [],
      "goal": "∀ a b : Nat, a + b = b + a",
      "codeLines": [
        "theorem add_comm_all : ∀ a b : Nat, a + b = b + a := by",
        "  intro a b",
        "  rw [Nat.add_comm]"
      ],
      "activeLine": 1
    },
    "takeaway": "نماد `∀ x : T, ...` یعنی حکم پس از ویرگول برای هر عضو دلخواه $x$ از نوع $T$ برقرار است."
  },
  {
    "id": "u2-l3-s2-concept-intro-forall",
    "type": "concept",
    "title": "اثبات سور عمومی با همان تاکتیک intro",
    "prompt": "برای اثبات حکمی دربارهٔ «همهٔ اعداد طبیعی»، کافی است یک عدد دلخواه بگیریم و حکم را برای آن ثابت کنیم.",
    "proofTitle": "ورود هم‌زمان متغیر و فرض با intro",
    "body": [
      "تاکتیک `intro` هم برای استلزام (`→`) و هم برای سور عمومی (`∀`) کار می‌کند! با نوشتن `intro a b`، دو عدد طبیعی دلخواه `a` و `b` به کادر فرض‌ها اضافه می‌شوند.",
      "حتی اگر پس از سور عمومی یک استلزام هم بیاید (`∀ a b : Nat, a = b → ...`)، می‌توانید همه را یکجا وارد کنید: `intro a b h`."
    ],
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
      "goal": "a + 0 = b",
      "codeLines": [
        "theorem forall_imp_demo : ∀ a b : Nat, a = b → a + 0 = b := by",
        "  intro a b h",
        "  rw [Nat.add_zero, h]"
      ],
      "activeLine": 2
    },
    "takeaway": "هرگاه در هدف `∀` دیدید، با `intro` متغیر دلخواه آن را وارد محیط اثبات کنید."
  },
  {
    "id": "u2-l3-s3-goal-predict-forall",
    "type": "goal-predict",
    "title": "پیش‌بینی هدف پس از intro x y h",
    "prompt": "هدف `⊢ ∀ a b : Nat, a = b → 0 + a = b` است. پس از اجرای `intro x y h` هدف جدید کدام است؟",
    "proofTitle": "تمرین ۱: تغییر نام متغیرها هنگام intro",
    "hint": "در `intro x y h` نام دلخواه ما `x` به جای `a` و `y` به جای `b` می‌نشیند.",
    "appliedTactic": "intro x y h",
    "initialProofState": {
      "hypotheses": [],
      "goal": "∀ a b : Nat, a = b → 0 + a = b",
      "codeLines": [
        "theorem rename_forall : ∀ a b : Nat, a = b → 0 + a = b := by",
        "  intro x y h"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "x y",
          "type": "Nat"
        },
        {
          "name": "h",
          "type": "x = y"
        }
      ],
      "goal": "0 + x = y",
      "codeLines": [
        "theorem rename_forall : ∀ a b : Nat, a = b → 0 + a = b := by",
        "  intro x y h"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "opt-0x-y",
        "label": "⊢ 0 + x = y",
        "feedbackFa": "درست است؛ نام متغیرهای معرفی‌شده (`x` و `y`) در هدف جایگزین `a` و `b` شدند و `h : x = y` وارد فرض‌ها شد."
      },
      {
        "id": "opt-0a-b",
        "label": "⊢ 0 + a = b",
        "feedbackFa": "چون در `intro x y h` نام‌های `x` و `y` را انتخاب کردیم، در هدف جدید نیز همین نام‌ها ظاهر می‌شوند."
      },
      {
        "id": "opt-xy-imp",
        "label": "⊢ x = y → 0 + x = y",
        "feedbackFa": "ما علاوه بر `x` و `y`، فرض `h` را هم هم‌زمان وارد کردیم؛ پس استلزام باز نمی‌ماند."
      }
    ],
    "correctOptionId": "opt-0x-y"
  },
  {
    "id": "u2-l3-s4-code-write-forall-zero",
    "type": "code-write",
    "title": "اثبات کدی ۱: سور عمومی و جمع با صفر",
    "prompt": "ثابت کنید برای هر عدد طبیعی $n \\in \\mathbb{N}$ داریم $0 + n = n$.",
    "hint": "ابتدا با `intro n` متغیر دلخواه را وارد کنید و سپس با `rw [Nat.zero_add]` هدف را ببندید.",
    "starterCode": "theorem forall_zero_add : ∀ n : Nat, 0 + n = n := by\n  sorry",
    "solutionCode": "theorem forall_zero_add : ∀ n : Nat, 0 + n = n := by\n  intro n\n  rw [Nat.zero_add]",
    "successMessage": "عالی! متغیر دلخواه $n$ را وارد کردید و با لم آماده، تساوی را برای همهٔ اعداد طبیعی ثابت نمودید."
  },
  {
    "id": "u2-l3-s5-code-write-forall-mul",
    "type": "code-write",
    "title": "اثبات کدی ۲: ترکیب سور عمومی، استلزام و لم",
    "prompt": "ثابت کنید برای هر دو عدد طبیعی $a, b \\in \\mathbb{N}$، اگر $a = b$ باشد آنگاه $a \\cdot 1 = b$.",
    "hint": "با `intro a b h` متغیرها و فرض را وارد کنید و سپس `rw [Nat.mul_one, h]` بنویسید.",
    "starterCode": "theorem forall_eq_mul : ∀ a b : Nat, a = b → a * 1 = b := by\n  sorry",
    "solutionCode": "theorem forall_eq_mul : ∀ a b : Nat, a = b → a * 1 = b := by\n  intro a b h\n  rw [Nat.mul_one, h]",
    "successMessage": "آفرین! ترکیب `intro` و `rw` به شما اجازه می‌دهد قضایای جبری کلی را بسیار تمیز ثابت کنید."
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'unit-2'),
  'conjunction-and',
  4,
  'ترکیب «و» منطقی (∧): constructor و rcases',
  'عطف منطقی ∧',
  'شکستن هدف عطف با constructor و باز کردن فرض عطف با rcases.',
  35,
  $json$[
  {
    "id": "u2-l4-s1-concept-constructor",
    "type": "concept",
    "title": "اثبات هدف «و» (P ∧ Q) با constructor",
    "prompt": "گزارهٔ ترکیبی $P \\land Q$ یعنی «هم $P$ و هم $Q$ هر دو برقرارند».",
    "proofTitle": "تقسیم هدف به دو زیرهدف با constructor",
    "body": [
      "برای اثبات `⊢ P ∧ Q` باید هر دو بخش را جداگانه ثابت کنیم. تاکتیک `constructor` هدف عطف را به دو زیرهدف مستقل می‌شکند: نخست `⊢ P` و سپس `⊢ Q`.",
      "وقتی زیرهدف اول را ببندید، کادر وضعیت به‌طور خودکار سراغ زیرهدف دوم می‌رود."
    ],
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
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "P",
      "codeLines": [
        "theorem pair_and (P Q : Prop) (hp : P) (hq : Q) : P ∧ Q := by",
        "  constructor",
        "  exact hp",
        "  exact hq"
      ],
      "activeLine": 2
    },
    "takeaway": "هرگاه هدف از نوع `P ∧ Q` بود، با `constructor` آن را به دو هدف ساده‌تر `P` و `Q` بشکنید."
  },
  {
    "id": "u2-l4-s2-concept-rcases",
    "type": "concept",
    "title": "باز کردن فرض «و» با rcases",
    "prompt": "اگر فرض `h : P ∧ Q` را در دست داشته باشیم، چگونه به تکه‌های $P$ و $Q$ درون آن دسترسی پیدا کنیم؟",
    "proofTitle": "تجزیهٔ فرض عطف به دو فرض مستقل",
    "body": [
      "دستور `rcases h with ⟨hp, hq⟩` بستهٔ `h : P ∧ Q` را باز می‌کند و دو فرض آماده به ما می‌دهد: `hp : P` و `hq : Q`.",
      "برای تایپ آسان براکت‌های زاویه‌دار `⟨` و `⟩` در ویرایشگر، می‌توانید مستقیم روی دکمه‌هایشان در نوار بالا بزنید."
    ],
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
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "P",
      "codeLines": [
        "theorem and_first (P Q : Prop) (h : P ∧ Q) : P := by",
        "  rcases h with ⟨hp, hq⟩",
        "  exact hp"
      ],
      "activeLine": 2
    },
    "takeaway": "قانون طلایی عطف: در هدف از `constructor` و در فرض از `rcases h with ⟨hp, hq⟩` استفاده کنید."
  },
  {
    "id": "u2-l4-s3-goal-predict-constructor",
    "type": "goal-predict",
    "title": "پیش‌بینی اولین زیرهدف پس از constructor",
    "prompt": "هدف `⊢ Q ∧ P` است. بلافاصله پس از اجرای `constructor`، نخستین زیرهدفی که باید ببندیم کدام است؟",
    "proofTitle": "تمرین ۱: ترتیب زیرهدف‌ها",
    "hint": "`constructor` ابتدا بخش سمت چپ `∧` و سپس بخش سمت راست آن را قرار می‌دهد.",
    "appliedTactic": "constructor",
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
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "Q ∧ P",
      "codeLines": [
        "theorem build_qp (P Q : Prop) (hp : P) (hq : Q) : Q ∧ P := by",
        "  constructor"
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
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "Q",
      "codeLines": [
        "theorem build_qp (P Q : Prop) (hp : P) (hq : Q) : Q ∧ P := by",
        "  constructor"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "opt-q",
        "label": "⊢ Q",
        "feedbackFa": "درست است؛ چون $Q$ سمت چپ $Q \\land P$ است، زیرهدف اول `⊢ Q` و زیرهدف دوم `⊢ P` خواهد بود."
      },
      {
        "id": "opt-p",
        "label": "⊢ P",
        "feedbackFa": "در هدف `Q ∧ P`، گزارهٔ $P$ در سمت راست قرار دارد و پس از بستن $Q$ به سراغ آن می‌رویم."
      },
      {
        "id": "opt-imp",
        "label": "⊢ Q → P",
        "feedbackFa": "`constructor` عطف را به دو زیرهدف جدا می‌شکند، نه به یک استلزام."
      }
    ],
    "correctOptionId": "opt-q"
  },
  {
    "id": "u2-l4-s4-fill-blank-rcases",
    "type": "fill-blank",
    "title": "تکمیل دستور باز کردن فرض عطف",
    "prompt": "برای تجزیهٔ فرض `h : P ∧ Q` به دو فرض `hp` و `hq` جای خالی را کامل کنید.",
    "proofTitle": "تمرین ۲: الگوی rcases برای عطف",
    "hint": "برای عطف (`∧`) از جفت‌براکت زاویه‌دار و کاما میان دو نام استفاده می‌کنیم.",
    "templatePrefix": "rcases h with ",
    "templateSuffix": "",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "h",
          "type": "P ∧ Q"
        }
      ],
      "goal": "Q",
      "codeLines": [
        "theorem and_second (P Q : Prop) (h : P ∧ Q) : Q := by",
        "  rcases h with ___",
        "  exact hq"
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
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "Q",
      "codeLines": [
        "theorem and_second (P Q : Prop) (h : P ∧ Q) : Q := by",
        "  rcases h with ⟨hp, hq⟩",
        "  exact hq"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "tok-pair",
        "label": "⟨hp, hq⟩",
        "feedbackFa": "عالی؛ اکنون هر دو فرض `hp : P` و `hq : Q` جداگانه در اختیار ما هستند."
      },
      {
        "id": "tok-or",
        "label": "hp | hq",
        "feedbackFa": "نماد `|` برای «یا» منطقی (`∨`) است؛ برای «و» منطقی (`∧`) از `⟨hp, hq⟩` استفاده می‌کنیم."
      },
      {
        "id": "tok-single",
        "label": "hq",
        "feedbackFa": "فرض عطف دو مؤلفه دارد و باید با `⟨hp, hq⟩` هر دو را نام‌گذاری کنیم."
      }
    ],
    "correctOptionId": "tok-pair"
  },
  {
    "id": "u2-l4-s5-code-write-make-and",
    "type": "code-write",
    "title": "اثبات کدی ۱: ساخت عطف از دو فرض",
    "prompt": "با فرض‌های `hp : P` و `hq : Q`، ترکیب عطف $P \\land Q$ را ثابت کنید.",
    "hint": "ابتدا `constructor` بنویسید تا هدف به دو زیرهدف بشکند، سپس هر کدام را با `exact` ببندید.",
    "starterCode": "theorem make_and (P Q : Prop) (hp : P) (hq : Q) : P ∧ Q := by\n  sorry",
    "solutionCode": "theorem make_and (P Q : Prop) (hp : P) (hq : Q) : P ∧ Q := by\n  constructor\n  exact hp\n  exact hq",
    "successMessage": "آفرین! هر دو زیرهدفِ ساخته شده توسط `constructor` با دقت بسته شدند."
  },
  {
    "id": "u2-l4-s6-code-write-and-swap",
    "type": "code-write",
    "title": "اثبات کدی ۲: خاصیت جابه‌جایی عطف",
    "prompt": "ثابت کنید از $P \\land Q$ می‌توان $Q \\land P$ را نتیجه گرفت ($P \\land Q \\to Q \\land P$).",
    "hint": "به ترتیب: `intro h`، سپس `rcases h with ⟨hp, hq⟩`، سپس `constructor`، و در آخر بستن `Q` و `P`.",
    "starterCode": "theorem and_swap (P Q : Prop) : P ∧ Q → Q ∧ P := by\n  sorry",
    "solutionCode": "theorem and_swap (P Q : Prop) : P ∧ Q → Q ∧ P := by\n  intro h\n  rcases h with ⟨hp, hq⟩\n  constructor\n  exact hq\n  exact hp",
    "successMessage": "فوق‌العاده! جابه‌جایی عطف منطقی را با ترکیب `intro`، `rcases` و `constructor` ثابت کردید."
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'unit-2'),
  'disjunction-or-capstone',
  5,
  'ترکیب «یا» منطقی (∨) و جمع‌بندی فصل ۲',
  'فصل ∨ و جمع‌بندی',
  'اثبات فصل منطقی با left/right، تحلیل حالت‌ها و چالش نهایی فصل دوم.',
  40,
  $json$[
  {
    "id": "u2-l5-s1-concept-left-right",
    "type": "concept",
    "title": "اثبات هدف «یا» (P ∨ Q) با left و right",
    "prompt": "گزارهٔ $P \\lor Q$ یعنی «دست‌کم یکی از $P$ یا $Q$ برقرار است».",
    "proofTitle": "انتخاب شاخهٔ چپ با left",
    "body": [
      "برای اثبات `⊢ P ∨ Q` نیازی نیست هر دو طرف را ثابت کنیم؛ کافی است تصمیم بگیریم کدام طرف را می‌توانیم ثابت کنیم.",
      "تاکتیک `left` هدف را به شاخهٔ چپ (`⊢ P`) و تاکتیک `right` هدف را به شاخهٔ راست (`⊢ Q`) تبدیل می‌کند."
    ],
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
      "goal": "P",
      "codeLines": [
        "theorem or_from_left (P Q : Prop) (hp : P) : P ∨ Q := by",
        "  left",
        "  exact hp"
      ],
      "activeLine": 2
    },
    "takeaway": "قبل از اجرای `left` یا `right` به فرض‌های خود نگاه کنید تا شاخه‌ای را انتخاب کنید که گواهش را دارید."
  },
  {
    "id": "u2-l5-s2-concept-rcases-or",
    "type": "concept",
    "title": "تحلیل دو حالت روی فرض «یا» با rcases",
    "prompt": "اگر فرض `h : P ∨ Q` را داشته باشیم، نمی‌دانیم کدام‌یک درست است؛ پس هر دو حالت را بررسی می‌کنیم.",
    "proofTitle": "تقسیم اثبات به دو حالت با |",
    "body": [
      "دستور `rcases h with hp | hq` فرض فصل را به دو زیرهدف جداگانه می‌شکند: در زیرهدف اول فرض `hp : P` داریم و در زیرهدف دوم فرض `hq : Q`.",
      "اگر بتوانیم هدف را در هر دو حالت ثابت کنیم، آنگاه حکم اصلی بدون شک برقرار است."
    ],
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
        "theorem or_cases_demo (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by",
        "  rcases h with hp | hq",
        "  right",
        "  exact hp",
        "  left",
        "  exact hq"
      ],
      "activeLine": 2
    },
    "takeaway": "نماد `|` بین دو نام در `rcases` به معنای «حالت اول یا حالت دوم» است."
  },
  {
    "id": "u2-l5-s3-tactic-select-or",
    "type": "tactic-select",
    "title": "انتخاب شاخهٔ قابل اثبات در فصل",
    "prompt": "فرض `hq : Q` را در اختیار داریم و هدف `⊢ P ∨ Q` است. کدام تاکتیک ما را به جواب می‌رساند؟",
    "proofTitle": "تمرین ۱: تصمیم میان left و right",
    "hint": "ما گواه $Q$ را داریم؛ $Q$ در کدام سمت نماد `∨` قرار گرفته است؟",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "P Q",
          "type": "Prop"
        },
        {
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "P ∨ Q",
      "codeLines": [
        "theorem pick_right (P Q : Prop) (hq : Q) : P ∨ Q := by",
        "  sorry",
        "  exact hq"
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
          "name": "hq",
          "type": "Q"
        }
      ],
      "goal": "Q",
      "codeLines": [
        "theorem pick_right (P Q : Prop) (hq : Q) : P ∨ Q := by",
        "  right",
        "  exact hq"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "opt-right",
        "label": "right",
        "feedbackFa": "درست است؛ `right` هدف را به `⊢ Q` تبدیل می‌کند که دقیقاً با فرض `hq` بسته می‌شود."
      },
      {
        "id": "opt-left",
        "label": "left",
        "feedbackFa": "اگر `left` بزنیم هدف `⊢ P` می‌شود، اما هیچ فرضی برای $P$ نداریم و به بن‌بست می‌خوریم."
      },
      {
        "id": "opt-constructor",
        "label": "constructor",
        "feedbackFa": "`constructor` مخصوص عطف (`∧`) است، نه فصل (`∨`)."
      }
    ],
    "correctOptionId": "opt-right"
  },
  {
    "id": "u2-l5-s4-goal-predict-rcases-or",
    "type": "goal-predict",
    "title": "پیش‌بینی شاخهٔ اول پس از تحلیل حالت‌ها",
    "prompt": "با فرض `h : P ∨ Q` و هدف `⊢ Q ∨ P`، پس از `rcases h with hp | hq` و سپس `right`، هدف حالت اول چه می‌شود؟",
    "proofTitle": "تمرین ۲: ردگیری حالت اول",
    "hint": "در حالت اول، فرض `hp : P` داریم و با `right` سمت راست `Q ∨ P` را برمی‌گزینیم.",
    "appliedTactic": "right",
    "initialProofState": {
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
        "theorem or_branch_track (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by",
        "  rcases h with hp | hq",
        "  right"
      ],
      "activeLine": 3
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
      "goal": "P",
      "codeLines": [
        "theorem or_branch_track (P Q : Prop) (h : P ∨ Q) : Q ∨ P := by",
        "  rcases h with hp | hq",
        "  right"
      ],
      "activeLine": 3
    },
    "options": [
      {
        "id": "opt-goal-p",
        "label": "⊢ P",
        "feedbackFa": "دقیقاً! سمت راست `Q ∨ P` گزارهٔ $P$ است که با `exact hp` بسته می‌شود."
      },
      {
        "id": "opt-goal-q",
        "label": "⊢ Q",
        "feedbackFa": "$Q$ سمت چپ `Q ∨ P` است و با `left` انتخاب می‌شود، نه `right`."
      },
      {
        "id": "opt-goal-pq",
        "label": "⊢ P ∨ Q",
        "feedbackFa": "`right` فصل را باز می‌کند و فقط شاخهٔ راست هدف فعلی را نگه می‌دارد."
      }
    ],
    "correctOptionId": "opt-goal-p"
  },
  {
    "id": "u2-l5-s5-code-write-or-swap",
    "type": "code-write",
    "title": "اثبات کدی ۱: جابه‌جایی فصل منطقی",
    "prompt": "ثابت کنید برای هر دو گزارهٔ $P$ و $Q$ داریم $P \\lor Q \\to Q \\lor P$.",
    "hint": "ابتدا `intro h` و `rcases h with hp | hq` بزنید؛ در حالت اول (`hp : P`) از `right` و `exact hp` و در حالت دوم (`hq : Q`) از `left` و `exact hq` استفاده کنید.",
    "starterCode": "theorem or_swap (P Q : Prop) : P ∨ Q → Q ∨ P := by\n  sorry",
    "solutionCode": "theorem or_swap (P Q : Prop) : P ∨ Q → Q ∨ P := by\n  intro h\n  rcases h with hp | hq\n  right\n  exact hp\n  left\n  exact hq",
    "successMessage": "عالی! هر دو حالت فصل منطقی را با دقت کامل بررسی و اثبات کردید."
  },
  {
    "id": "u2-l5-s6-code-write-unit2-capstone",
    "type": "code-write",
    "title": "چالش پایانی فصل دوم",
    "prompt": "تمام ابزارهای فصل دوم (`intro`، `rcases`، `constructor`، `left` و `exact`) را در یک اثبات چندگامی ترکیب کنید و ثابت کنید:\n\n$$P \\land Q \\to (Q \\lor R) \\land P$$",
    "hint": "ابتدا با `intro h` و `rcases h with ⟨hp, hq⟩` فرض عطف را باز کنید؛ سپس با `constructor` هدف را به دو بخش `Q ∨ R` (با `left` و `exact hq`) و `P` (با `exact hp`) بشکنید.",
    "starterCode": "theorem unit2_capstone (P Q R : Prop) : P ∧ Q → (Q ∨ R) ∧ P := by\n  sorry",
    "solutionCode": "theorem unit2_capstone (P Q R : Prop) : P ∧ Q → (Q ∨ R) ∧ P := by\n  intro h\n  rcases h with ⟨hp, hq⟩\n  constructor\n  left\n  exact hq\n  exact hp",
    "successMessage": "تبریک! فصل دوم را با موفقیت به پایان رساندید و اکنون می‌توانید اثبات‌های چندمرحله‌ای منطق گزاره‌ای را مستقل بنویسید."
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'unit-3'),
  'induction-basics',
  1,
  'آشنایی با استقرای ریاضی',
  'استقرای ریاضی',
  'گام پایه و گام استقرا برای اثبات قضایا روی تمام اعداد طبیعی.',
  35,
  $json$[]$json$::jsonb,
  true,
  true
),
(
  (select id from public.units where slug = 'unit-3'),
  'nat-add-comm',
  2,
  'اثبات جابه‌جایی جمع',
  'جابه‌جایی جمع',
  'ساختن اثبات کامل خاصیت جابه‌جایی جمع روی اعداد طبیعی با استقرا.',
  40,
  $json$[]$json$::jsonb,
  true,
  true
)
on conflict (slug) do update
  set unit_id = excluded.unit_id,
      order_index = excluded.order_index,
      title = excluded.title,
      short_title = excluded.short_title,
      summary = excluded.summary,
      xp_reward = excluded.xp_reward,
      steps = excluded.steps,
      coming_soon = excluded.coming_soon,
      is_published = excluded.is_published;

delete from public.lessons
where slug not in ('anatomy-of-proof', 'intro-rfl-rw', 'hypotheses-exact', 'rewriting-rw', 'reverse-chain-rw', 'nat-lemmas', 'implication-intro', 'chaining-apply', 'forall-quantifier', 'conjunction-and', 'disjunction-or-capstone', 'induction-basics', 'nat-add-comm');

delete from public.units
where slug not in ('unit-1', 'unit-2', 'unit-3');

commit;
