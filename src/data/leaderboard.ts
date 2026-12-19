import type { LeaderboardCategory } from "@/lib/supabase/types";

export interface LeaderboardTabItem {
  readonly id: LeaderboardCategory;
  readonly label: string;
  readonly shortLabel: string;
  readonly heading: string;
  readonly tipTitle: string;
  readonly tipItems: readonly string[];
  readonly emptyTitle: string;
  readonly emptyDescription: string;
  readonly emptyCtaLabel: string;
  readonly emptyCtaHref: string;
}

export const LEADERBOARD_TABS: readonly LeaderboardTabItem[] = [
  {
    id: "xp",
    label: "امتیاز کل",
    shortLabel: "امتیاز کل",
    heading: "برترین‌های امتیاز کل",
    tipTitle: "نحوهٔ کسب امتیاز",
    tipItems: [
      "تکمیل درس‌ها و آزمون پایان فصل",
      "حل چالش روزانه و بانک تمرین‌ها",
      "دریافت نشان پاسخ برگزیده در انجمن",
    ],
    emptyTitle: "رتبه‌بندی امتیاز هنوز آغاز نشده است",
    emptyDescription:
      "اولین نفری باشید که یک درس را کامل می‌کند و صدر جدول را در اختیار می‌گیرد.",
    emptyCtaLabel: "شروع یادگیری",
    emptyCtaHref: "/learn",
  },
  {
    id: "streak",
    label: "استمرار روزانه",
    shortLabel: "استمرار",
    heading: "پیگیرترین‌های برهان",
    tipTitle: "حفظ زنجیرهٔ استمرار",
    tipItems: [
      "هر روز دست‌کم یک درس یا تمرین را کامل کنید",
      "حل چالش روزانه استمرار شما را زنده نگه می‌دارد",
      "روزهای پیوسته بر اساس تقویم تهران محاسبه می‌شوند",
    ],
    emptyTitle: "هنوز استمرار فعالی ثبت نشده است",
    emptyDescription:
      "امروز یک درس یا چالش روزانه حل کنید تا اولین زنجیرهٔ استمرار ثبت شود.",
    emptyCtaLabel: "حل چالش روزانه",
    emptyCtaHref: "/practice",
  },
  {
    id: "community",
    label: "فعال‌ترین در انجمن",
    shortLabel: "انجمن",
    heading: "مشارکت‌کنندگان برتر انجمن",
    tipTitle: "افزایش اعتبار انجمن",
    tipItems: [
      "ثبت پرسش یا قضیهٔ آزاد مفید (+۵ اعتبار به‌ازای هر پسند)",
      "ارائهٔ پاسخ شفاف و دقیق (+۱۰ اعتبار به‌ازای هر پسند)",
      "برگزیده‌شدن پاسخ شما (+۲۰ اعتبار)",
    ],
    emptyTitle: "هنوز فعالیتی در انجمن امتیاز نگرفته است",
    emptyDescription:
      "در انجمن پرسش بپرسید یا به سؤالات دیگران پاسخ دهید تا در این فهرست بدرخشید.",
    emptyCtaLabel: "ورود به انجمن",
    emptyCtaHref: "/community",
  },
] as const;

export const LEADERBOARD_COPY = {
  pageTitle: "رتبه‌بندی",
  categoriesTitle: "دسته‌بندی",
  fallbackUserName: "کاربر برهان",
  youLabel: "شما",
  spotlightLabel: "جایگاه فعلی شما",
  rankPrefix: "رتبهٔ",
  xpUnit: "امتیاز",
  streakUnit: "روز پیوسته",
  reputationUnit: "اعتبار",
  answersUnit: "پاسخ",
  postsUnit: "پرسش",
  listHeading: "برترین‌های برهان",
  otherRanksHeading: "سایر رتبه‌ها",
  guestTitle: "جایگاه خود را ثبت کنید",
  guestBannerText: "برای ذخیرهٔ امتیازها و رقابت در جدول رتبه‌بندی وارد شوید.",
  guestCta: "ورود / ثبت‌نام",
  emptyTitle: "رتبه‌بندی هنوز آغاز نشده است",
  emptyDescription:
    "اولین نفری باشید که یک درس را کامل می‌کند و صدر جدول را در اختیار می‌گیرد.",
  emptyCta: "شروع یادگیری",
  errorMessage: "دریافت اطلاعات رتبه‌بندی با خطا روبه‌رو شد.",
  retryLabel: "تلاش مجدد",
} as const;
