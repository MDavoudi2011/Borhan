import type { ProofState, StepOption } from "@/engine/schema";

export type SkillLevelId = 1 | 2 | 3 | 4 | 5;

export interface OnboardingLevelOption {
  readonly id: SkillLevelId;
  readonly title: string;
  readonly description: string;
  readonly targetLessonSlug: string | null;
  readonly fallbackLessonSlug: string | null;
  readonly fallbackSkillLevel: SkillLevelId;
}

export interface PlacementQuestion {
  readonly levelId: Exclude<SkillLevelId, 1>;
  readonly title: string;
  readonly prompt: string;
  readonly proofTitle: string;
  readonly proofState: ProofState;
  readonly options: readonly StepOption[];
  readonly correctOptionId: string;
}

export const ONBOARDING_COPY = {
  pageTitle: "شروع و شخصی‌سازی مسیر | برهان",
  pageDescription:
    "پروفایل خود را کامل کنید و سطح شروع یادگیری اثبات صوری را انتخاب کنید.",
  backLabel: "بازگشت",
  profile: {
    welcomeHeading: "به برهان خوش آمدید",
    welcomeSubtitle:
      "پروفایل خود را تنظیم کنید تا مسیر یادگیری متناسب با سطح شما چیده شود.",
    uploadAvatar: "انتخاب تصویر پروفایل",
    changeAvatar: "تغییر تصویر پروفایل",
    nameLabel: "نام نمایشی",
    namePlaceholder: "مثلاً: سارا محمدی",
    nameValidationError: "نام نمایشی باید حداقل ۲ کاراکتر باشد.",
    continueCta: "ادامه",
  },
  level: {
    heading: "آشنایی شما با Lean 4 و اثبات صوری در چه حدی است؟",
    subtitle:
      "بر اساس انتخابتان، یک پرسش کوتاه می‌پرسیم تا مستقیم از فصل مناسب خودتان شروع کنید.",
    startFromZeroCta: "شروع یادگیری از صفر",
    continueToQuizCta: "ادامه به پرسش کوتاه",
    savingLabel: "در حال آماده‌سازی مسیر...",
  },
  placement: {
    checkCta: "بررسی پاسخ",
    passedTitle: "تعیین‌سطح با موفقیت تأیید شد",
    passedNotice:
      "درس‌های پیش از این نقطه نیز برای مرور در هر زمان باز هستند و بدون ثبت امتیاز اضافه در دسترس شما قرار دارند.",
    passedCta: "ورود به مسیر یادگیری",
    missedTitle: "پیشنهاد ما برای شروع مطمئن‌تر",
    missedNotice:
      "برای ساختن پایه‌ای محکم، مسیر شما را از یک گام پیش‌تر باز کردیم تا هیچ نکته‌ای از دست نرود.",
    missedCta: "شروع از مسیر پیشنهادی",
    savingLabel: "در حال ذخیرهٔ مسیر...",
  },
} as const;

export const ONBOARDING_LEVELS: readonly OnboardingLevelOption[] = [
  {
    id: 1,
    title: "تازه‌کارِ مطلق",
    description:
      "تا حالا با Lean 4 کار نکرده‌ام و می‌خواهم از فصل ۰ و صفرِ مطلق شروع کنم.",
    targetLessonSlug: null,
    fallbackLessonSlug: null,
    fallbackSkillLevel: 1,
  },
  {
    id: 2,
    title: "آشنا با تساوی و بازنویسی (فصل ۰ و ۱)",
    description:
      "با rfl، exact، بازنویسی (rw) و لم‌های پایهٔ اعداد طبیعی کار کرده‌ام.",
    targetLessonSlug: "implication-intro",
    fallbackLessonSlug: "rewriting-rw",
    fallbackSkillLevel: 1,
  },
  {
    id: 3,
    title: "مسلط به منطق گزاره‌ای و سور عمومی (تا فصل ۲)",
    description:
      "با intro، apply، سور عمومی (∀)، عطف (∧) و فصل (∨) اثبات می‌نویسم.",
    targetLessonSlug: "nat-structure-succ",
    fallbackLessonSlug: "implication-intro",
    fallbackSkillLevel: 2,
  },
  {
    id: 4,
    title: "مسلط به استقرای ریاضی روی Nat (تا فصل ۳)",
    description:
      "اثبات‌های استقرایی با induction و لم‌های بازگشتی جمع و ضرب را می‌نویسم.",
    targetLessonSlug: "negation-and-contradiction",
    fallbackLessonSlug: "nat-induction-intro",
    fallbackSkillLevel: 3,
  },
  {
    id: 5,
    title: "مسلط به استقرا و منطق کامل (تا فصل ۴)",
    description:
      "به نقیض (¬)، تحلیل حالت (rcases)، دوجهتی (↔) و سور وجودی (∃) مسلط هستم.",
    targetLessonSlug: "intermediate-have",
    fallbackLessonSlug: "biconditional-iff",
    fallbackSkillLevel: 4,
  },
];

