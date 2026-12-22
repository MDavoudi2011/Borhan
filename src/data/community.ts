import type {
  ForumFeedFilter,
  ForumPostType,
  ForumTagSlug,
} from "@/lib/supabase/types";

export interface ForumTagItem {
  readonly slug: ForumTagSlug;
  readonly label: string;
}

export interface ForumPostTypeItem {
  readonly value: ForumPostType;
  readonly label: string;
  readonly pluralLabel: string;
}

export interface ForumFilterItem {
  readonly value: ForumFeedFilter;
  readonly label: string;
}

export const FORUM_TAGS: readonly ForumTagItem[] = [
  { slug: "basics", label: "مبانی" },
  { slug: "tactics", label: "تاکتیک‌ها" },
  { slug: "induction", label: "استقرا" },
  { slug: "logic", label: "منطق" },
  { slug: "code-error", label: "خطای کد" },
  { slug: "nat", label: "اعداد طبیعی" },
  { slug: "guide", label: "راهنما" },
] as const;

export const FORUM_TAG_SLUGS = FORUM_TAGS.map((t) => t.slug) as readonly ForumTagSlug[];

export const FORUM_TAG_LABELS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(FORUM_TAGS.map((t) => [t.slug, t.label])),
  "free-theorem": "قضیهٔ آزاد",
  discussion: "گفتگو",
};

/**
 * Exclude tags that merely repeat the post's primary PostType pill.
 */
export function getVisiblePostTags(
  tags: readonly string[],
  postType: ForumPostType
): string[] {
  return tags.filter((slug) => {
    if (postType === "theorem" && slug === "free-theorem") return false;
    if (postType === "discussion" && slug === "discussion") return false;
    return true;
  });
}

export const FORUM_POST_TYPES: readonly ForumPostTypeItem[] = [
  {
    value: "question",
    label: "پرسش",
    pluralLabel: "پرسش‌ها",
  },
  {
    value: "theorem",
    label: "قضیهٔ آزاد",
    pluralLabel: "قضایای آزاد",
  },
  {
    value: "discussion",
    label: "گفتگو",
    pluralLabel: "گفتگوها",
  },
] as const;

export const FORUM_POST_TYPE_LABELS: Readonly<Record<ForumPostType, string>> = {
  question: "پرسش",
  theorem: "قضیهٔ آزاد",
  discussion: "گفتگو",
};

export const FORUM_FILTERS: readonly ForumFilterItem[] = [
  { value: "latest", label: "جدیدترین" },
  { value: "unanswered", label: "بی‌پاسخ‌ها" },
  { value: "popular", label: "محبوب‌ترین" },
  { value: "solved", label: "حل‌شده‌ها" },
] as const;

export const FORUM_REPORT_REASONS: readonly string[] = [
  "محتوای نامرتبط با ریاضیات و Lean 4",
  "ادبیات نامناسب یا بی‌احترامی",
  "هرزنامه یا تبلیغات",
  "اطلاعات گمراه‌کننده یا کد مخرب",
] as const;

