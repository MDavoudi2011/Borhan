-- Phase 11 (Step 1): Add Unit 0 (آشنایی با دنیای Lean 4) with 3 foundational lessons

begin;

insert into public.units (slug, order_index, title, summary, coming_soon, is_published)
values (
  'unit-0',
  0,
  'آشنایی با دنیای Lean 4',
  'شروع از صفرِ مطلق؛ اثبات صوری چیست، زبان Lean 4 چگونه فکر می‌کند و چطور اولین گزاره‌ها را می‌خوانیم.',
  false,
  true
)
on conflict (slug) do update
  set order_index = excluded.order_index,
      title = excluded.title,
      summary = excluded.summary,
      coming_soon = excluded.coming_soon,
      is_published = excluded.is_published;

insert into public.lessons (unit_id, slug, order_index, title, short_title, summary, xp_reward, steps, coming_soon, is_published)
values
(
  (select id from public.units where slug = 'unit-0'),
  'what-is-formal-proof',
  1,
  'اثبات صوری چیست و چرا Lean 4؟',
  'اثبات صوری',
  'تفاوت اثبات روی کاغذ با اثبات ماشین‌بررسی‌شده و آشنایی با نقش داور ریاضی Lean 4.',
  20,
  $json$[
  {
    "id": "u0-l1-s1-paper-vs-formal",
    "type": "concept",
    "title": "تفاوت اثبات روی کاغذ و اثبات صوری",
    "prompt": "چرا ریاضی‌دان‌ها و مهندسان نرم‌افزار به سراغ اثبات‌های ماشین‌بررسی‌شده می‌روند؟",
    "proofTitle": "یک ادعای ساده که با داور منطقی بررسی می‌شود",
    "body": [
      "روی کاغذ، نویسنده گاهی می‌نویسد «به‌وضوح نتیجه می‌شود» و چند گام را در ذهن خواننده رها می‌کند؛ گاهی یک خطای ظریف سال‌ها در همین پرش‌های منطقی پنهان می‌ماند.",
      "در **اثبات صوری (Formal Proof)** هیچ پرشی مجاز نیست: هر استدلال باید بر پایهٔ قوانین دقیق منطق نوشته شود تا یک برنامهٔ رایانه‌ای بتواند درستی آن را تا کوچک‌ترین جزئیات بررسی کند."
    ],
    "proofState": {
      "hypotheses": [],
      "goal": "2 + 3 = 5",
      "codeLines": [
        "example : 2 + 3 = 5 := by",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "takeaway": "اثبات صوری یعنی نوشتن استدلال به زبانی آن‌قدر شفاف که رایانه بتواند صحت آن را با اطمینان ۱۰۰٪ تأیید کند."
  },
  {
    "id": "u0-l1-s2-proof-assistant",
    "type": "concept",
    "title": "دستیار اثبات (Proof Assistant) چگونه کار می‌کند؟",
    "prompt": "آیا رایانه به جای شما اثبات می‌نویسد؟ نه دقیقاً — شما استدلال می‌کنید و او داوری می‌کند.",
    "proofTitle": "Lean 4 به‌عنوان زبان برنامه‌نویسی و داور ریاضی",
    "body": [
      "Lean 4 هم یک **زبان برنامه‌نویسی تابعی** مدرن است و هم یک **داور ریاضی سخت‌گیر**. شما ایدهٔ اثبات را با دستورهایی کوتاه به نام «تاکتیک» هدایت می‌کنید.",
      "اگر حتی یک گام نامعتبر یا ناقص باشد، هستهٔ منطقی آن را رد می‌کند؛ و وقتی پیام تأیید را می‌گیرید، مطمئنید هیچ شکافی در برهان وجود ندارد."
    ],
    "proofState": {
      "hypotheses": [],
      "goal": "1 + 1 = 2",
      "codeLines": [
        "-- هستهٔ منطقی درستی این تساوی را قطعی بررسی می‌کند",
        "example : 1 + 1 = 2 := by",
        "  rfl"
      ],
      "activeLine": 3,
      "accomplished": true
    },
    "takeaway": "شما معمار برهان هستید و هستهٔ منطقی Lean 4 داوری است که هیچ خطایی از چشمش پنهان نمی‌ماند."
  },
  {
    "id": "u0-l1-s3-tactic-select-referee",
    "type": "tactic-select",
    "title": "تفاوت اثبات واقعی با جای‌خالی موقت",
    "prompt": "در کد زیر می‌خواهیم تساوی $2 + 3 = 5$ را به داور تحویل دهیم. کدام گزینه یک اثبات واقعی و قابل قبول است؟",
    "proofTitle": "تمرین ۱: تحویل اثبات به داور",
    "hint": "کلمهٔ `sorry` فقط می‌گوید «فعلاً از این خط بگذر» و داور آن را به‌عنوان اثبات کامل نمی‌پذیرد.",
    "initialProofState": {
      "hypotheses": [],
      "goal": "2 + 3 = 5",
      "codeLines": [
        "example : 2 + 3 = 5 := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [],
      "goal": "2 + 3 = 5",
      "codeLines": [
        "example : 2 + 3 = 5 := by",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "opt-rfl",
        "label": "rfl",
        "feedbackFa": "درست است؛ دو طرف تساوی پس از محاسبه برابر $5$ هستند و `rfl` اثبات را قطعی می‌بندد."
      },
      {
        "id": "opt-sorry",
        "label": "sorry",
        "feedbackFa": "`sorry` تنها یک یادداشت موقت برای ناتمام گذاشتن اثبات است و داور آن را تأیید نمی‌کند."
      },
      {
        "id": "opt-comment",
        "label": "-- واضح است",
        "feedbackFa": "توضیحات (کامنت‌ها) برای خوانندهٔ انسان است و توسط هستهٔ منطقی اجرا نمی‌شود."
      }
    ],
    "correctOptionId": "opt-rfl"
  },
  {
    "id": "u0-l1-s4-goal-predict-done",
    "type": "goal-predict",
    "title": "پاسخ داور پس از بستن هدف",
    "prompt": "روی هدف `⊢ 4 + 2 = 6` دستور `rfl` را اجرا می‌کنیم. پاسخ نهایی داور چیست؟",
    "proofTitle": "تمرین ۲: پیام پایان اثبات",
    "hint": "وقتی آخرین هدف بسته شود، دیگر هیچ هدفی روی میز باقی نمی‌ماند.",
    "appliedTactic": "rfl",
    "initialProofState": {
      "hypotheses": [],
      "goal": "4 + 2 = 6",
      "codeLines": [
        "example : 4 + 2 = 6 := by",
        "  rfl"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [],
      "goal": "4 + 2 = 6",
      "codeLines": [
        "example : 4 + 2 = 6 := by",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "opt-accomplished",
        "label": "Goals accomplished",
        "feedbackFa": "دقیقاً! تمام هدف‌ها بسته شدند و اثبات با اطمینان کامل تأیید شد."
      },
      {
        "id": "opt-still-open",
        "label": "⊢ 6 = 6",
        "feedbackFa": "`rfl` تساوی یکسان را باز نمی‌گذارد و بلافاصله آن را می‌بندد."
      },
      {
        "id": "opt-sorry-msg",
        "label": "⊢ sorry",
        "feedbackFa": "`sorry` هرگز به‌عنوان هدف جدید تولید نمی‌شود."
      }
    ],
    "correctOptionId": "opt-accomplished"
  },
  {
    "id": "u0-l1-s5-fill-blank-first",
    "type": "fill-blank",
    "title": "تکمیل اولین ادعای تأییدشده",
    "prompt": "برای اینکه داور تساوی $4 + 1 = 5$ را تأیید کند، جای خالی را پر کنید.",
    "proofTitle": "تمرین ۳: بستن ادعا",
    "hint": "همان دستور کوتاهی که برای تساوی‌های عددی دیدیم را انتخاب کنید.",
    "templatePrefix": "  ",
    "templateSuffix": "",
    "initialProofState": {
      "hypotheses": [],
      "goal": "4 + 1 = 5",
      "codeLines": [
        "example : 4 + 1 = 5 := by",
        "  ___"
      ],
      "activeLine": 2
    },
    "nextProofState": {
      "hypotheses": [],
      "goal": "4 + 1 = 5",
      "codeLines": [
        "example : 4 + 1 = 5 := by",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "tok-rfl",
        "label": "rfl",
        "feedbackFa": "عالی؛ اولین ادعای صوری شما با موفقیت تأیید شد."
      },
      {
        "id": "tok-sorry",
        "label": "sorry",
        "feedbackFa": "`sorry` به معنای رها کردن اثبات است و پذیرفته نمی‌شود."
      },
      {
        "id": "tok-five",
        "label": "5",
        "feedbackFa": "عدد `5` یک مقدار است، نه دستوری برای بستن تساوی."
      }
    ],
    "correctOptionId": "tok-rfl"
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'unit-0'),
  'types-and-values',
  2,
  'دنیای نوع‌ها (Types) در Lean 4',
  'دنیای نوع‌ها',
  'درک مفهوم نوع، خواندن نماد دونقطه (:) و آشنایی با نوع تابع‌ها و فلش (→).',
  20,
  $json$[
  {
    "id": "u0-l2-s1-everything-typed",
    "type": "concept",
    "title": "هر مقدار یک برچسب «نوع» دارد",
    "prompt": "برای جلوگیری از ابهام، هر عدد، متن یا متغیر شناسنامهٔ مشخصی به نام «نوع» (Type) دارد.",
    "proofTitle": "نمونهٔ نوع‌های پایه",
    "body": [
      "وقتی می‌نویسیم `5 : Nat`، یعنی مقدار $5$ از نوع **عدد طبیعی** ($\\mathbb{N}$) است. به همین ترتیب، `\"salam\" : String` یعنی این مقدار یک **رشتهٔ متنی** است.",
      "علامت دونقطه `:` را همیشه این‌گونه بخوانید: **«از نوعِ ... است»**؛ پس `a : Nat` یعنی متغیر $a$ یک عدد طبیعی است."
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
        "-- 5 : Nat       (عدد طبیعی)",
        "-- \"salam\" : String (رشتهٔ متنی)",
        "example (a : Nat) : a = a := by",
        "  rfl"
      ],
      "activeLine": 3
    },
    "takeaway": "در خواندن هر خط کد، `x : T` را ساده بخوانید: «$x$ از نوع $T$ است»."
  },
  {
    "id": "u0-l2-s2-function-types",
    "type": "concept",
    "title": "خواندن نوع تابع‌ها با فلش (→)",
    "prompt": "در زبان‌های تابعی، حتی خودِ تابع‌ها هم نوع مشخصی دارند که با فلش `→` نمایش داده می‌شود.",
    "proofTitle": "ورودی و خروجی یک تابع",
    "body": [
      "نوشتهٔ `f : Nat → Nat` یعنی `f` تابعی است که یک عدد طبیعی (`Nat`) به‌عنوان ورودی می‌گیرد و یک عدد طبیعی (`Nat`) برمی‌گرداند.",
      "اگر تابعی دو ورودی بگیرد، دو فلش می‌بینید: `g : Nat → Nat → Nat` یعنی با گرفتن دو عدد طبیعی، یک عدد طبیعی نتیجه می‌دهد. در فصل‌های بعدی می‌بینیم همین فلش برای «اگر ... آنگاه ...» در منطق هم به کار می‌رود!"
    ],
    "proofState": {
      "hypotheses": [
        {
          "name": "f",
          "type": "Nat → Nat"
        },
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "f n = f n",
      "codeLines": [
        "example (f : Nat → Nat) (n : Nat) : f n = f n := by",
        "  rfl"
      ],
      "activeLine": 1
    },
    "takeaway": "فلش `A → B` یعنی مسیری که با گرفتن یک ورودی از نوع `A`، خروجی از نوع `B` می‌سازد."
  },
  {
    "id": "u0-l2-s3-tactic-select-decl",
    "type": "tactic-select",
    "title": "تشخیص نوشتار درستِ نوع یک متغیر",
    "prompt": "می‌خواهیم بگوییم متغیر `n` یک عدد طبیعی است. کدام نوشتار درست است؟",
    "proofTitle": "تمرین ۱: معرفی متغیر و نوع آن",
    "hint": "ابتدا نام متغیر، سپس علامت `:` و در پایان نام نوع نوشته می‌شود.",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "n",
          "type": "Nat"
        }
      ],
      "goal": "n + 0 = n",
      "codeLines": [
        "example (n : Nat) : n + 0 = n := by",
        "  rfl"
      ],
      "activeLine": 1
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
        "example (n : Nat) : n + 0 = n := by",
        "  rfl"
      ],
      "activeLine": 1,
      "accomplished": true
    },
    "options": [
      {
        "id": "opt-n-nat",
        "label": "(n : Nat)",
        "feedbackFa": "درست است؛ نام متغیر سمت چپ `:` و نوع آن (`Nat`) سمت راست `:` قرار می‌گیرد."
      },
      {
        "id": "opt-nat-n",
        "label": "(Nat : n)",
        "feedbackFa": "ترتیب برعکس شده است؛ اول نام متغیر (`n`) و سپس نوع آن (`Nat`) می‌آید."
      },
      {
        "id": "opt-n-eq-nat",
        "label": "(n = Nat)",
        "feedbackFa": "علامت `=` برای تساوی دو مقدار است؛ برای تعیین نوع باید از `:` استفاده کنیم."
      }
    ],
    "correctOptionId": "opt-n-nat"
  },
  {
    "id": "u0-l2-s4-fill-blank-type",
    "type": "fill-blank",
    "title": "تکمیل نوع متغیر در سرآیند",
    "prompt": "می‌خواهیم ثابت کنیم برای هر عدد طبیعی $x$، داریم $x + 1 = x + 1$. جای خالی نوع `x` را کامل کنید.",
    "proofTitle": "تمرین ۲: انتخاب نوع اعداد طبیعی",
    "hint": "نام نوع اعداد طبیعی را انتخاب کنید.",
    "templatePrefix": "example (x : ",
    "templateSuffix": ") : x + 1 = x + 1 := by",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "x",
          "type": "Nat"
        }
      ],
      "goal": "x + 1 = x + 1",
      "codeLines": [
        "example (x : ___) : x + 1 = x + 1 := by",
        "  rfl"
      ],
      "activeLine": 1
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
        "example (x : Nat) : x + 1 = x + 1 := by",
        "  rfl"
      ],
      "activeLine": 1,
      "accomplished": true
    },
    "options": [
      {
        "id": "tok-nat",
        "label": "Nat",
        "feedbackFa": "آفرین؛ `Nat` نوع اعداد طبیعی است و عمل `+ 1` روی آن تعریف شده است."
      },
      {
        "id": "tok-string",
        "label": "String",
        "feedbackFa": "`String` نوع متن است و جمع عددی `+ 1` روی رشتهٔ متنی معنا ندارد."
      },
      {
        "id": "tok-rfl",
        "label": "rfl",
        "feedbackFa": "`rfl` نام یک تاکتیک اثبات است، نه نام یک نوع داده."
      }
    ],
    "correctOptionId": "tok-nat"
  },
  {
    "id": "u0-l2-s5-goal-predict-arrow",
    "type": "goal-predict",
    "title": "تشخیص خروجی اعمال تابع",
    "prompt": "اگر `f : Nat → Nat` و `x : Nat` داشته باشیم، عبارت `f x` از چه نوعی است؟",
    "proofTitle": "تمرین ۳: ورودی و خروجی تابع",
    "hint": "تابع `f` با گرفتن یک `Nat`، خروجی سمت راست فلش را تحویل می‌دهد.",
    "appliedTactic": "f x",
    "initialProofState": {
      "hypotheses": [
        {
          "name": "f",
          "type": "Nat → Nat"
        },
        {
          "name": "x",
          "type": "Nat"
        }
      ],
      "goal": "f x = f x",
      "codeLines": [
        "example (f : Nat → Nat) (x : Nat) : f x = f x := by",
        "  rfl"
      ],
      "activeLine": 1
    },
    "nextProofState": {
      "hypotheses": [
        {
          "name": "f",
          "type": "Nat → Nat"
        },
        {
          "name": "x",
          "type": "Nat"
        }
      ],
      "goal": "f x = f x",
      "codeLines": [
        "example (f : Nat → Nat) (x : Nat) : f x = f x := by",
        "  rfl"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "opt-nat",
        "label": "f x : Nat",
        "feedbackFa": "دقیقاً؛ چون `f : Nat → Nat` است، اعمال آن روی `x : Nat` یک عدد طبیعی (`Nat`) می‌سازد."
      },
      {
        "id": "opt-fn",
        "label": "f x : Nat → Nat",
        "feedbackFa": "ورودی `x` قبلاً به تابع داده شده؛ پس نتیجه دیگر تابع نیست بلکه خروجی نهایی (`Nat`) است."
      },
      {
        "id": "opt-str",
        "label": "f x : String",
        "feedbackFa": "نوع خروجی `f` در سمت راست فلش `Nat` مشخص شده، نه `String`."
      }
    ],
    "correctOptionId": "opt-nat"
  }
]$json$::jsonb,
  false,
  true
),
(
  (select id from public.units where slug = 'unit-0'),
  'propositions-as-types',
  3,
  'گزاره‌ها، فرض‌ها و هدف (⊢)',
  'گزاره‌ها و ⊢',
  'درک سادهٔ «گزاره‌ها به‌مثابه نوع‌ها» و خواندن دقیق کادر وضعیت اثبات.',
  25,
  $json$[
  {
    "id": "u0-l3-s1-props-as-types",
    "type": "concept",
    "title": "ایدهٔ طلایی: گزاره‌ها به‌مثابه نوع‌ها",
    "prompt": "چگونه یک زبان برنامه‌نویسی می‌تواند ریاضیات را بفهمد؟ راز کار در یک شباهت شگفت‌انگیز است.",
    "proofTitle": "گزاره = نوع، اثبات = گواه معتبر",
    "body": [
      "همان‌طور که `5 : Nat` یعنی عدد $5$ نمونه‌ای از نوع اعداد طبیعی است، نوشتهٔ `h : a = b` یعنی `h` یک **اثبات (گواه معتبر)** برای گزارهٔ $a = b$ است!",
      "به این اصل **«گزاره‌ها به‌مثابه نوع‌ها» (Propositions as Types)** می‌گویند: هر ادعای ریاضی یک نوع (از خانوادهٔ `Prop`) است، و ثابت کردن آن یعنی ساختن یک گواه از همان نوع."
    ],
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
      "goal": "P",
      "codeLines": [
        "theorem have_proof (P : Prop) (hp : P) : P := by",
        "  exact hp"
      ],
      "activeLine": 1
    },
    "takeaway": "هرگاه دیدید `h : P` یا `h : a = b`، بخوانید: «`h` گواه درستی این گزاره است که در اختیار ماست»."
  },
  {
    "id": "u0-l3-s2-reading-tactic-state",
    "type": "concept",
    "title": "خواندن کادر وضعیت اثبات (Tactic state)",
    "prompt": "کادر وضعیت مانند تختهٔ کار شماست و همیشه دو بخش روشن دارد.",
    "proofTitle": "بالای خط: فرض‌ها — پایین خط کنار ⊢: هدف",
    "body": [
      "در بخش بالایی، **فرض‌ها (Hypotheses)** فهرست می‌شوند؛ شامل متغیرها (مثل `a b : Nat`) و گواه‌های آماده (مثل `h : a = b`).",
      "در بخش پایینی، هرچه پس از نماد `⊢` آمده **هدف (Goal)** است؛ یعنی همان گزاره‌ای که باید برایش گواه بسازیم."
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
      "goal": "b = a",
      "codeLines": [
        "theorem swap_eq_preview (a b : Nat) (h : a = b) : b = a := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "takeaway": "پیش از هر حرکت، اول نگاه کنید چه فرض‌هایی بالای خط دارید و دقیقاً چه هدفی کنار `⊢` از شما خواسته شده است."
  },
  {
    "id": "u0-l3-s3-tactic-select-use-proof",
    "type": "tactic-select",
    "title": "ارائهٔ گواه آماده به هدف",
    "prompt": "گزارهٔ منطقی $P$ و گواه آن (`hp : P`) در فهرست فرض‌ها وجود دارد و هدف `⊢ P` است. کدام دستور هدف را می‌بندد؟",
    "proofTitle": "تمرین ۱: تحویل گواه hp",
    "hint": "وقتی گواه هدف دقیقاً میان فرض‌های ماست، با `exact` آن را تحویل می‌دهیم.",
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
      "goal": "P",
      "codeLines": [
        "theorem proof_given (P : Prop) (hp : P) : P := by",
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
        }
      ],
      "goal": "P",
      "codeLines": [
        "theorem proof_given (P : Prop) (hp : P) : P := by",
        "  exact hp"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "opt-exact-hp",
        "label": "exact hp",
        "feedbackFa": "عالی؛ `hp` دقیقاً گواهی از نوع $P$ است و هدف را می‌بندد."
      },
      {
        "id": "opt-exact-p",
        "label": "exact P",
        "feedbackFa": "`P` خودِ صورت گزاره (نوع) است، نه گواه آن! ما باید گواه یعنی `hp` را تحویل دهیم."
      },
      {
        "id": "opt-rfl",
        "label": "rfl",
        "feedbackFa": "`rfl` تنها برای تساوی (`=`) کار می‌کند، نه برای یک گزارهٔ دلخواه $P$."
      }
    ],
    "correctOptionId": "opt-exact-hp"
  },
  {
    "id": "u0-l3-s4-goal-predict-identify",
    "type": "goal-predict",
    "title": "تشخیص هدف اصلی از سرآیند قضیه",
    "prompt": "در قضیهٔ زیر، پس از ورود به بلوک `:= by`، هدف کنار نماد `⊢` کدام عبارت است؟",
    "proofTitle": "تمرین ۲: خواندن هدف از سرآیند",
    "hint": "مواردی که داخل پرانتز `( ... )` می‌آیند فرض‌های ما هستند و عبارتی که پس از `:` پایانی می‌آید هدف است.",
    "appliedTactic": ":= by",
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
      "goal": "a + 1 = b + 1",
      "codeLines": [
        "theorem goal_read (a b : Nat) (h : a = b) : a + 1 = b + 1 := by",
        "  sorry"
      ],
      "activeLine": 1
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
      "goal": "a + 1 = b + 1",
      "codeLines": [
        "theorem goal_read (a b : Nat) (h : a = b) : a + 1 = b + 1 := by",
        "  sorry"
      ],
      "activeLine": 2
    },
    "options": [
      {
        "id": "opt-goal-add",
        "label": "⊢ a + 1 = b + 1",
        "feedbackFa": "درست است؛ عبارتی که پس از آخرین `:` و پیش از `:= by` قرار دارد، هدف اصلی ماست."
      },
      {
        "id": "opt-hyp-eq",
        "label": "⊢ a = b",
        "feedbackFa": "`h : a = b` داخل پرانتز آمده، پس جزو فرض‌های بالای خط است نه هدف."
      },
      {
        "id": "opt-vars",
        "label": "⊢ a b : Nat",
        "feedbackFa": "`a b : Nat` معرفی متغیرهای ورودی در بخش فرض‌هاست."
      }
    ],
    "correctOptionId": "opt-goal-add"
  },
  {
    "id": "u0-l3-s5-fill-blank-exact",
    "type": "fill-blank",
    "title": "بستن هدف با گواه درست",
    "prompt": "دو گواه `hp : P` و `hq : Q` در فرض‌ها داریم و هدف `⊢ Q` است. نام گواه مناسب را در جای خالی بگذارید.",
    "proofTitle": "تمرین ۳: آمادگی برای فصل اول",
    "hint": "کدام فرض از نوع $Q$ است؟",
    "templatePrefix": "exact ",
    "templateSuffix": "",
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
        "theorem pick_q (P Q : Prop) (hp : P) (hq : Q) : Q := by",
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
        "theorem pick_q (P Q : Prop) (hp : P) (hq : Q) : Q := by",
        "  exact hq"
      ],
      "activeLine": 2,
      "accomplished": true
    },
    "options": [
      {
        "id": "tok-hq",
        "label": "hq",
        "feedbackFa": "عالی! اکنون زبان پایهٔ نوع‌ها، فرض‌ها و هدف را می‌شناسید و آمادهٔ ورود به فصل اول هستید."
      },
      {
        "id": "tok-hp",
        "label": "hp",
        "feedbackFa": "`hp` گواه $P$ است، در حالی که هدف فعلی $Q$ است."
      },
      {
        "id": "tok-q",
        "label": "Q",
        "feedbackFa": "`Q` خود گزاره است نه گواه آن؛ باید نام فرض (`hq`) را بنویسیم."
      }
    ],
    "correctOptionId": "tok-hq"
  }
]$json$::jsonb,
  false,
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

commit;
