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
  pageDescription: "پروفایل خود را کامل کنید و سطح شروع یادگیری اثبات صوری را انتخاب کنید.",
  stepPrefix: "مرحله",
  stepOf: "از",
  backLabel: "بازگشت",
  profile: {
    welcomeHeading: "به برهان خوش آمدید",
    welcomeSubtitle:
      "در چند گام کوتاه پروفایل خود را تنظیم کنید تا مسیر یادگیری دقیقاً متناسب با سطح شما چیده شود.",
    avatarLabel: "تصویر پروفایل",
    optionalBadge: "اختیاری",
    uploadAvatar: "انتخاب تصویر",
    changeAvatar: "تغییر تصویر",
    avatarHint: "فرمت‌های JPG، PNG یا WebP تا حداکثر ۲ مگابایت",
    nameLabel: "نام نمایشی",
    namePlaceholder: "مثلاً: سارا محمدی",
    nameHint: "این نام در پروفایل و جدول رتبه‌بندی نمایش داده می‌شود (حداقل ۲ کاراکتر).",
    continueCta: "ادامه",
  },
  level: {
    heading: "آشنایی شما با Lean 4 و اثبات صوری در چه حدی است؟",
    subtitle:
      "بر اساس انتخابتان، یک پرسش کوتاه می‌پرسیم تا مستقیم از سطح مناسب خودتان شروع کنید.",
    levelPrefix: "سطح",
    startFromZeroCta: "شروع یادگیری از صفر",
    continueToQuizCta: "ادامه به پرسش کوتاه",
    savingLabel: "در حال آماده‌سازی مسیر...",
  },
  placement: {
    badge: "تعیین‌سطح کوتاه",
    chooseOptionLabel: "گزینهٔ درست را انتخاب کنید",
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
    description: "تا حالا با Lean 4 کار نکرده‌ام و می‌خواهم از صفر شروع کنم.",
    targetLessonSlug: null,
    fallbackLessonSlug: null,
    fallbackSkillLevel: 1,
  },
  {
    id: 2,
    title: "آشنا با مبانی و rfl / exact",
    description: "خواندن گزاره‌ها و بستن تساوی‌های ساده را بلدم.",
    targetLessonSlug: "rewriting-rw",
    fallbackLessonSlug: null,
    fallbackSkillLevel: 1,
  },
  {
    id: 3,
    title: "مسلط به بازنویسی (rw و لم‌ها)",
    description: "با rw، بازنویسی معکوس (←) و لم‌های Nat راحت کار می‌کنم.",
    targetLessonSlug: "implication-intro",
    fallbackLessonSlug: "rewriting-rw",
    fallbackSkillLevel: 2,
  },
  {
    id: 4,
    title: "آشنا با منطق گزاره‌ای (intro و apply)",
    description: "استلزام (→) و سور عمومی (∀) را در Lean 4 می‌نویسم.",
    targetLessonSlug: "conjunction-and",
    fallbackLessonSlug: "implication-intro",
    fallbackSkillLevel: 3,
  },
  {
    id: 5,
    title: "مسلط به فصل ۱ و ۲",
    description: "بر تساوی، بازنویسی و منطق گزاره‌ای (∧، ∨، ∀) مسلط هستم.",
    targetLessonSlug: "disjunction-or-capstone",
    fallbackLessonSlug: "conjunction-and",
    fallbackSkillLevel: 4,
  },
];

export const PLACEMENT_QUESTIONS: Readonly<
  Record<Exclude<SkillLevelId, 1>, PlacementQuestion>
