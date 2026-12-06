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
  readonly hint: string;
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
  // Legacy tags preserved cleanly for backwards compatibility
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
    hint: "پرسش دربارهٔ تاکتیک، خطا یا گام اثبات",
  },
  {
    value: "theorem",
    label: "قضیهٔ آزاد",
    pluralLabel: "قضایای آزاد",
    hint: "طرح یک قضیه یا چالش اثبات برای جامعه",
  },
  {
    value: "discussion",
    label: "گفتگو",
    pluralLabel: "گفتگوها",
    hint: "تبادل نظر دربارهٔ منطق صوری و روش یادگیری",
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
  feed: {
    title: "انجمن برهان",
    newPostCta: "پرسش جدید",
    allTagsLabel: "همه",
    allTypesLabel: "همه گفتگوها",
    searchPlaceholder: "جستجو در عنوان یا متن پرسش‌ها...",
    searchClearLabel: "پاک کردن جستجو",
    sortAriaLabel: "مرتب‌سازی گفتگوها",
    sidebarTypesTitle: "نوع گفتگو",
    sidebarTagsTitle: "موضوعات",
    sidebarContributorsTitle: "مشارکت‌کنندگان برتر",
    contributorsEmpty: "هنوز مشارکتی ثبت نشده است.",
    pinnedBadge: "سنجاق‌شده",
    solvedBadge: "حل‌شده",
    closedBadge: "بسته‌شده",
    verifiedProofShort: "اثبات تأییدشده",
    hasLeanLabel: "Lean 4",
    emptyTitle: "هنوز گفتگویی با این فیلتر پیدا نشد",
    emptyDescription:
      "فیلتر یا عبارت جستجو را تغییر دهید یا اولین پرسش را در انجمن ثبت کنید.",
    resetFilters: "پاک کردن فیلترها",
    loadErrorTitle: "بارگذاری انجمن ناموفق بود",
    loadErrorDescription:
      "در دریافت فهرست گفتگوها خطایی رخ داد. لطفاً دوباره تلاش کنید.",
    fallbackAuthor: "کاربر برهان",
    answersUnit: "پاسخ",
    upvotesUnit: "رأی",
  },
  detail: {
    backToCommunity: "بازگشت به انجمن",
    notFoundTitle: "این گفتگو یافت نشد",
    notFoundDescription:
      "ممکن است این پست حذف شده باشد یا نشانی آن نادرست باشد.",
    loadErrorTitle: "خطا در بارگذاری گفتگو",
    loadErrorDescription:
      "اطلاعات این گفتگو دریافت نشد. لطفاً دوباره تلاش کنید.",
    helpfulButton: "مفید بود",
    ownVoteHint: "امکان رأی به محتوای خودتان وجود ندارد.",
    loginToVoteTitle: "برای ثبت رأی وارد شوید",
    loginToInteractDescription:
      "برای ثبت پرسش، ارسال پاسخ یا رأی دادن باید وارد حساب کاربری خود شوید.",
    loginCta: "ورود / ثبت‌نام",
    reputationPrefix: "اعتبار",
    adminBadge: "مدیر",
    linkedLessonPrefix: "مرتبط با درس",
    linkedExercisePrefix: "مرتبط با تمرین",
    copyLinkLabel: "کپی لینک",
    linkCopiedLabel: "لینک کپی شد",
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
    verifiedProofBadge: "∎ اثبات تأییدشده",
    acceptButton: "انتخاب به‌عنوان پاسخ برگزیده",
    unacceptButton: "لغو انتخاب برگزیده",
    sidebarStatusTitle: "وضعیت گفتگو",
    statusWaiting: "در انتظار پاسخ",
    writeAnswerCta: "نوشتن پاسخ",
    sidebarAuthorTitle: "نویسنده",
    sidebarContextTitle: "مرتبط با دوره",
  },
  leanRunner: {
    codeHeaderTitle: "کد Lean 4 پیوست‌شده",
    runAndCheck: "اجرا و بررسی وضعیت",
    runAnswerCheck: "اجرا و بررسی",
    rerunLabel: "بررسی مجدد",
    completeInAnswer: "تکمیل این کد در پاسخ",
    verifiedStatus: "اثبات کامل و بدون خطاست (واجد شرایط نشان ∎ اثبات تأییدشده)",
    openGoalsPrefix: "هدف‌های باز باقی‌مانده",
    errorLinePrefix: "خط",
    copyLabel: "کپی",
    copiedLabel: "کپی شد",
  },
  composer: {
    newPageTitle: "ایجاد گفتگو",
    guideTitle: "راهنمای نگارش",
    guideMathTitle: "فرمول ریاضی با LaTeX",
    guideMathSyntax: "$P \\to Q$",
    guideMathPreview: "$P \\to Q$",
    guideCodeTitle: "کد درون‌خطی",
    guideCodeSyntax: "`rw [h]`",
    guideCodePreview: "rw [h]",
    guideLeanTitle: "پیوست کد Lean 4 و sorry",
    guideLeanBody:
      "اگر در گامی از اثبات گیر کرده‌اید، خط آخر را sorry بگذارید تا وضعیت هدف به شکل خودکار نمایش داده شود.",
    typeLabel: "نوع گفتگو",
    titleLabel: "عنوان",
    titlePlaceholder:
      "مثلاً: چگونه در گام استقرا از فرض ih برای بازنویسی استفاده کنم؟",
    bodyLabel: "متن و توضیحات",
    bodyPlaceholder:
      "توضیح دهید چه هدفی دارید یا کجا به خطا برخورده‌اید. پشتیبانی از پررنگ، کد درون‌خطی و فرمول ریاضی مثل $a + 0 = a$.",
    answerHeading: "پاسخ شما",
    answerPlaceholder:
      "توضیح شفاف و گام‌به‌گام بنویسید. می‌توانید فرمول ریاضی $...$ و کد Lean 4 کامل پیوست کنید...",
    tabWrite: "نوشتن",
    tabPreview: "پیش‌نمایش",
    previewEmpty: "هنوز متنی برای پیش‌نمایش نوشته نشده است.",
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
    customPlaceholder: "توضیح تکمیلی (اختیاری)...",
    submitLabel: "ارسال گزارش",
    submittingLabel: "در حال ارسال...",
    successMessage: "گزارش شما با موفقیت ثبت شد. سپاس از همراهی شما.",
  },
  contextualLink: {
    askInCommunity: "سوالی دارید؟ در انجمن بپرسید",
  },
} as const;
