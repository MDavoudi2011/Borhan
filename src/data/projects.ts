import type {
  ProjectScopeOption,
  ProjectSortOption,
  ProjectTagSlug,
  ProjectTemplateId,
} from "@/lib/projects/types";

export interface ProjectTagMeta {
  readonly slug: ProjectTagSlug;
  readonly label: string;
}

export interface ProjectTemplateSpec {
  readonly id: ProjectTemplateId;
  readonly label: string;
  readonly description: string;
  readonly defaultTags: readonly ProjectTagSlug[];
  readonly notes_md: string;
  readonly files: readonly {
    readonly name: string;
    readonly content: string;
    readonly order_index: number;
  }[];
}

export const PROJECT_TAGS: readonly ProjectTagMeta[] = [
  { slug: "number-theory", label: "نظریهٔ اعداد" },
  { slug: "logic", label: "منطق" },
  { slug: "algebra", label: "جبر" },
  { slug: "induction", label: "استقرا" },
  { slug: "combinatorics", label: "ترکیبیات" },
  { slug: "analysis", label: "آنالیز" },
  { slug: "algorithms", label: "الگوریتم‌ها" },
  { slug: "sandbox", label: "آزمایشی" },
] as const;

export const PROJECT_TAG_LABELS: Readonly<Record<string, string>> =
  Object.fromEntries(PROJECT_TAGS.map((t) => [t.slug, t.label]));

export const PROJECT_SORTS: readonly {
  readonly value: ProjectSortOption;
  readonly label: string;
}[] = [
  { value: "stars", label: "پرستاره‌ترین" },
  { value: "newest", label: "جدیدترین" },
  { value: "forks", label: "بیشترین انشعاب" },
  { value: "updated", label: "به‌روزترین" },
] as const;

export const PROJECT_SCOPES: readonly {
  readonly value: ProjectScopeOption;
  readonly label: string;
}[] = [
  { value: "public", label: "کاوش عمومی" },
  { value: "mine", label: "پروژه‌های من" },
  { value: "starred", label: "ستاره‌دارها" },
] as const;

export const PROJECT_TEMPLATES: readonly ProjectTemplateSpec[] = [
  {
    id: "empty",
    label: "پروژهٔ خالی",
    description: "شروع سریع با یک فایل Main.lean حداقلی",
    defaultTags: ["sandbox"],
    notes_md:
      "# یادداشت پروژه\n\nشرح مسئله و ایده‌های کلیدی اثبات خود را با Markdown و فرمول‌های LaTeX مانند $a + b = b + a$ اینجا بنویسید.",
    files: [
      {
        name: "Main.lean",
        order_index: 0,
        content: "theorem hello_lean : 1 + 1 = 2 := by\n  rfl",
      },
    ],
  },
  {
    id: "math-theorem",
    label: "اثبات قضیهٔ ریاضی",
    description: "ساختار آمادهٔ صورت مسئله با LaTeX و قالب اثبات",
    defaultTags: ["logic"],
    notes_md:
      "# صورت مسئله\n\nمی‌خواهیم گزارهٔ زیر را به‌صورت صوری در Lean 4 اثبات کنیم:\n\n$$P \\land Q \\to Q \\land P$$\n\n## ایدهٔ اثبات\n\n- فرض $P \\land Q$ را به دو مؤلفهٔ `hp` و `hq` تجزیه می‌کنیم.\n- در ادامه با جابه‌جایی جای دو فرض، هدف را می‌بندیم.",
    files: [
      {
        name: "Main.lean",
        order_index: 0,
        content:
          "theorem and_swap (P Q : Prop) (h : P ∧ Q) : Q ∧ P := by\n  cases h with\n  | intro hp hq =>\n    exact ⟨hq, hp⟩",
      },
    ],
  },
  {
    id: "multi-file",
    label: "پروژهٔ چندفایله",
    description: "جداسازی تعاریف در Defs.lean و قضایا در Main.lean",
    defaultTags: ["algebra"],
    notes_md:
      "# معماری پروژهٔ چندفایله\n\nدر این الگو، تعاریف پایه در `Defs.lean` قرار می‌گیرند و قضایای اصلی در `Main.lean` نوشته می‌شوند.\n\n- هنگام اجرای **بررسی کل پروژه**، فایل‌ها به ترتیب فهرست با هم تجمیع و به هستهٔ رسمی Lean 4 ارسال می‌شوند.",
    files: [
      {
        name: "Defs.lean",
        order_index: 0,
        content:
          "def square (n : Nat) : Nat := n * n\n\ntheorem square_zero : square 0 = 0 := by\n  rfl",
      },
      {
        name: "Main.lean",
        order_index: 1,
        content:
          "theorem square_two : square 2 = 4 := by\n  rfl\n\ntheorem square_zero_add (n : Nat) : square 0 + n = n := by\n  rw [square_zero, Nat.zero_add]",
      },
    ],
  },
  {
    id: "nat-induction",
    label: "استقرا روی اعداد طبیعی",
    description: "قالب آمادهٔ استقرا با شاخه‌های zero و succ",
    defaultTags: ["induction", "number-theory"],
    notes_md:
      "# اثبات استقرایی روی اعداد طبیعی\n\nبرای اثبات گزاره‌ای مانند:\n\n$$\\forall n \\in \\mathbb{N}, \\quad 0 + n = n$$\n\n- **پایهٔ استقرا** ($n = 0$): با تعریف جمع و `rfl` برقرار است.\n- **گام استقرا** ($n = k + 1$): با فرض استقرا `ih` بازنویسی می‌کنیم.",
    files: [
      {
        name: "Main.lean",
        order_index: 0,
        content:
          "theorem zero_add_proof (n : Nat) : 0 + n = n := by\n  induction n with\n  | zero => rfl\n  | succ k ih =>\n    rw [Nat.add_succ, ih]",
      },
    ],
  },
] as const;

