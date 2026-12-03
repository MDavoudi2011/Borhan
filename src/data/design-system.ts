import type { CalloutTone } from "@/components/ui/callout";
import type { ProofLine, ProofStatePreview } from "@/components/ui/proof-block";

export interface ColorSwatchItem {
  readonly id: string;
  readonly nameFa: string;
  readonly token: string;
  readonly usageFa: string;
  readonly swatchClassName: string;
  readonly sampleTextClassName?: string;
}

export interface ColorSwatchGroup {
  readonly id: string;
  readonly titleFa: string;
  readonly descriptionFa: string;
  readonly items: readonly ColorSwatchItem[];
}

export interface TypographySpecimen {
  readonly id: string;
  readonly roleFa: string;
  readonly specLtr: string;
  readonly sampleFa: string;
  readonly className: string;
}

export interface CalloutSpecimen {
  readonly id: string;
  readonly tone: CalloutTone;
  readonly title: string;
  readonly body: string;
  readonly codeSnippet?: string;
}

export interface TacticChipSpecimen {
  readonly id: string;
  readonly tactic: string;
  readonly noteFa: string;
  readonly defaultSelected?: boolean;
  readonly disabled?: boolean;
}

export interface ProofBlockSpecimen {
  readonly id: string;
  readonly titleFa: string;
  readonly lines: readonly ProofLine[];
  readonly proofState: ProofStatePreview;
}

export const DESIGN_SYSTEM_HEADER = {
  brandFa: "برهان",
  brandLtr: "Borhan Design System",
  titleFa: "سامانهٔ طراحی و راهنمای زندهٔ بصری",
  subtitleFa:
    "الگوهای رنگ، تایپوگرافی فارسی و تک‌عرض، اجزای پایه و نمایشگرهای اثبات Lean 4 برای بررسی در نمایشگرهای رومیزی و موبایل.",
} as const;

