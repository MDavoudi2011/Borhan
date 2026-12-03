import type { PracticeDifficulty } from "@/lib/supabase/types";

export type DifficultyFilter = "all" | PracticeDifficulty;
export type ExerciseSort = "newest" | "easiest" | "hardest" | "highest_xp";

export const DIFFICULTY_LABELS: Record<PracticeDifficulty, string> = {
  easy: "مقدماتی",
  medium: "متوسط",
  hard: "چالشی",
};

export const DIFFICULTY_ORDER: Record<PracticeDifficulty, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

export const PRACTICE_COPY = {
  pageTitle: "تمرین",
  daily: {
    badge: "چالش روز",
    completedBadge: "تکمیل شد",
    countdownPrefix: "تا چالش بعدی",
    startCta: "شروع چالش روز",
    reviewCta: "مرور دوباره",
    emptyTitle: "چالش روز امروز هنوز آماده نشده است",
    emptyDescription: "به‌زودی چالش جدید منتشر می‌شود؛ تا آن زمان از بانک تمرین‌ها استفاده کنید.",
    xpUnit: "امتیاز",
  },
  bank: {
    heading: "بانک تمرین‌ها",
    searchPlaceholder: "جست‌وجو در تمرین‌ها...",
    searchClearAria: "پاک کردن جست‌وجو",
    sortAriaLabel: "مرتب‌سازی تمرین‌ها",
    filters: [
      { id: "all", label: "همه" },
      { id: "easy", label: "مقدماتی" },
      { id: "medium", label: "متوسط" },
      { id: "hard", label: "چالشی" },
    ] as readonly { readonly id: DifficultyFilter; readonly label: string }[],
    sorts: [
      { id: "newest", label: "جدیدترین" },
      { id: "easiest", label: "ساده‌ترین" },
      { id: "hardest", label: "سخت‌ترین" },
      { id: "highest_xp", label: "بیشترین امتیاز" },
    ] as readonly { readonly id: ExerciseSort; readonly label: string }[],
    emptyTitle: "تمرینی با این فیلتر پیدا نشد",
    emptyDescription: "عبارت جست‌وجو یا سطح دشواری را تغییر دهید.",
    clearFilters: "پاک کردن فیلترها",
  },
  player: {
    closeAriaLabel: "بازگشت به بخش تمرین",
    finishDailyLabel: "پایان چالش",
    finishExerciseLabel: "پایان تمرین",
    dailyCompletedTitle: "چالش روز با موفقیت کامل شد",
    exerciseCompletedTitle: "تمرین با موفقیت کامل شد",
    reviewCompletedBadge: "مرور کامل شد",
    savingReward: "در حال ثبت امتیاز...",
    guestHint: "برای ذخیرهٔ دائمی امتیاز و حضور در رتبه‌بندی وارد حساب خود شوید.",
    guestCta: "ورود / ثبت‌نام",
    backToPractice: "بازگشت به تمرین‌ها",
    restartLabel: "مرور دوباره",
    notFoundTitle: "تمرین مورد نظر پیدا نشد",
    notFoundDescription: "ممکن است این تمرین حذف شده باشد یا نشانی آن نادرست باشد.",
    dailyNotFoundTitle: "چالش روز در دسترس نیست",
    dailyNotFoundDescription: "هنوز چالشی برای امروز ثبت نشده است.",
    errorLoad: "بارگذاری تمرین با خطا روبه‌رو شد. لطفاً دوباره تلاش کنید.",
  },
} as const;