export const PLACEMENT_QUESTIONS: Readonly<
  Record<Exclude<SkillLevelId, 1>, PlacementQuestion>
> = {
  2: {
    levelId: 2,
    title: "بازنویسی معکوس و لم‌های اعداد طبیعی",
    prompt:
      "با فرض `h : b = a` و هدف `⊢ a + 0 = b`، کدام دستور تساوی را در یک گام می‌بندد؟",
    proofTitle: "بررسی سطح ۲",
    proofState: {
      hypotheses: [
        { name: "a b", type: "Nat" },
        { name: "h", type: "b = a" },
      ],
      goal: "a + 0 = b",
      codeLines: [
        "theorem check_l2 (a b : Nat) (h : b = a) : a + 0 = b := by",
        "  sorry",
      ],
      activeLine: 2,
    },
    options: [
      {
        id: "l2-rev",
        label: "rw [Nat.add_zero, ← h]",
        feedbackFa:
          "عالی؛ `Nat.add_zero` عبارت $a + 0$ را به $a$ ساده می‌کند و `← h` مقدار $a$ را به $b$ تبدیل و هدف را می‌بندد.",
      },
      {
        id: "l2-zero-add",
        label: "rw [Nat.zero_add, h]",
        feedbackFa:
          "صفر در سمت راست ($a + 0$) است، پس باید از `Nat.add_zero` استفاده کرد؛ همچنین جهت `h : b = a` نیازمند `← h` است.",
      },
      {
        id: "l2-rfl",
        label: "rfl",
        feedbackFa:
          "پس از ساده‌سازی $a + 0$ به $a$ هنوز هدف $a = b$ باقی می‌ماند که بدون `← h` بسته نمی‌شود.",
      },
    ],
    correctOptionId: "l2-rev",
  },
  3: {
    levelId: 3,
    title: "ترکیب عطف و فصل منطقی",
    prompt:
      "با فرض `h : P ∧ Q` و هدف `⊢ (Q ∨ R) ∧ P`، پس از باز کردن `h` و اجرای `constructor`، برای بستن زیرهدف اول (`⊢ Q ∨ R`) چه دستوری لازم است؟",
    proofTitle: "بررسی سطح ۳",
    proofState: {
      hypotheses: [
        { name: "P Q R", type: "Prop" },
        { name: "hp", type: "P" },
        { name: "hq", type: "Q" },
      ],
      goal: "Q ∨ R",
      codeLines: [
        "theorem check_l3 (P Q R : Prop) (h : P ∧ Q) : (Q ∨ R) ∧ P := by",
        "  rcases h with ⟨hp, hq⟩",
        "  constructor",
        "  sorry",
      ],
      activeLine: 4,
    },
    options: [
      {
        id: "l3-left",
        label: "left; exact hq",
        feedbackFa:
          "کاملاً درست؛ با `left` شاخهٔ $Q$ از $Q \\lor R$ انتخاب می‌شود و `exact hq` آن را می‌بندد.",
      },
      {
        id: "l3-right",
        label: "right; exact hq",
        feedbackFa:
          "`right` شاخهٔ $R$ را انتخاب می‌کند که فرضی برای آن نداریم؛ چون گواه `hq : Q` داریم باید `left; exact hq` نوشت.",
      },
      {
        id: "l3-constructor",
        label: "constructor; exact hq",
        feedbackFa:
          "`constructor` برای عطف (`∧`) است نه فصل (`∨`)؛ برای انتخاب شاخهٔ چپ باید از `left` استفاده کرد.",
      },
    ],
    correctOptionId: "l3-left",
  },
  4: {
    levelId: 4,
    title: "گام استقرای ریاضی روی جمع",
    prompt:
      "در شاخهٔ استقرایی `| succ k ih =>` برای اثبات $0 + n = n$ با فرض `ih : 0 + k = k`، کدام دستور هدف `⊢ 0 + Nat.succ k = Nat.succ k` را می‌بندد؟",
    proofTitle: "بررسی سطح ۴",
    proofState: {
      hypotheses: [
        { name: "k", type: "Nat" },
        { name: "ih", type: "0 + k = k" },
      ],
      goal: "0 + Nat.succ k = Nat.succ k",
      codeLines: [
        "theorem check_l4 (n : Nat) : 0 + n = n := by",
        "  induction n with",
        "  | zero => rfl",
        "  | succ k ih =>",
        "    sorry",
      ],
      activeLine: 5,
    },
    options: [
      {
        id: "l4-ind-ok",
        label: "rw [Nat.add_succ, ih]",
        feedbackFa:
          "دقیقاً؛ `Nat.add_succ` عبارت را به `Nat.succ (0 + k) = Nat.succ k` تبدیل می‌کند و `ih` آن را می‌بندد.",
      },
      {
        id: "l4-rfl",
        label: "rfl",
        feedbackFa:
          "چون $0 + k$ به‌طور تعریفی برابر $k$ نیست، `rfl` بدون استفاده از فرض استقرای `ih` شکست می‌خورد.",
      },
      {
        id: "l4-succ-add",
        label: "rw [Nat.succ_add, ih]",
        feedbackFa:
          "`Nat.succ` در سمت راست جمع است (`0 + Nat.succ k`) نه سمت چپ، بنابراین `Nat.add_succ` درست است.",
      },
    ],
    correctOptionId: "l4-ind-ok",
  },
  5: {
    levelId: 5,
    title: "استخراج و تحویل شاهد در سور وجودی",
    prompt:
      "با فرض `h : ∃ n : Nat, n + 0 = 5`، پس از `rcases h with ⟨k, hk⟩` و `use k`، کدام ادامه هدف `⊢ k = 5` را به‌درستی می‌بندد؟",
    proofTitle: "بررسی سطح ۵",
    proofState: {
      hypotheses: [
        { name: "k", type: "Nat" },
        { name: "hk", type: "k + 0 = 5" },
      ],
      goal: "k = 5",
      codeLines: [
        "theorem check_l5 (h : ∃ n : Nat, n + 0 = 5) : ∃ m : Nat, m = 5 := by",
        "  rcases h with ⟨k, hk⟩",
        "  use k",
        "  sorry",
      ],
      activeLine: 4,
    },
    options: [
      {
        id: "l5-at-hk",
        label: "rw [Nat.add_zero] at hk; exact hk",
        feedbackFa:
          "عالی؛ `rw [Nat.add_zero] at hk` فرض را به `hk : k = 5` ساده می‌کند و `exact hk` هدف را می‌بندد.",
      },
      {
        id: "l5-use-5",
        label: "use 5; rfl",
        feedbackFa:
          "سور وجودی قبلاً با `use k` مصرف شده و هدف فعلی `k = 5` است نه یک سور `∃`.",
      },
      {
        id: "l5-rw-goal",
        label: "rw [Nat.add_zero]; exact hk",
        feedbackFa:
          "در هدف `k = 5` هیچ `+ 0` وجود ندارد؛ `+ 0` درون فرض `hk` است پس باید `at hk` بنویسید.",
      },
    ],
    correctOptionId: "l5-at-hk",
  },
};
