import type { PracticeDifficulty } from "@/lib/supabase/types";

export type DifficultyFilter = "all" | PracticeDifficulty;
export type CompletionFilter = "all" | "pending" | "completed";
export type ExerciseSort = "oldest" | "newest" | "easiest" | "hardest";

export const DIFFICULTY_LABELS: Record<PracticeDifficulty, string> = {
  easy: "مقدماتی",
  medium: "متوسط",
  hard: "چالشی",
  expert: "پیشرفته",
};

export const DIFFICULTY_ORDER: Record<PracticeDifficulty, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
  expert: 4,
};

export const PRACTICE_COPY = {
  daily: {
    badge: "چالش روز",
    completedBadge: "تکمیل شد",
    startCta: "شروع چالش روز",
    reviewCta: "حل مجدد",
    emptyTitle: "چالش روز امروز هنوز آماده نشده است",
    emptyDescription:
      "به‌زودی چالش جدید منتشر می‌شود؛ تا آن زمان از بانک تمرین‌ها استفاده کنید.",
    xpUnit: "امتیاز",
  },
  bank: {
    heading: "بانک تمرین‌ها",
    searchPlaceholder: "جست‌وجو در تمرین‌ها...",
    searchClearAria: "پاک کردن جست‌وجو",
    sortAriaLabel: "مرتب‌سازی تمرین‌ها",
    sortTitle: "مرتب‌سازی",
    difficultyTitle: "سطح دشواری",
    statusTitle: "وضعیت حل",
    activeFiltersTitle: "فیلترهای فعال",
    filtersButtonLabel: "فیلترها",
    filters: [
      { id: "all", label: "همه" },
      { id: "easy", label: "مقدماتی" },
      { id: "medium", label: "متوسط" },
      { id: "hard", label: "چالشی" },
      { id: "expert", label: "پیشرفته" },
    ] as readonly { readonly id: DifficultyFilter; readonly label: string }[],
    statusFilters: [
      { id: "all", label: "همه" },
      { id: "pending", label: "حل‌نشده" },
      { id: "completed", label: "حل‌شده" },
    ] as readonly { readonly id: CompletionFilter; readonly label: string }[],
    sorts: [
      { value: "newest", label: "جدیدترین" },
      { value: "oldest", label: "قدیمی‌ترین" },
      { value: "easiest", label: "ساده‌ترین" },
      { value: "hardest", label: "سخت‌ترین" },
    ] as readonly { readonly value: ExerciseSort; readonly label: string }[],
    emptyTitle: "تمرینی با این فیلتر پیدا نشد",
    emptyDescription: "عبارت جست‌وجو یا سطح دشواری را تغییر دهید.",
    clearFilters: "پاک کردن فیلترها",
    pickRandomCta: "یکی بردار!",
    pickRandomAria: "انتخاب تصادفی یک تمرین از نتایج فیلترشده",
  },
  workspace: {
    backAriaLabel: "بازگشت به بخش تمرین",
    backShortLabel: "بازگشت",
    resetLabel: "بازنشانی",
    runShortLabel: "بررسی",
    runLabel: "بررسی اثبات",
    runningLabel: "در حال بررسی...",
    engineKernelLabel: "هستهٔ رسمی",
    engineFallbackLabel: "موتور سریع داخلی",
    tabStatement: "صورت مسئله",
    tabEditor: "ویرایشگر کد",
    statementHeading: "صورت مسئله",
    statusHeading: "وضعیت اثبات",
    openGoalsPrefix: "هدف‌های باز",
    verifiedTitle: "اثبات تأیید شد",
    verifiedSub: "Goals accomplished",
    savingReward: "در حال ثبت امتیاز...",
    reviewCompleted: "مرور کامل شد",
    saveFailed: "ثبت امتیاز ناموفق بود",
    saveError:
      "ذخیره امتیاز روی سرور انجام نشد. اتصال خود را بررسی کنید و دوباره تلاش کنید.",
    retrySave: "تلاش دوباره",
    guestHint: "برای ذخیرهٔ دائمی امتیاز در حساب و رتبه‌بندی وارد شوید.",
    guestCta: "ورود / ثبت‌نام",
    backToPractice: "بازگشت به تمرین‌ها",
    readyHint: "پس از نوشتن اثبات، دکمهٔ «بررسی اثبات» یا Ctrl+Enter را بزنید.",
    notFoundTitle: "تمرین مورد نظر پیدا نشد",
    notFoundDescription: "ممکن است این تمرین حذف شده باشد یا نشانی آن نادرست باشد.",
    dailyNotFoundTitle: "چالش روز در دسترس نیست",
    dailyNotFoundDescription: "هنوز چالشی برای امروز ثبت نشده است.",
    errorLoad: "بارگذاری تمرین با خطا روبه‌رو شد. لطفاً دوباره تلاش کنید.",
  },
} as const;
