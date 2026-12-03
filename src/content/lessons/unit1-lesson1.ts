import { validateLesson } from "@/engine/schema";

export const unit1Lesson1 = validateLesson({
  id: "u1-l1",
  slug: "intro-rfl-rw",
  unitId: "unit-1",
  title: "تساوی و بازنویسی",
  shortTitle: "تساوی و بازنویسی",
  summary: "بستن تساوی‌های پایه با rfl و جایگذاری با rw.",
  order: 1,
  steps: [
    {
      id: "u1-l1-s1-concept-rfl",
      type: "concept",
      title: "بازتاب در تساوی: تاکتیک rfl",
      prompt:
        "وقتی دو طرف یک تساوی از نظر تعریفی یکسان باشند، `rfl` اثبات را فوراً می‌بندد.",
      body: [
        "در Lean 4، تاکتیک `rfl` بررسی می‌کند که سمت چپ و راست تساوی دقیقاً هم‌ارز باشند؛ برای نمونه در `a = a` هدف بی‌درنگ بسته می‌شود.",
      ],
      proofTitle: "نمونهٔ کاربرد rfl",
      proofState: {
        hypotheses: [{ name: "a", type: "Nat" }],
        goal: "a = a",
        codeLines: [
          "theorem eq_self (a : Nat) : a = a := by",
          "  rfl",
        ],
        activeLine: 2,
        accomplished: true,
      },
      takeaway:
        "هر زمان دو طرف تساوی به‌طور تعریفی برابر باشند (`x = x`)، از `rfl` استفاده کنید.",
    },
    {
      id: "u1-l1-s2-tactic-select-rfl",
      type: "tactic-select",
      title: "اولین اثبات شما با rfl",
      prompt:
        "در Lean 4 مقدار `n + 0` طبق تعریف برابر `n` است. کدام تاکتیک هدف را می‌بندد؟",
      proofTitle: "تمرین ۱: جمع با صفر",
      initialProofState: {
        hypotheses: [{ name: "n", type: "Nat" }],
        goal: "n + 0 = n",
        codeLines: [
          "theorem add_zero_self (n : Nat) : n + 0 = n := by",
          "  sorry",
        ],
        activeLine: 2,
      },
      nextProofState: {
        hypotheses: [{ name: "n", type: "Nat" }],
        goal: "n + 0 = n",
        codeLines: [
          "theorem add_zero_self (n : Nat) : n + 0 = n := by",
          "  rfl",
        ],
        activeLine: 2,
        accomplished: true,
      },
      options: [
        {
          id: "opt-rfl",
          label: "rfl",
          feedbackFa:
            "درست است؛ `n + 0` طبق تعریف به `n` ساده می‌شود و `rfl` تساوی را می‌بندد.",
        },
        {
          id: "opt-intro",
          label: "intro h",
          feedbackFa:
            "`intro` برای معرفی فرض در استلزام (`→`) است؛ اینجا هدف یک تساوی ساده است.",
        },
        {
          id: "opt-rw-n",
          label: "rw [n]",
          feedbackFa:
            "`rw` به یک فرض تساوی نیاز دارد، در حالی که `n` یک عدد طبیعی (`Nat`) است.",
        },
      ],
      correctOptionId: "opt-rfl",
      hint: "دو طرف `n + 0 = n` از نظر تعریفی یکسان‌اند؛ تاکتیک بازتاب را انتخاب کنید.",
    },
    {
      id: "u1-l1-s3-concept-rw",
      type: "concept",
      title: "بازنویسی هدف با فرض: rw",
      prompt:
        "با فرض `h : a = b`، تاکتیک `rw [h]` عبارت `a` را در هدف با `b` جایگزین می‌کند.",
      body: [
        "تاکتیک `rfl` از فرض‌های تساوی استفاده نمی‌کند. با `rw [h]` هدف `a + 1 = b + 1` به `b + 1 = b + 1` تبدیل می‌شود و سپس بسته می‌گردد.",
      ],
      proofTitle: "بازنویسی هدف با فرض h",
      proofState: {
        hypotheses: [
          { name: "a b", type: "Nat" },
          { name: "h", type: "a = b" },
        ],
        goal: "b + 1 = b + 1",
        codeLines: [
          "theorem add_one_eq (a b : Nat) (h : a = b) : a + 1 = b + 1 := by",
          "  rw [h]",
          "  rfl",
        ],
        activeLine: 2,
      },
      takeaway:
        "`rw [h]` به‌صورت پیش‌فرض سمت چپ تساوی `h` را در هدف با سمت راست آن جایگزین می‌کند.",
    },
    {
      id: "u1-l1-s4-goal-predict-rw",
      type: "goal-predict",
      title: "پیش‌بینی هدف پس از rw [h]",
      prompt:
        "با فرض `h : a = b` و هدف فعلی زیر، پس از اجرای `rw [h]` هدف جدید کدام است؟",
      proofTitle: "تمرین ۲: اثر بازنویسی روی هدف",
      appliedTactic: "rw [h]",
      initialProofState: {
        hypotheses: [
          { name: "a b c", type: "Nat" },
          { name: "h", type: "a = b" },
        ],
        goal: "a + c = b + c",
        codeLines: [
          "theorem add_right_eq (a b c : Nat) (h : a = b) : a + c = b + c := by",
          "  rw [h]",
        ],
        activeLine: 2,
      },
      nextProofState: {
        hypotheses: [
          { name: "a b c", type: "Nat" },
          { name: "h", type: "a = b" },
        ],
        goal: "b + c = b + c",
        codeLines: [
          "theorem add_right_eq (a b c : Nat) (h : a = b) : a + c = b + c := by",
          "  rw [h]",
        ],
        activeLine: 2,
      },
      options: [
        {
          id: "goal-b-plus-c",
          label: "⊢ b + c = b + c",
          feedbackFa:
            "درست است؛ `rw [h]` مقدار `a` را در هدف با `b` جایگزین می‌کند.",
        },
        {
          id: "goal-a-plus-c",
          label: "⊢ a + c = a + c",
          feedbackFa:
            "`rw [h]` از چپ به راست بازنویسی می‌کند؛ برای تبدیل `b` به `a` باید `rw [← h]` نوشت.",
        },
        {
          id: "goal-a-eq-b",
          label: "⊢ a = b",
          feedbackFa:
            "`rw [h]` فقط `a` را جایگزین می‌کند و `+ c` را از دو طرف حذف نمی‌کند.",
        },
      ],
      correctOptionId: "goal-b-plus-c",
      hint: "`rw [h]` سمت چپ فرض `h : a = b` یعنی `a` را در هدف با `b` عوض می‌کند.",
    },
    {
      id: "u1-l1-s5-fill-blank-chain",
      type: "fill-blank",
      title: "تکمیل زنجیرهٔ تساوی",
      prompt:
        "پس از `rw [h1]` هدف اکنون `⊢ b = c` است. جای خالی را برای بستن اثبات کامل کنید.",
      proofTitle: "تمرین ۳: خاصیت تعدی تساوی",
      templatePrefix: "rw [",
      templateSuffix: "]",
      initialProofState: {
        hypotheses: [
          { name: "a b c", type: "Nat" },
          { name: "h1", type: "a = b" },
          { name: "h2", type: "b = c" },
        ],
        goal: "b = c",
        codeLines: [
          "theorem eq_chain (a b c : Nat) (h1 : a = b) (h2 : b = c) : a = c := by",
          "  rw [h1]",
          "  rw [___]",
        ],
        activeLine: 3,
      },
      nextProofState: {
        hypotheses: [
          { name: "a b c", type: "Nat" },
          { name: "h1", type: "a = b" },
          { name: "h2", type: "b = c" },
        ],
        goal: "c = c",
        codeLines: [
          "theorem eq_chain (a b c : Nat) (h1 : a = b) (h2 : b = c) : a = c := by",
          "  rw [h1]",
          "  rw [h2]",
        ],
        activeLine: 3,
        accomplished: true,
      },
      options: [
        {
          id: "tok-h2",
          label: "h2",
          feedbackFa:
            "درست است؛ `rw [h2]` مقدار `b` را با `c` جایگزین کرده و `c = c` را می‌بندد.",
        },
        {
          id: "tok-h1",
          label: "h1",
          feedbackFa:
            "`a` در هدف `b = c` وجود ندارد، پس `rw [h1]` الگویی پیدا نمی‌کند.",
        },
        {
          id: "tok-rfl",
          label: "rfl",
          feedbackFa:
            "`rfl` یک تاکتیک است، نه فرض تساوی؛ داخل `rw [...]` باید نام فرض بیاید.",
        },
        {
          id: "tok-c",
          label: "c",
          feedbackFa:
            "`c` از نوع `Nat` است و بیانگر تساوی نیست؛ به فرض `h2 : b = c` نیاز داریم.",
        },
      ],
      correctOptionId: "tok-h2",
      hint: "کدام فرض در کادر وضعیت تساوی میان `b` و `c` را بیان می‌کند؟",
    },
  ],
});
