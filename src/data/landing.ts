export interface HeroAnimationFrame {
  readonly id: string;
  readonly stepOrder: number;
  readonly stepTitle: string;
  readonly codeLines: readonly string[];
  readonly activeLine: number;
  readonly goal: string;
  readonly verified: boolean;
}

export interface LeanComparisonRow {
  readonly id: string;
  readonly feature: string;
  readonly paper: boolean;
  readonly lean: boolean;
}

export interface ApplicationEditorialItem {
  readonly id: "mathlib" | "ai" | "verification" | "olympiad";
  readonly order: number;
  readonly title: string;
  readonly description: string;
}

export const LANDING_NAV = {
  brand: "برهان",
  links: [
    { href: "/#what-is-lean", label: "Lean 4 چیست؟" },
    { href: "/#applications", label: "کاربردها" },
    { href: "/#curriculum", label: "سرفصل‌ها" },
  ],
  authLabel: "ورود / ثبت‌نام",
  authHref: "/login",
  ctaLabel: "شروع یادگیری",
  ctaHref: "/learn",
} as const;

export const LANDING_HERO = {
  headlineLine1: "اثبات صوری ریاضی را",
  headlineLine2: "با Lean 4 یاد بگیرید",
  subtitle:
    "نخستین پلتفرم تعاملی فارسی برای یادگیری اثبات قضایا؛ هر گام استدلال را بنویسید و تأیید قطعی آن را زنده ببینید.",
  primaryCtaLabel: "شروع رایگان",
  primaryCtaHref: "/learn",
  secondaryCtaLabel: "ورود / ثبت‌نام",
  secondaryCtaHref: "/signup",
} as const;

export const HERO_PROOF_COPY = {
  goalLabel: "هدف فعلی",
  verifiedStatusLabel: "اثبات تأیید شد",
  verifiedKernelLabel: "هستهٔ Lean 4",
} as const;

export const HERO_ANIMATION_FRAMES: readonly HeroAnimationFrame[] = [
  {
    id: "step-define",
    stepOrder: 1,
    stepTitle: "تعریف گزاره",
    codeLines: [
      "example (h : x = y) :",
      "  x + 1 = y + 1 := by",
      "  sorry",
    ],
    activeLine: 2,
    goal: "x + 1 = y + 1",
    verified: false,
  },
  {
    id: "step-tactic",
    stepOrder: 2,
    stepTitle: "اعمال دستور rw [h]",
    codeLines: [
      "example (h : x = y) :",
      "  x + 1 = y + 1 := by",
      "  rw [h]",
    ],
    activeLine: 3,
    goal: "y + 1 = y + 1",
    verified: false,
  },
  {
    id: "step-verify",
    stepOrder: 3,
    stepTitle: "تأیید قطعی هستهٔ Lean 4",
    codeLines: [
      "example (h : x = y) :",
      "  x + 1 = y + 1 := by",
      "  rw [h]",
    ],
    activeLine: 3,
    goal: "y + 1 = y + 1",
    verified: true,
  },
];

export const WHAT_IS_LEAN_SECTION = {
  heading: "Lean 4 چیست؟",
  paragraphs: [
    "Lean 4 یک زبان برنامه‌نویسی تابعی و اثباتگر تعاملی قضایا است که درستی هر گام استدلال ریاضی را با هستهٔ منطقی خود بررسی می‌کند.",
    "از رسمی‌سازی ریاضیات مدرن در Mathlib تا درستی‌سنجی نرم‌افزار و پژوهش در کنار هوش مصنوعی، هیچ شکاف منطقی از آن عبور نمی‌کند.",
  ],
  featureColumnLabel: "ویژگی اثبات",
  paperColumnLabel: "کاغذ",
  leanColumnLabel: "Lean 4",
  rows: [
    {
      id: "kernel-check",
      feature: "تأیید ۱۰۰٪ قطعی درستی هر گام توسط هستهٔ ریاضی",
      paper: false,
      lean: true,
    },
    {
      id: "explicit-steps",
      feature: "شفافیت کامل فرض‌ها و جلوگیری از پرش‌های منطقی",
      paper: false,
      lean: true,
    },
    {
      id: "ai-safety",
      feature: "رد خودکار استدلال‌های نادرست و توهم هوش مصنوعی",
      paper: false,
      lean: true,
    },
    {
      id: "reusable",
      feature: "بازبینی سریع و استفادهٔ مجدد در پروژه‌های بزرگ",
      paper: false,
      lean: true,
    },
  ] satisfies readonly LeanComparisonRow[],
} as const;

export const APPLICATIONS_SECTION = {
  heading: "چرا Lean 4؟ کاربردها و مزایا",
  subtitle:
    "زبانی مشترک میان ریاضیات مدرن، مهندسی نرم‌افزار و هوش مصنوعی؛ هر جا که درستی قطعی اهمیت دارد.",
  items: [
    {
      id: "mathlib",
      order: 1,
      title: "رسمی‌سازی ریاضی و Mathlib",
      description:
        "مشارکت واقعی در کتابخانه‌های متن‌باز ریاضیات مدرن و ثبت ماندگار قضایا.",
    },
    {
      id: "ai",
      order: 2,
      title: "ریاضی بدون توهم در کنار هوش مصنوعی",
      description:
        "ایده‌پردازی سریع با AI و تأیید ۱۰۰٪ مکانیکی هر گام توسط هستهٔ Lean 4.",
    },
    {
      id: "verification",
      order: 3,
      title: "درستی‌سنجی الگوریتم و نرم‌افزار",
      description:
        "به‌کارگیری Type Theory برای حذف باگ‌های منطقی در الگوریتم‌ها و سیستم‌های حساس.",
    },
    {
      id: "olympiad",
      order: 4,
      title: "تسلط عمیق بر ساختار برهان",
      description:
        "تقویت استدلال دقیق و گام‌به‌گام برای المپیاد ریاضی و دروس پایهٔ دانشگاهی.",
    },
  ] satisfies readonly ApplicationEditorialItem[],
} as const;

export const CURRICULUM_PREVIEW_COPY = {
  heading: "سرفصل‌های آموزشی",
  enterRoadmapLabel: "مشاهدهٔ کامل مسیر یادگیری",
} as const;

export const CLOSING_CTA_COPY = {
  heading: "اولین قضیهٔ خود را همین امروز اثبات کنید",
  subtitle:
    "با درس اول رایگان شروع کنید و اولین اثبات خود را همین حالا بنویسید.",
  primaryLabel: "شروع رایگان",
  primaryHref: "/learn",
  secondaryLabel: "ثبت‌نام",
  secondaryHref: "/signup",
} as const;

export const LANDING_FOOTER_COPY = {
  copyrightPrefix: "© ۱۴۰۵",
  authorName: "محمد داودی",
  copyrightMiddle: "— تمامی حقوق برای پلتفرم",
  brandName: "برهان",
  copyrightSuffix: "محفوظ است.",
  links: [
    { href: "/learn", label: "مسیر یادگیری" },
    { href: "/#what-is-lean", label: "Lean 4 چیست؟" },
    { href: "/#applications", label: "کاربردها" },
    { href: "/login", label: "ورود / ثبت‌نام" },
  ],
} as const;