export const COLOR_GROUPS: readonly ColorSwatchGroup[] = [
  {
    id: "surfaces",
    titleFa: "۶۰٪ — سطوح شفاف و لایه‌ها",
    descriptionFa:
      "بوم روشن و شفاف چینی-سفید برای مطالعهٔ طولانی و تفکیک واضح میان متن فارسی و ناحیهٔ کد.",
    items: [
      {
        id: "background",
        nameFa: "بوم اصلی صفحه",
        token: "--background",
        usageFa: "پس‌زمینهٔ پایه در سراسر پلتفرم",
        swatchClassName: "bg-background border border-border",
      },
      {
        id: "card",
        nameFa: "سطح برگه و کارت",
        token: "--card",
        usageFa: "کارت‌های اثبات، پنل‌ها و ورودی‌ها",
        swatchClassName: "bg-card border border-border",
      },
      {
        id: "secondary",
        nameFa: "سطح ثانویه و خنثی",
        token: "--secondary / --muted",
        usageFa: "ناحیه‌های کم‌تأکید و حالت‌های غیرفعال",
        swatchClassName: "bg-secondary border border-border",
      },
      {
        id: "surface-code",
        nameFa: "بوم کد Lean 4",
        token: "--surface-code",
        usageFa: "تفکیک بصری کد چپ‌به‌راست از متن فارسی",
        swatchClassName: "bg-surface-code border border-border",
      },
    ],
  },
  {
    id: "ink-borders",
    titleFa: "۳۰٪ — مرکب تایپوگرافی و خطوط ساختاری",
    descriptionFa:
      "کنتراست بالا برای خوانایی دقیق حروف فارسی و مرزبندی ۱ پیکسلی بدون تکیه بر سایه‌های سنگین.",
    items: [
      {
        id: "foreground",
        nameFa: "مرکب اصلی متن",
        token: "--foreground",
        usageFa: "تیترها، متن اصلی و گزاره‌های ریاضی",
        swatchClassName: "bg-foreground",
      },
      {
        id: "muted-foreground",
        nameFa: "مرکب ثانویه",
        token: "--muted-foreground",
        usageFa: "توضیحات کمکی، برچسب‌ها و متادیتا",
        swatchClassName: "bg-muted-foreground",
      },
      {
        id: "border",
        nameFa: "خطوط ساختاری",
        token: "--border",
        usageFa: "مرز ۱ پیکسلی کارت‌ها و جداکننده‌ها",
        swatchClassName: "bg-border",
      },
      {
        id: "input",
        nameFa: "مرز کنترل‌های تعاملی",
        token: "--input",
        usageFa: "حاشیهٔ فیلدهای ورودی و دکمه‌های حاشیه‌دار",
        swatchClassName: "bg-input",
      },
    ],
  },
  {
    id: "brand-accent",
    titleFa: "۱۰٪ — رنگ شاخص برند (لاجوردی برهان)",
    descriptionFa:
      "یک رنگ تأکید هدفمند و علمی برای اقدام‌های اصلی، پیشرفت و حالت انتخاب‌شده.",
    items: [
      {
        id: "primary",
        nameFa: "لاجوردی اصلی",
        token: "--primary",
        usageFa: "دکمه‌های اصلی، نوار پیشرفت و تأکید فعال",
        swatchClassName: "bg-primary",
      },
      {
        id: "primary-hover",
        nameFa: "لاجوردی در حالت هاور",
        token: "--primary-hover",
        usageFa: "بازخورد تعاملی روی اقدام‌های اصلی",
        swatchClassName: "bg-primary-hover",
      },
      {
        id: "accent",
        nameFa: "پس‌زمینهٔ انتخاب‌شده",
        token: "--accent",
        usageFa: "سطح نرم برای چیپ‌های انتخاب‌شده و تمرکز",
        swatchClassName: "bg-accent border border-primary/25",
      },
      {
        id: "ring",
        nameFa: "حلقهٔ فوکوس صفحه‌کلید",
        token: "--ring",
        usageFa: "دسترس‌پذیری و ناوبری با کیبورد",
        swatchClassName: "bg-ring",
      },
    ],
  },
  {
    id: "semantic-states",
    titleFa: "حالت‌های معنایی بررسی اثبات",
    descriptionFa:
      "طیف‌های کنترل‌شده و با کنتراست بالا برای بازخورد تأیید قضیه، خطای تاکتیک و راهنمای گام بعدی.",
    items: [
      {
        id: "success",
        nameFa: "اثبات تأییدشده",
        token: "--success",
        usageFa: "تکمیل اهداف و تأیید صوری در Lean 4",
        swatchClassName: "bg-success",
      },
      {
        id: "success-surface",
        nameFa: "سطح کادر تأیید",
        token: "--success-surface",
        usageFa: "پس‌زمینه و مرز پیام‌های موفقیت اثبات",
        swatchClassName: "bg-success-surface border border-success-border",
      },
      {
        id: "destructive",
        nameFa: "خطای تاکتیک",
        token: "--destructive",
        usageFa: "عدم تطابق نوع یا خطای اجرای تاکتیک",
        swatchClassName: "bg-destructive",
      },
      {
        id: "hint",
        nameFa: "راهنما و تمرکز هدف",
        token: "--hint",
        usageFa: "نکتهٔ آموزشی و هدایت غیرمزاحم",
        swatchClassName: "bg-hint",
      },
    ],
  },
  {
    id: "lean-syntax",
    titleFa: "توکن‌های نحو صوری Lean 4",
    descriptionFa:
      "کنتراست تفکیک‌شده روی بوم کد برای تشخیص سریع کلیدواژه‌ها، نوع‌ها، نمادهای منطقی و یادداشت‌ها.",
    items: [
      {
        id: "code-keyword",
        nameFa: "کلیدواژه‌ها و تاکتیک‌ها",
        token: "--code-keyword",
        usageFa: "کلیدواژه‌های theorem، by، intro، rw و exact",
        swatchClassName: "bg-code-keyword",
      },
      {
        id: "code-type",
        nameFa: "نوع‌ها و جهان‌ها",
        token: "--code-type",
        usageFa: "نوع‌های صوری مانند Nat، Prop و Type",
        swatchClassName: "bg-code-type",
      },
      {
        id: "code-symbol",
        nameFa: "نمادهای منطقی",
        token: "--code-symbol",
        usageFa: "عملگرهای ⊢، ∀، →، = و :=",
        swatchClassName: "bg-code-symbol",
      },
      {
        id: "code-comment",
        nameFa: "توضیحات کد",
        token: "--code-comment",
        usageFa: "یادداشت‌های تک‌خطی و جداکنندهٔ فرض‌ها",
        swatchClassName: "bg-code-comment",
      },
    ],
  },
];