export const PROJECTS_COPY = {
  meta: {
    directoryTitle: "پروژه‌ها | برهان",
    directoryDescription:
      "فضاهای کاری تعاملی Lean 4 برای ساخت، بررسی، اشتراک‌گذاری و رسم گراف وابستگی اثبات‌های صوری.",
    newTitle: "پروژهٔ جدید | برهان",
    newDescription: "ایجاد پروژهٔ جدید Lean 4 با قالب‌های آماده و پشتیبانی از LaTeX.",
    detailTitle: "پروژه | برهان",
  },
  navLabel: "پروژه‌ها",
  breadcrumbHome: "پروژه‌ها",
  directory: {
    title: "پروژه‌های برهان",
    newProjectCta: "پروژهٔ جدید",
    searchPlaceholder: "جستجو در عنوان یا خلاصهٔ پروژه‌ها...",
    searchClearAria: "پاک کردن جستجو",
    sortAria: "مرتب‌سازی پروژه‌ها",
    filtersButton: "فیلترها",
    activeFiltersTitle: "فیلترهای فعال",
    clearFilters: "پاک‌سازی فیلترها",
    sidebarSortTitle: "مرتب‌سازی",
    scopeTitle: "محدودهٔ نمایش",
    tagsTitle: "موضوعات",
    emptyTitle: "پروژه‌ای با این فیلتر پیدا نشد",
    loadErrorTitle: "بارگذاری پروژه‌ها ناموفق بود",
    loadErrorDescription:
      "در دریافت فهرست پروژه‌ها خطایی رخ داد. ممکن است اتصال با مشکل مواجه شده باشد.",
    fallbackOwner: "کاربر برهان",
    starAria: "ستاره‌دار کردن پروژه",
    loginPromptTitle: "برای مشارکت وارد حساب کاربری شوید",
    loginPromptDescription:
      "برای ساخت پروژه، ستاره‌دار کردن، انشعاب‌گیری یا ثبت نظر وارد حساب خود شوید.",
    loginCta: "ورود / ثبت‌نام",
    cancel: "انصراف",
  },
  newProject: {
    heading: "پروژهٔ جدید",
    templateLabel: "انتخاب قالب آغازین",
    titleLabel: "عنوان پروژه",
    titlePlaceholder: "مثلاً: اثبات قضیهٔ اقلیدس برای بی‌نهایت عدد اول",
    summaryLabel: "خلاصه کوتاه (اختیاری)",
    summaryPlaceholder: "یک یا دو جمله دربارهٔ هدف این پروژه...",
    visibilityLabel: "سطح دسترسی",
    publicTitle: "عمومی",
    publicDesc: "همه می‌توانند ببینند، اجرا کنند و انشعاب بگیرند",
    privateTitle: "خصوصی",
    privateDesc: "فقط برای شما قابل مشاهده و ویرایش است",
    tagsLabel: "موضوعات (حداکثر ۳ مورد)",
    submit: "ساخت پروژه",
    submitting: "در حال ساخت...",
    guestTitle: "برای ساخت پروژه وارد شوید",
    guestDescription:
      "مشاهده و اجرای کد پروژه‌های عمومی برای مهمانان آزاد است؛ برای ساخت پروژهٔ شخصی وارد حساب خود شوید.",
  },
  workspace: {
    tabWorkspace: "فضای کار",
    tabGraph: "گراف برهان",
    tabComments: "نظرات",
    tabDiscussions: "گفتگوها",
    publicBadge: "عمومی",
    privateBadge: "خصوصی",
    forkedBadge: "انشعاب",
    forkedFromPrefix: "برگرفته از",
    starLabel: "ستاره",
    forkLabel: "انشعاب",
    forkingLabel: "در حال انشعاب...",
    shareLabel: "اشتراک‌گذاری",
    shareCopied: "لینک کپی شد",
    downloadLabel: "دانلود .lean",
    settingsLabel: "تنظیمات پروژه",
    explorerFilesTitle: "فایل‌های پروژه",
    explorerOutlineTitle: "ساختار برهان",
    notesItemLabel: "یادداشت و صورت مسئله",
    addFileAria: "افزودن فایل جدید",
    addFilePlaceholder: "Lemmas.lean",
    renameFileAria: "تغییر نام فایل",
    deleteFileAria: "حذف فایل",
    saveLabel: "ذخیره",
    savingLabel: "در حال ذخیره...",
    savedLabel: "ذخیره شد",
    unsavedIndicator: "ذخیره‌نشده",
    verifyProjectLabel: "بررسی کل پروژه",
    verifyingLabel: "در حال بررسی...",
    editNotesLabel: "ویرایش",
    previewNotesLabel: "پیش‌نمایش زنده",
    notesPlaceholder:
      "صورت مسئله، تعاریف و توضیحات خود را با Markdown و فرمول‌های LaTeX مانند $x + 0 = x$ یا بلوک $$...$$ بنویسید...",
    notesEmpty: "هنوز یادداشتی برای این پروژه ثبت نشده است.",
    sandboxBanner:
      "در حالت پیش‌نمایش تعاملی هستید؛ می‌توانید کد را تغییر دهید و اجرا کنید بدون آنکه نسخهٔ اصلی عوض شود.",
    forkToSaveCta: "انشعاب و ذخیرهٔ تغییرات",
    outputTitle: "خروجی بررسی و وضعیت اثبات",
    outputReady: "برای بررسی کل فایل‌های پروژه دکمهٔ «بررسی کل پروژه» یا Ctrl+Enter را بزنید.",
    outputSuccess: "همهٔ فایل‌های پروژه بدون خطا و بدون sorry تأیید شدند.",
    outlineEmpty: "اعلانی (theorem / def / inductive) در کد یافت نشد.",
    mobileTabNotes: "یادداشت",
    mobileTabCode: "کد",
    mobileTabFiles: "فایل‌ها و ساختار",
    mobileTabOutput: "نتیجه",
    notFoundTitle: "پروژه یافت نشد",
    notFoundDescription: "ممکن است این پروژه خصوصی باشد، حذف شده باشد یا نشانی آن نادرست باشد.",
    backToProjects: "بازگشت به پروژه‌ها",
  },
  graph: {
    legendTheorem: "قضیه",
    legendLemma: "لم",
    legendDef: "تعریف",
    legendVerified: "کامل",
    legendSorry: "دارای sorry",
    statEdges: "وابستگی",
    interactionHint: "بکشید برای جابه‌جایی · اسکرول برای بزرگ‌نمایی",
    fitViewAria: "تنظیم نما",
    emptyTitle: "هنوز اعلانی برای رسم گراف وجود ندارد",
    emptyDescription:
      "برای مشاهدهٔ گراف وابستگی، حداقل یک theorem، lemma یا def در فایل‌های .lean بنویسید.",
    viewInCode: "مشاهده در کد",
    dependenciesLabel: "وابسته به",
    dependentsLabel: "مورد استفاده در",
    noneLabel: "ندارد",
    zoomInAria: "بزرگ‌نمایی",
    zoomOutAria: "کوچک‌نمایی",
    resetZoomAria: "بازنشانی نما",
  },
  comments: {
    heading: "نظرات پروژه",
    emptyTitle: "هنوز نظری ثبت نشده است",
    emptyDescription: "بازخورد، پیشنهاد بهبود اثبات یا سؤال کوتاه خود را بنویسید.",
    placeholder: "نظر خود را بنویسید... پشتیبانی از **پررنگ**، `کد` و فرمول $...$.",
    submit: "ثبت نظر",
    submitting: "در حال ارسال...",
    deleteAria: "حذف نظر",
    loginHint: "برای ثبت نظر وارد حساب کاربری خود شوید.",
    loadMore: "بارگذاری نظرات پیشین",
    loadingMore: "در حال بارگذاری نظرات...",
  },
  discussions: {
    heading: "گفتگوهای مرتبط در انجمن",
    createCta: "ایجاد گفتگو دربارهٔ این پروژه",
    emptyTitle: "هنوز گفتگویی برای این پروژه ایجاد نشده است",
    emptyDescription:
      "اگر دربارهٔ یک گام اثبات سؤال دارید یا می‌خواهید راه‌حل جایگزینی را بررسی کنید، گفتگویی در انجمن بسازید.",
  },
  settings: {
    modalTitle: "تنظیمات پروژه",
    saveChanges: "ذخیرهٔ تغییرات",
    dangerTitle: "حذف پروژه",
    dangerBody:
      "با حذف این پروژه، همهٔ فایل‌ها، ستاره‌ها و نظرات آن برای همیشه حذف می‌شوند.",
    deleteButton: "حذف کامل پروژه",
    confirmDeleteButton: "تأیید حذف",
  },
  profile: {
    sectionTitle: "پروژه‌های من",
    newCta: "پروژهٔ جدید",
    viewAll: "مشاهدهٔ همه",
    emptyText: "هنوز پروژه‌ای نساخته‌اید.",
  },
  publicProfile: {
    metaTitle: "پروفایل کاربر | برهان",
    metaDescription: "مشاهدهٔ پروژه‌های عمومی و فعالیت‌های کاربر در برهان.",
    joinedPrefix: "عضویت از",
    statXp: "امتیاز",
    statReputation: "اعتبار انجمن",
    statStars: "ستاره‌ها",
    statProjects: "پروژه‌ها",
    settingsCta: "تنظیمات پروفایل",
    publicProjectsHeading: "پروژه‌های عمومی",
    publicProjectsEmpty: "این کاربر هنوز پروژهٔ عمومی منتشر نکرده است.",
    recentDiscussionsHeading: "گفتگوهای اخیر در انجمن",
    recentDiscussionsEmpty: "هنوز گفتگویی در انجمن ثبت نشده است.",
    notFoundTitle: "کاربر مورد نظر یافت نشد",
    notFoundDescription: "ممکن است نشانی پروفایل نادرست باشد یا حساب کاربری حذف شده باشد.",
    backToProjects: "بازگشت به پروژه‌ها",
    adminBadge: "مدیر",
  },
} as const;