export const COMMUNITY_COPY = {
  meta: {
    feedTitle: "انجمن | برهان",
    feedDescription:
      "انجمن فارسی پرسش‌وپاسخ و اثبات صوری Lean 4 با اجرای زندهٔ کد و نشان اثبات تأییدشده.",
    newTitle: "ایجاد گفتگو | انجمن برهان",
    newDescription: "طرح پرسش، چالش قضیهٔ آزاد یا گفتگوی علمی در انجمن برهان.",
    detailTitle: "گفتگو | انجمن برهان",
  },
  breadcrumb: {
    homeLabel: "انجمن",
  },
  feed: {
    title: "انجمن برهان",
    newPostCta: "پرسش جدید",
    allTypesLabel: "همه",
    searchPlaceholder: "جستجو در عنوان یا متن پرسش‌ها...",
    searchClearLabel: "پاک کردن جستجو",
    sortAriaLabel: "مرتب‌سازی گفتگوها",
    filtersButtonLabel: "فیلترها",
    activeFiltersTitle: "فیلترهای فعال",
    clearFiltersLabel: "پاکسازی فیلترها",
    sidebarSortTitle: "مرتب‌سازی",
    sidebarTypesTitle: "نوع گفتگو",
    sidebarTagsTitle: "موضوعات",
    pinnedBadge: "سنجاق‌شده",
    solvedBadge: "حل‌شده",
    closedBadge: "بسته‌شده",
    verifiedProofShort: "اثبات تأییدشده",
    emptyTitle: "گفتگویی پیدا نشد",
    loadErrorTitle: "بارگذاری انجمن ناموفق بود",
    loadErrorDescription:
      "در دریافت فهرست گفتگوها خطایی رخ داد. لطفاً دوباره تلاش کنید.",
    fallbackAuthor: "کاربر برهان",
    answersUnit: "پاسخ",
    likesUnit: "پسند",
    loginToLikeTitle: "برای پسندیدن وارد شوید",
  },
  detail: {
    backToCommunity: "بازگشت به انجمن",
    notFoundTitle: "این گفتگو یافت نشد",
    notFoundDescription:
      "ممکن است این پست حذف شده باشد یا نشانی آن نادرست باشد.",
    loadErrorTitle: "خطا در بارگذاری گفتگو",
    loadErrorDescription:
      "اطلاعات این گفتگو دریافت نشد. لطفاً دوباره تلاش کنید.",
    likeAriaLabel: "پسندیدن",
    ownVoteHint: "امکان پسندیدن محتوای خودتان وجود ندارد.",
    loginToInteractTitle: "برای مشارکت وارد شوید",
    loginToInteractDescription:
      "برای ثبت پرسش، ارسال پاسخ یا پسندیدن مطالب باید وارد حساب کاربری خود شوید.",
    loginCta: "ورود / ثبت‌نام",
    reputationPrefix: "اعتبار",
    adminBadge: "مدیر",
    linkedLessonPrefix: "درس مرتبط",
    linkedExercisePrefix: "تمرین مرتبط",
    shareLabel: "اشتراک‌گذاری",
    shareCopiedLabel: "لینک کپی شد",
    moreActionsLabel: "گزینه‌های بیشتر",
    reportActionLabel: "گزارش تخلف",
    editLabel: "ویرایش",
    deleteLabel: "حذف",
    pinLabel: "سنجاق کردن",
    unpinLabel: "برداشتن سنجاق",
    closeLabel: "بستن گفتگو",
    reopenLabel: "بازگشایی گفتگو",
    closedNotice:
      "این گفتگو توسط مدیر بسته شده است و امکان ارسال پاسخ جدید وجود ندارد.",
    confirmDeletePostTitle: "حذف این گفتگو",
    confirmDeletePostBody:
      "آیا از حذف کامل این گفتگو و همهٔ پاسخ‌های آن مطمئن هستید؟ این عملیات قابل بازگشت نیست.",
    confirmDeleteAnswerTitle: "حذف پاسخ",
    confirmDeleteAnswerBody:
      "آیا از حذف این پاسخ مطمئن هستید؟ این عملیات قابل بازگشت نیست.",
    cancelLabel: "انصراف",
    deletingLabel: "در حال حذف...",
    saveChangesLabel: "ذخیرهٔ تغییرات",
    savingLabel: "در حال ذخیره...",
    answersHeading: "پاسخ‌ها",
    noAnswersTitle: "هنوز پاسخی ثبت نشده است",
    noAnswersDescription:
      "اگر راه‌حل یا نکته‌ای دارید، اولین نفری باشید که به این گفتگو کمک می‌کند.",
    acceptedBadge: "پاسخ برگزیده",
    acceptButton: "انتخاب به‌عنوان پاسخ برگزیده",
    unacceptButton: "لغو انتخاب برگزیده",
    sidebarStatusTitle: "مشخصات گفتگو",
    sidebarRelatedTitle: "گفتگوهای مرتبط",
    sidebarRelatedEmpty: "گفتگوی مرتبطی یافت نشد.",
    statusWaiting: "در انتظار پاسخ",
    writeAnswerCta: "نوشتن پاسخ",
    sidebarContextTitle: "مرتبط با دوره",
  },
  leanRunner: {
    copyCodeAria: "کپی کد",
    copiedLabel: "کپی شد",
    replyLabel: "پاسخ",
    runLabel: "اجرا",
    rerunLabel: "اجرای مجدد",
    runningLabel: "در حال بررسی...",
    verifiedStatus: "اثبات کامل و بدون خطاست (واجد شرایط نشان ∎ اثبات تأییدشده)",
    openGoalsPrefix: "هدف‌های باز باقی‌مانده",
    errorLinePrefix: "خط",
  },
  composer: {
    newPageTitle: "ایجاد گفتگو",
    guideTitle: "راهنمای نگارش",
    guideButtonAria: "راهنمای نگارش و فرمول‌نویسی",
    guideMathTitle: "فرمول ریاضی با LaTeX",
    guideMathSyntax: "$P \\to Q$",
    guideMathPreview: "$P \\to Q$",
    guideCodeTitle: "کد درون‌خطی",
    guideCodeSyntax: "`rw [h]`",
    guideCodePreview: "rw [h]",
    guideBoldTitle: "متن پررنگ",
    guideBoldSyntax: "**نکتهٔ مهم**",
    guideBoldPreview: "نکتهٔ مهم",
    guideLeanTitle: "پیوست کد Lean 4 و sorry",
    guideLeanBody:
      "اگر در گامی از اثبات گیر کرده‌اید، خط آخر را sorry بگذارید تا وضعیت هدف به شکل خودکار نمایش داده شود.",
    typeLabel: "نوع گفتگو",
    titleLabel: "عنوان",
    titlePlaceholder:
      "مثلاً: چگونه در گام استقرا از فرض ih برای بازنویسی استفاده کنم؟",
    bodyLabel: "متن و توضیحات",
    bodyPlaceholder:
      "توضیح دهید چه هدفی دارید یا کجا به خطا برخورده‌اید. پشتیبانی از **پررنگ**، `کد` و فرمول ریاضی مثل $a + 0 = a$.",
    answerHeading: "پاسخ شما",
    answerPlaceholder:
      "توضیح شفاف و گام‌به‌گام بنویسید. می‌توانید فرمول ریاضی $...$ و کد Lean 4 پیوست کنید...",
    livePreviewToggle: "پیش‌نمایش زنده",
    livePreviewHeading: "پیش‌نمایش زنده",
    previewEmpty: "متنی برای پیش‌نمایش وجود ندارد.",
    attachCodeLabel: "پیوست کد Lean 4",
    removeCodeLabel: "حذف کد Lean 4",
    starterLeanTemplate:
      "theorem my_theorem (P : Prop) (hp : P) : P := by\n  sorry",
    tagsLabel: "موضوعات (۱ تا ۳ برچسب)",
    contextLessonLabel: "درس مرتبط",
    contextExerciseLabel: "تمرین مرتبط",
    clearContextLabel: "حذف پیوند",
    submitPostButton: "انتشار گفتگو",
    submittingPostButton: "در حال انتشار...",
    submitAnswerButton: "ارسال پاسخ",
    submittingAnswerButton: "در حال بررسی و ارسال...",
    verifiedPreviewReady:
      "عالی! این کد در موتور Lean 4 تأیید شد و پس از ارسال نشان «∎ اثبات تأییدشده» دریافت می‌کند.",
    unverifiedPreviewHint:
      "کد پیوست‌شده هنوز کامل نیست یا دارای sorry است (می‌توانید بدون نشان اثبات تأییدشده ارسال کنید).",
    guestPromptTitle: "برای مشارکت وارد حساب کاربری شوید",
    guestPromptDescription:
      "مطالعهٔ همهٔ گفتگوها و اجرای کدها برای مهمانان آزاد است؛ برای ثبت پرسش یا پاسخ وارد شوید.",
  },
  reportModal: {
    title: "گزارش تخلف",
    description: "علت گزارش را انتخاب کنید یا توضیح کوتاهی بنویسید:",
    reasonGroupLabel: "علت گزارش",
    customNoteLabel: "توضیح تکمیلی",
    customPlaceholder: "توضیح تکمیلی (اختیاری)...",
    submitLabel: "ارسال گزارش",
    submittingLabel: "در حال ارسال...",
    successMessage: "گزارش شما با موفقیت ثبت شد. سپاس از همراهی شما.",
  },
  contextualLink: {
    askInCommunity: "سوالی دارید؟ در انجمن بپرسید",
  },
} as const;