export const TYPOGRAPHY_SPECIMENS: readonly TypographySpecimen[] = [
  {
    id: "h1",
    roleFa: "تیتر اصلی (H1)",
    specLtr: "Vazirmatn / 28–36px / 700 / lh 1.35",
    sampleFa: "اثبات قضایای اعداد طبیعی با دقت صوری",
    className: "text-[1.75rem] leading-[1.35] font-bold sm:text-4xl",
  },
  {
    id: "h2",
    roleFa: "تیتر بخش (H2)",
    specLtr: "Vazirmatn / 22–26px / 700 / lh 1.45",
    sampleFa: "بازنویسی عبارت‌ها با تاکتیک‌های پایه",
    className: "text-[1.375rem] leading-[1.45] font-bold sm:text-[1.625rem]",
  },
  {
    id: "h3",
    roleFa: "زیرتیتر (H3)",
    specLtr: "Vazirmatn / 17–19px / 600 / lh 1.5",
    sampleFa: "ساختار فرض‌ها و هدف جاری در محیط اثبات",
    className: "text-[1.0625rem] leading-[1.5] font-semibold sm:text-[1.1875rem]",
  },
  {
    id: "body",
    roleFa: "متن بدنه (Body)",
    specLtr: "Vazirmatn / 15–16px / 400 / lh 1.85 / max 65ch",
    sampleFa:
      "در اثبات تعاملی، هر تاکتیک وضعیت هدف را به زیرمسئله‌های ساده‌تر تبدیل می‌کند تا زمانی که هیچ هدف باز باقی نماند و درستی قضیه به‌طور کامل توسط هستهٔ Lean 4 بررسی شود.",
    className: "max-w-[65ch] text-[0.9375rem] leading-[1.85] sm:text-base",
  },
  {
    id: "body-sm",
    roleFa: "متن کوچک (Body Small)",
    specLtr: "Vazirmatn / 14px / 400 / lh 1.75",
    sampleFa:
      "پیش از اعمال تاکتیک نهایی، نام متغیرها و نوع فرض‌ها را در کادر وضعیت مرور کنید.",
    className: "max-w-[65ch] text-sm leading-[1.75] text-muted-foreground",
  },
  {
    id: "caption",
    roleFa: "توضیح و متادیتا (Caption)",
    specLtr: "Vazirmatn / 12px / 500 / lh 1.6",
    sampleFa: "گام ۳ از ۵، سازگار با استاندارد Lean 4",
    className: "text-xs leading-[1.6] font-medium text-muted-foreground",
  },
];

export const CALLOUT_SPECIMENS: readonly CalloutSpecimen[] = [
  {
    id: "verified",
    tone: "verified",
    title: "اثبات تأیید شد",
    body: "تمامی زیرهدف‌ها بسته شدند و قضیه با موفقیت توسط هستهٔ بررسی نوع پذیرفته شد.",
  },
  {
    id: "error",
    tone: "error",
    title: "تاکتیک با هدف جاری تطابق ندارد",
    body: "فرض انتخاب‌شده هم‌نوع با گزارهٔ هدف نیست؛ پیش از بستن هدف، سمت چپ تساوی را بازنویسی کنید.",
    codeSnippet: "tactic 'exact' failed: type mismatch\n  h : a = b\nhas type a = b but is expected to have type a + 0 = b",
  },
  {
    id: "hint",
    tone: "hint",
    title: "راهنمای هدف",
    body: "برای حذف جمع با صفر در سمت چپ تساوی، می‌توانید از تاکتیک بازنویسی همراه با لم استاندارد اعداد طبیعی استفاده کنید.",
    codeSnippet: "rw [Nat.add_zero]",
  },
];

