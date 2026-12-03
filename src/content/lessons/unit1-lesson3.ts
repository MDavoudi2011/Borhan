import { validateLesson } from "@/engine/schema";

export const unit1Lesson3 = validateLesson({
  id: "u1-l3",
  slug: "rw-nat-lemmas",
  unitId: "unit-1",
  title: "لم‌های جمع با صفر",
  shortTitle: "لم‌های جمع با صفر",
  summary: "ساده‌سازی عبارت‌ها با لم‌های آمادهٔ اعداد طبیعی.",
  order: 3,
  xpReward: 25,
  steps: [
    {
      id: "u1-l3-s1-concept-lemmas",
      type: "concept",
      title: "چرا گاهی rfl برای صفر کافی نیست؟",
      prompt:
        "در Lean 4 تساوی `n + 0 = n` تعریفی است، اما `0 + n = n` نیازمند لم آمادهٔ `Nat.zero_add` است.",
      body: [
        "تاکتیک `rw` علاوه بر فرض‌های محلی، می‌تواند از قضایای کتابخانهٔ استاندارد مانند `Nat.zero_add` و `Nat.add_zero` برای ساده‌سازی هدف استفاده کند.",
      ],
      proofTitle: "حذف صفر از سمت چپ جمع",
      proofState: {
        hypotheses: [{ name: "n", type: "Nat" }],
        goal: "0 + n = n",
        codeLines: [
          "theorem zero_add_self (n : Nat) : 0 + n = n := by",
          "  rw [Nat.zero_add]",
        ],
        activeLine: 2,
        accomplished: true,
      },
      takeaway:
        "برای `0 + n` از `Nat.zero_add` و برای `n + 0` از `Nat.add_zero` استفاده کنید.",
    },
    {
      id: "u1-l3-s2-tactic-select-zero-add",
      type: "tactic-select",
      title: "انتخاب لم درست برای ساده‌سازی هدف",
      prompt:
        "می‌خواهیم هدف `⊢ 0 + a = b` را به `⊢ a = b` تبدیل کنیم تا سپس با `exact h` بسته شود. کدام دستور درست است؟",
      proofTitle: "تمرین ۱: حذف صفر پیش از exact",
      initialProofState: {
        hypotheses: [
          { name: "a b", type: "Nat" },
          { name: "h", type: "a = b" },
        ],
        goal: "0 + a = b",
        codeLines: [
          "theorem zero_add_eq (a b : Nat) (h : a = b) : 0 + a = b := by",
          "  sorry",
          "  exact h",
        ],
        activeLine: 2,
      },
      nextProofState: {
        hypotheses: [
          { name: "a b", type: "Nat" },
          { name: "h", type: "a = b" },
        ],
        goal: "a = b",
        codeLines: [
          "theorem zero_add_eq (a b : Nat) (h : a = b) : 0 + a = b := by",
          "  rw [Nat.zero_add]",
          "  exact h",
        ],
        activeLine: 2,
      },
      options: [
        {
          id: "opt-zero-add",
          label: "rw [Nat.zero_add]",
          feedbackFa:
            "درست است؛ لم `Nat.zero_add` عبارت `0 + a` را به `a` ساده می‌کند.",
        },
        {
          id: "opt-add-zero",
          label: "rw [Nat.add_zero]",
          feedbackFa:
            "لم `Nat.add_zero` الگوی `a + 0` را بازنویسی می‌کند، اما اینجا صفر در سمت چپ (`0 + a`) است.",
        },
        {
          id: "opt-rfl",
          label: "rfl",
          feedbackFa:
            "`0 + a` با `b` یکسان نیست و علاوه بر این، `0 + a` به‌طور تعریفی ساده نمی‌شود.",
        },
      ],
      correctOptionId: "opt-zero-add",
      hint: "به ترتیب قرارگیری صفر در عبارت `0 + a` دقت کنید: اول `zero` و بعد `add`.",
    },
    {
      id: "u1-l3-s3-goal-predict-add-zero",
      type: "goal-predict",
      title: "پیش‌بینی هدف پس از rw [Nat.add_zero]",
      prompt:
        "اگر روی هدف `⊢ (a + 0) + b = a + b` دستور `rw [Nat.add_zero]` را اجرا کنیم، هدف جدید چیست؟",
      proofTitle: "تمرین ۲: بازنویسی درون زیرعبارت",
      appliedTactic: "rw [Nat.add_zero]",
      initialProofState: {
        hypotheses: [{ name: "a b", type: "Nat" }],
        goal: "(a + 0) + b = a + b",
        codeLines: [
          "theorem add_zero_inner (a b : Nat) : (a + 0) + b = a + b := by",
          "  rw [Nat.add_zero]",
        ],
        activeLine: 2,
      },
      nextProofState: {
        hypotheses: [{ name: "a b", type: "Nat" }],
        goal: "a + b = a + b",
        codeLines: [
          "theorem add_zero_inner (a b : Nat) : (a + 0) + b = a + b := by",
          "  rw [Nat.add_zero]",
        ],
        activeLine: 2,
        accomplished: true,
      },
      options: [
        {
          id: "goal-ab-eq-ab",
          label: "⊢ a + b = a + b",
          feedbackFa:
            "دقیقاً؛ `Nat.add_zero` زیرعبارت `a + 0` را به `a` تبدیل می‌کند و دو طرف برابر می‌شوند.",
        },
        {
          id: "goal-0b-eq-ab",
          label: "⊢ 0 + b = a + b",
          feedbackFa:
            "لم `Nat.add_zero` صفر را حذف می‌کند و خود متغیر `a` را نگه می‌دارد.",
        },
        {
          id: "goal-a-eq-a",
          label: "⊢ a = a",
          feedbackFa:
            "بازنویسی فقط روی الگوی `a + 0` اثر می‌گذارد و بخش `+ b` را حذف نمی‌کند.",
        },
      ],
      correctOptionId: "goal-ab-eq-ab",
      hint: "`Nat.add_zero` فقط بخش `(a + 0)` را به `a` تغییر می‌دهد.",
    },
    {
      id: "u1-l3-s4-fill-blank-chain-lemmas",
      type: "fill-blank",
      title: "ترکیب دو لم در یک دستور rw",
      prompt:
        "در `rw [...]` می‌توان چند لم را پشت‌سرهم نوشت. پس از `Nat.zero_add`، لم دوم را برای بستن `0 + n = n + 0` انتخاب کنید.",
      proofTitle: "تمرین ۳: ساده‌سازی دو طرف تساوی",
      templatePrefix: "rw [Nat.zero_add, ",
      templateSuffix: "]",
      initialProofState: {
        hypotheses: [{ name: "n", type: "Nat" }],
        goal: "0 + n = n + 0",
        codeLines: [
          "theorem zero_add_eq_add_zero (n : Nat) : 0 + n = n + 0 := by",
          "  rw [Nat.zero_add, ___]",
        ],
        activeLine: 2,
      },
      nextProofState: {
        hypotheses: [{ name: "n", type: "Nat" }],
        goal: "n = n",
        codeLines: [
          "theorem zero_add_eq_add_zero (n : Nat) : 0 + n = n + 0 := by",
          "  rw [Nat.zero_add, Nat.add_zero]",
        ],
        activeLine: 2,
        accomplished: true,
      },
      options: [
        {
          id: "tok-add-zero",
          label: "Nat.add_zero",
          feedbackFa:
            "آفرین؛ `Nat.zero_add` سمت چپ و `Nat.add_zero` سمت راست را به `n` تبدیل کرده و اثبات را کامل می‌کنند.",
        },
        {
          id: "tok-zero-add",
          label: "Nat.zero_add",
          feedbackFa:
            "پس از اولین بازنویسی دیگر الگوی `0 + n` وجود ندارد؛ سمت راست به‌شکل `n + 0` است.",
        },
        {
          id: "tok-rfl",
          label: "rfl",
          feedbackFa:
            "`rfl` یک تاکتیک مستقل است و نمی‌توان آن را داخل فهرست لم‌های `rw [...]` نوشت.",
        },
        {
          id: "tok-n",
          label: "n",
          feedbackFa:
            "`n` یک متغیر از نوع `Nat` است، نه یک لمِ تساوی برای بازنویسی.",
        },
      ],
      correctOptionId: "tok-add-zero",
      hint: "سمت راست تساوی به‌شکل `n + 0` است؛ کدام لم این الگو را ساده می‌کند؟",
    },
  ],
});

