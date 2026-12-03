import { validateLesson } from "@/engine/schema";

export const unit1Lesson2 = validateLesson({
  id: "u1-l2",
  slug: "intro-and-exact",
  unitId: "unit-1",
  title: "فرض‌ها و استلزام",
  shortTitle: "فرض‌ها و استلزام",
  summary: "ورود فرض‌ها به محیط اثبات و استفادهٔ مستقیم از آن‌ها.",
  order: 2,
  xpReward: 25,
  steps: [
    {
      id: "u1-l2-s1-concept-intro",
      type: "concept",
      title: "ورود فرض در استلزام: تاکتیک intro",
      prompt:
        "وقتی هدف به‌شکل استلزام `P → Q` باشد، تاکتیک `intro h` گزارهٔ `P` را به‌عنوان فرض وارد می‌کند.",
      body: [
        "با اجرای `intro h`، فرض `h : P` به فهرست فرض‌ها افزوده می‌شود و هدف جدید تنها بخش دوم استلزام یعنی `Q` خواهد بود.",
      ],
      proofTitle: "نمونهٔ کاربرد intro و exact",
      proofState: {
        hypotheses: [
          { name: "P", type: "Prop" },
          { name: "h", type: "P" },
        ],
        goal: "P",
        codeLines: [
          "theorem id_prop (P : Prop) : P → P := by",
          "  intro h",
          "  exact h",
        ],
        activeLine: 2,
      },
      takeaway:
        "برای شکستن هدفِ استلزامی `P → Q`، ابتدا با `intro h` فرض را وارد کنید.",
    },
    {
      id: "u1-l2-s2-goal-predict-intro",
      type: "goal-predict",
      title: "پیش‌بینی هدف پس از intro hp",
      prompt:
        "هدف فعلی `P → Q → P` است. پس از اجرای یک بار `intro hp`، هدف جدید کدام خواهد بود؟",
      proofTitle: "تمرین ۱: استلزام تودرتو",
      appliedTactic: "intro hp",
      initialProofState: {
        hypotheses: [{ name: "P Q", type: "Prop" }],
        goal: "P → Q → P",
        codeLines: [
          "theorem const_prop (P Q : Prop) : P → Q → P := by",
          "  intro hp",
        ],
        activeLine: 2,
      },
      nextProofState: {
        hypotheses: [
          { name: "P Q", type: "Prop" },
          { name: "hp", type: "P" },
        ],
        goal: "Q → P",
        codeLines: [
          "theorem const_prop (P Q : Prop) : P → Q → P := by",
          "  intro hp",
        ],
        activeLine: 2,
      },
      options: [
        {
          id: "goal-q-imp-p",
          label: "⊢ Q → P",
          feedbackFa:
            "درست است؛ `intro hp` فرض `hp : P` را وارد می‌کند و باقی استلزام یعنی `Q → P` هدف جدید می‌شود.",
        },
        {
          id: "goal-p-only",
          label: "⊢ P",
          feedbackFa:
            "اجرای یک بار `intro hp` فقط فرض اول (`P`) را وارد می‌کند و فرض `Q` هنوز باقی است.",
        },
        {
          id: "goal-p-imp-q",
          label: "⊢ P → Q",
          feedbackFa:
            "جهت استلزام تغییری نمی‌کند؛ پس از برداشتن `P` از ابتدا، عبارت `Q → P` باقی می‌ماند.",
        },
      ],
      correctOptionId: "goal-q-imp-p",
      hint: "استلزام در Lean 4 از راست پرانتزگذاری می‌شود: `P → (Q → P)`.",
    },
    {
      id: "u1-l2-s3-tactic-select-exact",
      type: "tactic-select",
      title: "بستن هدف با فرض دقیق: exact",
      prompt:
        "اکنون هر دو فرض `hp : P` و `hq : Q` در اختیار ماست و هدف `⊢ P` است. کدام تاکتیک اثبات را کامل می‌کند؟",
      proofTitle: "تمرین ۲: انتخاب فرض منطبق با هدف",
      initialProofState: {
        hypotheses: [
          { name: "P Q", type: "Prop" },
          { name: "hp", type: "P" },
          { name: "hq", type: "Q" },
        ],
        goal: "P",
        codeLines: [
          "theorem const_prop (P Q : Prop) : P → Q → P := by",
          "  intro hp hq",
          "  sorry",
        ],
        activeLine: 3,
      },
      nextProofState: {
        hypotheses: [
          { name: "P Q", type: "Prop" },
          { name: "hp", type: "P" },
          { name: "hq", type: "Q" },
        ],
        goal: "P",
        codeLines: [
          "theorem const_prop (P Q : Prop) : P → Q → P := by",
          "  intro hp hq",
          "  exact hp",
        ],
        activeLine: 3,
        accomplished: true,
      },
      options: [
        {
          id: "opt-exact-hp",
          label: "exact hp",
          feedbackFa:
            "درست است؛ فرض `hp` دقیقاً گواهی برای `P` است و هدف را می‌بندد.",
        },
        {
          id: "opt-exact-hq",
          label: "exact hq",
          feedbackFa:
            "نوع فرض `hq` برابر `Q` است، در حالی که هدف فعلی `P` است.",
        },
        {
          id: "opt-rfl",
          label: "rfl",
          feedbackFa:
            "`rfl` تنها برای تساوی (`=`) کار می‌کند و گزارهٔ کلی `P` را ثابت نمی‌کند.",
        },
      ],
      correctOptionId: "opt-exact-hp",
      hint: "ببینید کدام فرض دقیقاً هم‌نوع با هدف `⊢ P` است.",
    },
    {
      id: "u1-l2-s4-fill-blank-apply",
      type: "fill-blank",
      title: "استفاده از فرض استلزام با exact",
      prompt:
        "فرض `h : P → Q` مانند تابعی است که با گرفتن `hp : P`، گزارهٔ `Q` را می‌سازد. جای خالی را کامل کنید.",
      proofTitle: "تمرین ۳: اعمال استلزام روی فرض",
      templatePrefix: "exact ",
      templateSuffix: "",
      initialProofState: {
        hypotheses: [
          { name: "P Q", type: "Prop" },
          { name: "h", type: "P → Q" },
          { name: "hp", type: "P" },
        ],
        goal: "Q",
        codeLines: [
          "theorem apply_imp (P Q : Prop) (h : P → Q) (hp : P) : Q := by",
          "  exact ___",
        ],
        activeLine: 2,
      },
      nextProofState: {
        hypotheses: [
          { name: "P Q", type: "Prop" },
          { name: "h", type: "P → Q" },
          { name: "hp", type: "P" },
        ],
        goal: "Q",
        codeLines: [
          "theorem apply_imp (P Q : Prop) (h : P → Q) (hp : P) : Q := by",
          "  exact h hp",
        ],
        activeLine: 2,
        accomplished: true,
      },
      options: [
        {
          id: "tok-h-hp",
          label: "h hp",
          feedbackFa:
            "عالی است؛ اعمال تابعِ استلزام `h` روی `hp` دقیقاً گواهی از نوع `Q` تولید می‌کند.",
        },
        {
          id: "tok-h",
          label: "h",
          feedbackFa:
            "نوع `h` برابر `P → Q` است؛ برای رسیدن به `Q` باید ورودی `hp` را به آن بدهیم.",
        },
        {
          id: "tok-hp",
          label: "hp",
          feedbackFa:
            "نوع `hp` برابر `P` است و مستقیماً با هدف `Q` تطابق ندارد.",
        },
        {
          id: "tok-hp-h",
          label: "hp h",
          feedbackFa:
            "`hp` یک تابع نیست؛ ابتدا باید تابع `h : P → Q` و سپس ورودی آن `hp` نوشته شود.",
        },
      ],
      correctOptionId: "tok-h-hp",
      hint: "در Lean 4 اعمال تابع `f` بر ورودی `x` به‌شکل `f x` نوشته می‌شود.",
    },
  ],
});