export const TACTIC_CHIP_SPECIMENS: readonly TacticChipSpecimen[] = [
  {
    id: "intro",
    tactic: "intro a b h",
    noteFa: "معرفی متغیرها و فرض به محیط اثبات",
    defaultSelected: true,
  },
  {
    id: "rw-add-zero",
    tactic: "rw [Nat.add_zero]",
    noteFa: "بازنویسی جمع با صفر در هدف",
    defaultSelected: false,
  },
  {
    id: "exact",
    tactic: "exact h",
    noteFa: "بستن مستقیم هدف با فرض h",
    defaultSelected: false,
  },
  {
    id: "rfl",
    tactic: "rfl",
    noteFa: "اثبات تساوی بدیهی با بازتاب",
    defaultSelected: false,
  },
  {
    id: "omega",
    tactic: "omega",
    noteFa: "غیرفعال در این سطح نمونه",
    disabled: true,
  },
];

export const PROOF_BLOCK_SPECIMENS: readonly ProofBlockSpecimen[] = [
  {
    id: "add-zero-eq",
    titleFa: "قضیهٔ نمونه: هم‌ارزی جمع با صفر",
    lines: [
      {
        lineNumber: 1,
        tokens: [
          { text: "theorem ", kind: "keyword" },
          { text: "add_zero_of_eq " },
          { text: "(a b : " },
          { text: "Nat", kind: "type" },
          { text: ") (h : a " },
          { text: "=", kind: "symbol" },
          { text: " b) : a " },
          { text: "+", kind: "symbol" },
          { text: " 0 " },
          { text: "=", kind: "symbol" },
          { text: " b " },
          { text: ":=", kind: "symbol" },
          { text: " by", kind: "keyword" },
        ],
      },
      {
        lineNumber: 2,
        highlighted: true,
        tokens: [
          { text: "  rw ", kind: "keyword" },
          { text: "[Nat.add_zero]" },
          { text: "  -- simplify a + 0 to a", kind: "comment" },
        ],
      },
      {
        lineNumber: 3,
        tokens: [
          { text: "  exact ", kind: "keyword" },
          { text: "h" },
        ],
      },
    ],
    proofState: {
      hypotheses: [
        { name: "a b", expression: "Nat" },
        { name: "h", expression: "a = b" },
      ],
      goal: "a + 0 = b",
    },
  },
  {
    id: "forall-implication",
    titleFa: "نمونهٔ سور عمومی و پیمایش افقی ایمن در موبایل",
    lines: [
      {
        lineNumber: 1,
        tokens: [
          { text: "example ", kind: "keyword" },
          { text: ": " },
          { text: "∀ ", kind: "symbol" },
          { text: "(P Q : " },
          { text: "Prop", kind: "type" },
          { text: "), (P " },
          { text: "→", kind: "symbol" },
          { text: " Q) " },
          { text: "→", kind: "symbol" },
          { text: " P " },
          { text: "→", kind: "symbol" },
          { text: " Q " },
          { text: ":=", kind: "symbol" },
          { text: " by", kind: "keyword" },
        ],
      },
      {
        lineNumber: 2,
        tokens: [
          { text: "  intro ", kind: "keyword" },
          { text: "P Q hpq hp" },
        ],
      },
      {
        lineNumber: 3,
        highlighted: true,
        tokens: [
          { text: "  exact ", kind: "keyword" },
          { text: "hpq hp" },
        ],
      },
    ],
    proofState: {
      hypotheses: [
        { name: "P Q", expression: "Prop" },
        { name: "hpq", expression: "P → Q" },
        { name: "hp", expression: "P" },
      ],
      goal: "Q",
      accomplished: true,
    },
  },
];