> = {
  2: {
    levelId: 2,
    title: "تشخیص تفاوت rfl و exact",
    prompt:
      "در وضعیت زیر فرض `h : a = b` داریم و هدف `⊢ a = b` است. کدام تاکتیک هدف را بدون خطا می‌بندد؟",
    proofTitle: "بررسی سطح ۲",
    proofState: {
      hypotheses: [
        { name: "a b", type: "Nat" },
        { name: "h", type: "a = b" },
      ],
      goal: "a = b",
      codeLines: [
        "theorem check_l2 (a b : Nat) (h : a = b) : a = b := by",
        "  sorry",
      ],
      activeLine: 2,
    },
    options: [
      {
        id: "l2-exact",
        label: "exact h",
        feedbackFa:
          "دقیقاً؛ `rfl` به فرض‌ها نگاه نمی‌کند و چون $a$ و $b$ دو متغیر متفاوت‌اند، باید فرض `h` را با `exact h` تحویل داد.",
      },
      {
        id: "l2-rfl",
        label: "rfl",
        feedbackFa:
          "`rfl` فقط تساوی‌های تعریفی مثل $a = a$ را می‌بندد و از فرض `h : a = b` استفاده نمی‌کند؛ پاسخ درست `exact h` است.",
      },
      {
        id: "l2-symm",
        label: "symm",
        feedbackFa:
          "`symm` تنها جهت هدف را به `b = a` برعکس می‌کند و آن را نمی‌بندد؛ پاسخ درست `exact h` است.",
      },
    ],
    correctOptionId: "l2-exact",
  },
  3: {
    levelId: 3,
    title: "بازنویسی معکوس و لم‌های اعداد طبیعی",
    prompt:
      "با فرض `h : b = a` و هدف `⊢ a + 0 = b`، کدام دستور تساوی را در یک گام می‌بندد؟",
    proofTitle: "بررسی سطح ۳",
    proofState: {
      hypotheses: [
        { name: "a b", type: "Nat" },
        { name: "h", type: "b = a" },
      ],
      goal: "a + 0 = b",
      codeLines: [
        "theorem check_l3 (a b : Nat) (h : b = a) : a + 0 = b := by",
        "  sorry",
      ],
      activeLine: 2,
    },
    options: [
      {
        id: "l3-rev",
        label: "rw [Nat.add_zero, ← h]",
        feedbackFa:
          "عالی؛ `Nat.add_zero` عبارت $a + 0$ را به $a$ ساده می‌کند و `← h` مقدار $a$ را به $b$ تبدیل و هدف را می‌بندد.",
      },
      {
        id: "l3-zero-add",
        label: "rw [Nat.zero_add, h]",
        feedbackFa:
          "صفر در سمت راست ($a + 0$) است، پس باید از `Nat.add_zero` استفاده کرد؛ همچنین جهت `h : b = a` برای تبدیل $a$ به $b$ نیازمند `← h` است.",
      },
      {
        id: "l3-rfl",
        label: "rfl",
        feedbackFa:
          "پس از ساده‌سازی $a + 0$ به $a$ هنوز هدف $a = b$ باقی می‌ماند که بدون `← h` بسته نمی‌شود.",
      },
    ],
    correctOptionId: "l3-rev",
  },
  4: {
    levelId: 4,
    title: "ورود فرض و اعمال استلزام",
    prompt:
      "در اثبات $(P \\to Q) \\to P \\to Q$ پس از اجرای `intro hpq hp`، کدام دستور هدف `⊢ Q` را می‌بندد؟",
    proofTitle: "بررسی سطح ۴",
    proofState: {
      hypotheses: [
        { name: "P Q", type: "Prop" },
        { name: "hpq", type: "P → Q" },
        { name: "hp", type: "P" },
      ],
      goal: "Q",
      codeLines: [
        "theorem check_l4 (P Q : Prop) : (P → Q) → P → Q := by",
        "  intro hpq hp",
        "  sorry",
      ],
      activeLine: 3,
    },
    options: [
      {
        id: "l4-exact-app",
        label: "exact hpq hp",
        feedbackFa:
          "درست است؛ اعمال استلزام `hpq : P → Q` روی فرض `hp : P` دقیقاً گواهی از نوع $Q$ تولید می‌کند.",
      },
      {
        id: "l4-wrong-order",
        label: "exact hp hpq",
        feedbackFa:
          "`hp` یک تابع نیست؛ برای اعمال استلزام باید ابتدا تابع (`hpq`) و سپس ورودی آن (`hp`) نوشته شود.",
      },
      {
        id: "l4-intro",
        label: "intro hq",
        feedbackFa:
          "هدف فعلی یک گزارهٔ ساده (`Q`) است نه استلزام، پس `intro` اینجا کاربرد ندارد؛ پاسخ درست `exact hpq hp` است.",
      },
    ],
    correctOptionId: "l4-exact-app",
  },
  5: {
    levelId: 5,
    title: "ترکیب عطف و فصل منطقی",
    prompt:
      "با فرض `h : P ∧ Q` و هدف `⊢ (Q ∨ R) ∧ P`، پس از باز کردن `h` با `rcases h with ⟨hp, hq⟩` و اجرای `constructor`، برای بستن زیرهدف اول (`⊢ Q ∨ R`) چه دستوری لازم است؟",
    proofTitle: "بررسی سطح ۵",
    proofState: {
      hypotheses: [
        { name: "P Q R", type: "Prop" },
        { name: "hp", type: "P" },
        { name: "hq", type: "Q" },
      ],
      goal: "Q ∨ R",
      codeLines: [
        "theorem check_l5 (P Q R : Prop) (h : P ∧ Q) : (Q ∨ R) ∧ P := by",
        "  rcases h with ⟨hp, hq⟩",
        "  constructor",
        "  sorry",
      ],
      activeLine: 4,
    },
    options: [
      {
        id: "l5-left",
        label: "left; exact hq",
        feedbackFa:
          "کاملاً درست؛ با `left` شاخهٔ $Q$ از $Q \\lor R$ انتخاب می‌شود و `exact hq` آن را می‌بندد.",
      },
      {
        id: "l5-right",
        label: "right; exact hq",
        feedbackFa:
          "`right` شاخهٔ $R$ را انتخاب می‌کند که فرضی برای آن نداریم؛ چون گواه `hq : Q` داریم باید `left; exact hq` نوشت.",
      },
      {
        id: "l5-constructor",
        label: "constructor; exact hq",
        feedbackFa:
          "`constructor` برای عطف (`∧`) است نه فصل (`∨`)؛ برای انتخاب شاخهٔ چپ فصل باید از `left` استفاده کرد.",
      },
    ],
    correctOptionId: "l5-left",
  },
};

