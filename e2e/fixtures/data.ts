/**
 * Deterministic E2E fixtures seeded into the local mock Supabase server.
 * Tests import the same constants to assert visible copy and ids.
 */

export const MOCK_SUPABASE_PORT = 54321;
export const MOCK_SUPABASE_URL = `http://127.0.0.1:${MOCK_SUPABASE_PORT}`;
export const MOCK_SITE_URL = "http://localhost:3100";
export const MOCK_ANON_KEY = "e2e-anon-key";
export const MOCK_SERVICE_KEY = "e2e-service-role-key";
export const MOCK_CRON_SECRET = "e2e-cron-secret";
export const USER_PASSWORD = "password123";
export const VALID_OTP = "123456";

export const FIXTURE_USERS = {
  onboarded: {
    id: "11111111-1111-4111-8111-111111111111",
    email: "onboarded@borhan.test",
    displayName: "سارا محمدی",
    onboardingCompleted: true,
    skillLevel: 3,
    xp: 420,
    streak: 5,
    reputation: 34,
    role: "user" as const,
  },
  newUser: {
    id: "22222222-2222-4222-8222-222222222222",
    email: "new@borhan.test",
    displayName: "کاربر تازه",
    onboardingCompleted: false,
    skillLevel: 1,
    xp: 0,
    streak: 0,
    reputation: 0,
    role: "user" as const,
  },
  admin: {
    id: "33333333-3333-4333-8333-333333333333",
    email: "admin@borhan.test",
    displayName: "مدیر برهان",
    onboardingCompleted: true,
    skillLevel: 4,
    xp: 880,
    streak: 9,
    reputation: 120,
    role: "admin" as const,
  },
  second: {
    id: "44444444-4444-4444-8444-444444444444",
    email: "second@borhan.test",
    displayName: "علی رضایی",
    onboardingCompleted: true,
    skillLevel: 2,
    xp: 260,
    streak: 2,
    reputation: 18,
    role: "user" as const,
  },
  unconfirmed: {
    id: "55555555-5555-4555-8555-555555555555",
    email: "unconfirmed@borhan.test",
    displayName: "تاییدنشده",
    onboardingCompleted: false,
    skillLevel: 1,
    xp: 0,
    streak: 0,
    reputation: 0,
    role: "user" as const,
  },
} as const;

export type FixtureRole = "onboarded" | "newUser" | "admin" | "second";

const BASE_PROOF_STATE = {
  hypotheses: [],
  goal: "2 + 3 = 5",
  codeLines: ["example : 2 + 3 = 5 := by", "  rfl"],
  activeLine: 2,
  accomplished: true,
};

function conceptStep(id: string, title: string, prompt: string) {
  return {
    id,
    type: "concept",
    title,
    prompt,
    proofTitle: "نمایش هدف",
    body: [
      "در اثبات صوری هر گام باید دقیق و قابل بررسی باشد.",
      "Lean 4 نقش داور ریاضی را بازی می‌کند و درستی هر گام را می‌سنجد.",
    ],
    proofState: BASE_PROOF_STATE,
    takeaway: "اثبات صوری یعنی استدلالی که رایانه بتواند آن را بررسی کند.",
  };
}

function tacticSelectStep(id: string) {
  return {
    id,
    type: "tactic-select",
    title: "انتخاب تاکتیک درست",
    prompt: "کدام گزینه تساوی ۲ + ۳ = ۵ را می‌بندد؟",
    proofTitle: "تمرین کوتاه",
    hint: "تساوی‌های عددی با rfl بسته می‌شوند.",
    initialProofState: {
      hypotheses: [],
      goal: "2 + 3 = 5",
      codeLines: ["example : 2 + 3 = 5 := by", "  sorry"],
      activeLine: 2,
    },
    nextProofState: BASE_PROOF_STATE,
    options: [
      { id: "opt-rfl", label: "rfl", feedbackFa: "درست است؛ دو طرف برابرند." },
      { id: "opt-sorry", label: "sorry", feedbackFa: "sorry اثبات را کامل نمی‌کند." },
      {
        id: "opt-comment",
        label: "-- واضح است",
        feedbackFa: "کامنت‌ها اجرا نمی‌شوند.",
      },
    ],
    correctOptionId: "opt-rfl",
  };
}

function fillBlankStep(id: string) {
  return {
    id,
    type: "fill-blank",
    title: "جای خالی را پر کنید",
    prompt: "دستور مناسب برای بستن هدف را انتخاب کنید.",
    proofTitle: "تکمیل ادعا",
    hint: "همان دستور کوتاه.",
    templatePrefix: "  ",
    templateSuffix: "",
    initialProofState: {
      hypotheses: [],
      goal: "4 + 1 = 5",
      codeLines: ["example : 4 + 1 = 5 := by", "  ___"],
      activeLine: 2,
    },
    nextProofState: {
      hypotheses: [],
      goal: "4 + 1 = 5",
      codeLines: ["example : 4 + 1 = 5 := by", "  rfl"],
      activeLine: 2,
      accomplished: true,
    },
    options: [
      { id: "tok-rfl", label: "rfl", feedbackFa: "عالی؛ ادعا تأیید شد." },
      { id: "tok-sorry", label: "sorry", feedbackFa: "sorry پذیرفته نمی‌شود." },
    ],
    correctOptionId: "tok-rfl",
  };
}

function goalPredictStep(id: string) {
  return {
    id,
    type: "goal-predict",
    title: "پاسخ داور چیست؟",
    prompt: "پس از اجرای rfl روی هدف 4 + 2 = 6، پاسخ نهایی چیست؟",
    proofTitle: "پیش‌بینی نتیجه",
    hint: "آخرین هدف بسته می‌شود.",
    appliedTactic: "rfl",
    initialProofState: {
      hypotheses: [],
      goal: "4 + 2 = 6",
      codeLines: ["example : 4 + 2 = 6 := by", "  rfl"],
      activeLine: 2,
    },
    nextProofState: {
      hypotheses: [],
      goal: "4 + 2 = 6",
      codeLines: ["example : 4 + 2 = 6 := by", "  rfl"],
      activeLine: 2,
      accomplished: true,
    },
    options: [
      {
        id: "opt-accomplished",
        label: "Goals accomplished",
        feedbackFa: "دقیقاً! تمام هدف‌ها بسته شدند.",
      },
      { id: "opt-open", label: "⊢ 6 = 6", feedbackFa: "rfl آن را می‌بندد." },
    ],
    correctOptionId: "opt-accomplished",
  };
}

function codeWriteStep(id: string) {
  return {
    id,
    type: "code-write",
    title: "اثبات را کامل بنویسید",
    prompt: "کد را طوری کامل کنید که داور آن را بپذیرد.",
    hint: "به‌جای sorry از rfl استفاده کنید.",
    starterCode: "example : 2 + 2 = 4 := by\n  sorry",
    solutionCode: "example : 2 + 2 = 4 := by\n  rfl",
    successMessage: "آفرین! اثبات شما معتبر است.",
  };
}

export const FIXTURE_UNITS = [
  {
    id: "unit-0",
    slug: "unit-0",
    order_index: 0,
    title: "آشنایی با دنیای Lean 4",
    summary: "شروع از صفر مطلق: اثبات صوری چیست و Lean 4 چگونه کار می‌کند.",
    coming_soon: false,
    is_published: true,
  },
  {
    id: "unit-1",
    slug: "unit-1",
    order_index: 1,
    title: "مبانی و زبان Lean 4",
    summary: "ساختار قضیه، نوع‌ها، تساوی و بازنویسی گام‌به‌گام.",
    coming_soon: false,
    is_published: true,
  },
  {
    id: "unit-2",
    slug: "unit-2",
    order_index: 2,
    title: "منطق گزاره‌ای و اثبات‌های چندمرحله‌ای",
    summary: "استلزام، سور عمومی و ترکیب «و» و «یا» در اثبات‌ها.",
    coming_soon: false,
    is_published: true,
  },
  {
    id: "unit-3",
    slug: "unit-3",
    order_index: 3,
    title: "استقرای ریاضی و ساختارهای طبیعی",
    summary: "این فصل به‌زودی در دسترس قرار می‌گیرد.",
    coming_soon: true,
    is_published: true,
  },
];

export const FIXTURE_LESSONS = [
  {
    id: "lesson-what-is-formal-proof",
    unit_id: "unit-0",
    slug: "what-is-formal-proof",
    order_index: 1,
    title: "اثبات صوری چیست و چرا Lean 4؟",
    short_title: "اثبات صوری",
    summary: "تفاوت اثبات روی کاغذ با اثبات ماشین‌بررسی‌شده.",
    xp_reward: 20,
    lesson_kind: "lesson",
    coming_soon: false,
    is_published: true,
    steps: [
      conceptStep("u0-l1-s1", "تفاوت اثبات روی کاغذ و اثبات صوری", "چرا اثبات ماشین‌بررسی‌شده مهم است؟"),
      tacticSelectStep("u0-l1-s2"),
      goalPredictStep("u0-l1-s3"),
      fillBlankStep("u0-l1-s4"),
      codeWriteStep("u0-l1-s5"),
    ],
  },
  {
    id: "lesson-unit-0-exam",
    unit_id: "unit-0",
    slug: "unit-0-exam",
    order_index: 2,
    title: "آزمون فصل ۰",
    short_title: "آزمون فصل ۰",
    summary: "جمع‌بندی مفاهیم آغازین Lean 4.",
    xp_reward: 40,
    lesson_kind: "exam",
    coming_soon: false,
    is_published: true,
    steps: [
      conceptStep("u0-exam-s1", "مرور فصل ۰", "اثبات صوری چه تفاوتی با اثبات روی کاغذ دارد؟"),
      tacticSelectStep("u0-exam-s2"),
    ],
  },
  {
    id: "lesson-anatomy-of-proof",
    unit_id: "unit-1",
    slug: "anatomy-of-proof",
    order_index: 1,
    title: "آناتومی یک قضیه",
    short_title: "آناتومی قضیه",
    summary: "شناخت نوع‌ها، ساختار قضیه، فرض‌ها و هدف در محیط اثبات.",
    xp_reward: 25,
    lesson_kind: "lesson",
    coming_soon: false,
    is_published: true,
    steps: [
      conceptStep("u1-l1-s1", "هر شیء یک نوع دارد", "نوع متغیر را دقیق مشخص می‌کنیم."),
      tacticSelectStep("u1-l1-s2"),
      fillBlankStep("u1-l1-s3"),
      goalPredictStep("u1-l1-s4"),
      codeWriteStep("u1-l1-s5"),
    ],
  },
  {
    id: "lesson-implication-intro",
    unit_id: "unit-1",
    slug: "implication-intro",
    order_index: 2,
    title: "استلزام و دستور intro",
    short_title: "استلزام",
    summary: "اثبات گزاره‌های شرطی با intro و exact.",
    xp_reward: 25,
    lesson_kind: "lesson",
    coming_soon: false,
    is_published: true,
    steps: [conceptStep("u1-l2-s1", "استلزام چیست؟", "اگر P آنگاه Q."), tacticSelectStep("u1-l2-s2")],
  },
  {
    id: "lesson-rewriting-rw",
    unit_id: "unit-1",
    slug: "rewriting-rw",
    order_index: 3,
    title: "بازنویسی با rw",
    short_title: "بازنویسی",
    summary: "جایگزینی عبارات برابر با دستور rw.",
    xp_reward: 25,
    lesson_kind: "lesson",
    coming_soon: false,
    is_published: true,
    steps: [conceptStep("u1-l3-s1", "دستور rw", "بازنویسی تساوی‌ها."), fillBlankStep("u1-l3-s2")],
  },
  {
    id: "lesson-unit-1-exam",
    unit_id: "unit-1",
    slug: "unit-1-exam",
    order_index: 4,
    title: "آزمون فصل ۱",
    short_title: "آزمون فصل ۱",
    summary: "جمع‌بندی مبانی و زبان Lean 4.",
    xp_reward: 45,
    lesson_kind: "exam",
    coming_soon: false,
    is_published: true,
    steps: [conceptStep("u1-exam-s1", "مرور فصل ۱", "قضیه چه بخش‌هایی دارد؟")],
  },
  {
    id: "lesson-nat-structure-succ",
    unit_id: "unit-2",
    slug: "nat-structure-succ",
    order_index: 1,
    title: "ساختار اعداد طبیعی",
    short_title: "اعداد طبیعی",
    summary: "ساختار Nat و صفر و پسین.",
    xp_reward: 30,
    lesson_kind: "lesson",
    coming_soon: false,
    is_published: true,
    steps: [conceptStep("u2-l1-s1", "Nat چیست؟", "اعداد طبیعی به‌صورت بازگشتی ساخته می‌شوند."), tacticSelectStep("u2-l1-s2")],
  },
  {
    id: "lesson-nat-induction-intro",
    unit_id: "unit-2",
    slug: "nat-induction-intro",
    order_index: 2,
    title: "آشنایی با استقرا",
    short_title: "استقرا",
    summary: "اثبات خواص اعداد طبیعی با induction.",
    xp_reward: 30,
    lesson_kind: "lesson",
    coming_soon: false,
    is_published: true,
    steps: [conceptStep("u2-l2-s1", "گام استقرا", "پایه و گام استقرایی."), fillBlankStep("u2-l2-s2")],
  },
  {
    id: "lesson-negation-and-contradiction",
    unit_id: "unit-2",
    slug: "negation-and-contradiction",
    order_index: 3,
    title: "نقیض و برهان خلف",
    short_title: "نقیض",
    summary: "کار با ¬ و اثبات با تناقض.",
    xp_reward: 30,
    lesson_kind: "lesson",
    coming_soon: false,
    is_published: true,
    steps: [conceptStep("u2-l3-s1", "نقیض", "¬P یعنی P به تناقض می‌رسد."), tacticSelectStep("u2-l3-s2")],
  },
  {
    id: "lesson-biconditional-iff",
    unit_id: "unit-2",
    slug: "biconditional-iff",
    order_index: 4,
    title: "دوجهتی (↔)",
    short_title: "دوجهتی",
    summary: "اثبات هم‌ارزی دو گزاره.",
    xp_reward: 30,
    lesson_kind: "lesson",
    coming_soon: false,
    is_published: true,
    steps: [conceptStep("u2-l4-s1", "هم‌ارزی", "برای P ↔ Q هر دو جهت را ثابت می‌کنیم."), goalPredictStep("u2-l4-s2")],
  },
  {
    id: "lesson-intermediate-have",
    unit_id: "unit-2",
    slug: "intermediate-have",
    order_index: 5,
    title: "گام‌های میانی با have",
    short_title: "گام میانی",
    summary: "ساختن لم‌های کمکی داخل اثبات.",
    xp_reward: 30,
    lesson_kind: "lesson",
    coming_soon: false,
    is_published: true,
    steps: [conceptStep("u2-l5-s1", "دستور have", "گزاره کمکی را جداگانه ثابت کنید."), tacticSelectStep("u2-l5-s2")],
  },
  {
    id: "lesson-unit-2-exam",
    unit_id: "unit-2",
    slug: "unit-2-exam",
    order_index: 6,
    title: "آزمون فصل ۲",
    short_title: "آزمون فصل ۲",
    summary: "جمع‌بندی منطق گزاره‌ای.",
    xp_reward: 50,
    lesson_kind: "exam",
    coming_soon: false,
    is_published: true,
    steps: [conceptStep("u2-exam-s1", "مرور فصل ۲", "سور عمومی چگونه اثبات می‌شود؟")],
  },
  {
    id: "lesson-coming-soon",
    unit_id: "unit-3",
    slug: "coming-soon-lesson",
    order_index: 1,
    title: "درس به‌زودی",
    short_title: "به‌زودی",
    summary: "این درس هنوز منتشر نشده است.",
    xp_reward: 25,
    lesson_kind: "lesson",
    coming_soon: true,
    is_published: true,
    steps: [conceptStep("u3-l1-s1", "به‌زودی", "این محتوا در دسترس نیست.")],
  },
];

const STARTER = "example (a : Nat) : a + 0 = a := by\n  sorry";

export const FIXTURE_EXERCISES = [
  {
    id: "ex-1",
    slug: "add-zero-right",
    title: "جمع با صفر در سمت راست",
    summary: "اثبات کنید a + 0 = a برای هر عدد طبیعی.",
    statement: "قضیه a + 0 = a را با استفاده از قوانین پایه Lean اثبات کنید.",
    difficulty: "easy",
    tactics: ["rfl", "rw"],
    xp_reward: 15,
    starter_code: STARTER,
    solution_code: "example (a : Nat) : a + 0 = a := by\n  rfl",
    is_published: true,
    created_at: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "ex-2",
    slug: "zero-add-left",
    title: "جمع با صفر در سمت چپ",
    summary: "اثبات کنید 0 + a = a.",
    statement: "قضیه 0 + a = a را اثبات کنید.",
    difficulty: "easy",
    tactics: ["rfl", "induction"],
    xp_reward: 15,
    starter_code: "example (a : Nat) : 0 + a = a := by\n  sorry",
    solution_code: "example (a : Nat) : 0 + a = a := by\n  rfl",
    is_published: true,
    created_at: "2026-12-02T10:00:00.000Z",
  },
  {
    id: "ex-3",
    slug: "add-comm",
    title: "جابجایی جمع",
    summary: "اثبات کنید a + b = b + a.",
    statement: "جابجایی جمع را روی اعداد طبیعی با استقرا اثبات کنید.",
    difficulty: "hard",
    tactics: ["induction", "rw", "simp"],
    xp_reward: 40,
    starter_code: "theorem add_comm (a b : Nat) : a + b = b + a := by\n  sorry",
    solution_code: "theorem add_comm (a b : Nat) : a + b = b + a := by\n  induction a with\n  | zero => simp\n  | succ a ih => rw [Nat.succ_add, ih, Nat.add_succ]",
    is_published: true,
    created_at: "2026-12-03T10:00:00.000Z",
  },
];

export const FIXTURE_DAILY_CHALLENGE = {
  id: "f1111111-1111-4111-8111-111111111111",
  challenge_date: "2026-01-01",
  title: "چالش روزانه: جمع و صفر",
  summary: "اثبات ساده‌ای درباره جمع با صفر.",
  statement: "قضیه a + 0 + 0 = a را اثبات کنید.",
  difficulty: "medium",
  xp_reward: 20,
  starter_code: "example (a : Nat) : a + 0 + 0 = a := by\n  sorry",
  solution_code: "example (a : Nat) : a + 0 + 0 = a := by\n  rfl",
  created_at: "2026-01-01T08:00:00.000Z",
};

export const FIXTURE_PROJECTS = [
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    owner_id: FIXTURE_USERS.second.id,
    slug: "sum-of-naturals",
    title: "جمع اعداد طبیعی",
    summary: "کتابخانه‌ای از قضایای پایه جمع روی اعداد طبیعی.",
    notes_md: "# جمع اعداد طبیعی\n\nیادداشت‌های پروژه نمونه.",
    visibility: "public",
    tags: ["number-theory", "induction"],
    forked_from_id: null,
    is_verified: true,
    last_verified_engine: "lean4",
    stars_count: 12,
    forks_count: 3,
    comments_count: 1,
    files_count: 2,
    declarations_count: 4,
    created_at: "2026-11-10T10:00:00.000Z",
    updated_at: "2026-12-10T10:00:00.000Z",
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    owner_id: FIXTURE_USERS.onboarded.id,
    slug: "logic-playground",
    title: "آزمایشگاه منطق",
    summary: "تمرین‌های منطق گزاره‌ای در Lean 4.",
    notes_md: "# آزمایشگاه منطق\n\nپروژه شخصی.",
    visibility: "public",
    tags: ["logic"],
    forked_from_id: null,
    is_verified: false,
    last_verified_engine: null,
    stars_count: 4,
    forks_count: 1,
    comments_count: 0,
    files_count: 1,
    declarations_count: 1,
    created_at: "2026-11-20T10:00:00.000Z",
    updated_at: "2026-12-05T10:00:00.000Z",
  },
  {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    owner_id: FIXTURE_USERS.admin.id,
    slug: "secret-lab",
    title: "آزمایشگاه خصوصی",
    summary: "پروژه خصوصی برای آزمایش‌های مدیریتی.",
    notes_md: "# خصوصی",
    visibility: "private",
    tags: ["sandbox"],
    forked_from_id: null,
    is_verified: false,
    last_verified_engine: null,
    stars_count: 0,
    forks_count: 0,
    comments_count: 0,
    files_count: 1,
    declarations_count: 0,
    created_at: "2026-12-01T10:00:00.000Z",
    updated_at: "2026-12-12T10:00:00.000Z",
  },
];

export const FIXTURE_PROJECT_FILES = [
  {
    id: "file-1",
    project_id: FIXTURE_PROJECTS[0].id,
    name: "Basic.lean",
    content: "theorem add_zero_right (a : Nat) : a + 0 = a := by\n  rfl\n",
    order_index: 1,
    created_at: "2026-11-10T10:00:00.000Z",
    updated_at: "2026-11-10T10:00:00.000Z",
  },
  {
    id: "file-2",
    project_id: FIXTURE_PROJECTS[0].id,
    name: "Extra.lean",
    content: "theorem zero_add_left (a : Nat) : 0 + a = a := by\n  rfl\n",
    order_index: 2,
    created_at: "2026-11-10T10:00:00.000Z",
    updated_at: "2026-11-10T10:00:00.000Z",
  },
  {
    id: "file-3",
    project_id: FIXTURE_PROJECTS[1].id,
    name: "Logic.lean",
    content: "theorem identity (P : Prop) : P → P := by\n  intro h\n  exact h\n",
    order_index: 1,
    created_at: "2026-11-20T10:00:00.000Z",
    updated_at: "2026-11-20T10:00:00.000Z",
  },
  {
    id: "file-4",
    project_id: FIXTURE_PROJECTS[2].id,
    name: "Secret.lean",
    content: "-- private\n",
    order_index: 1,
    created_at: "2026-12-01T10:00:00.000Z",
    updated_at: "2026-12-01T10:00:00.000Z",
  },
];

export const FIXTURE_PROJECT_COMMENTS = [
  {
    id: "comment-1",
    project_id: FIXTURE_PROJECTS[0].id,
    author_id: FIXTURE_USERS.onboarded.id,
    body: "قضایای مفیدی هستند، ممنون از اشتراک‌گذاری!",
    created_at: "2026-12-01T12:00:00.000Z",
    updated_at: "2026-12-01T12:00:00.000Z",
  },
];

export const POST_IDS = {
  inductionQuestion: "d1111111-1111-4111-8111-111111111111",
  stuckProof: "d2222222-2222-4222-8222-222222222222",
  sumTheorem: "d3333333-3333-4333-8333-333333333333",
} as const;

export const FIXTURE_FORUM_POSTS = [
  {
    id: "d1111111-1111-4111-8111-111111111111",
    author_id: FIXTURE_USERS.second.id,
    title: "چطور اثبات استقرایی را شروع کنم؟",
    body: "در اثبات‌های استقرایی نمی‌دانم از کجا شروع کنم. پیشنهادی دارید؟",
    lean_code: null,
    post_type: "question",
    tags: ["tactics", "induction"],
    linked_lesson_slug: null,
    linked_exercise_slug: null,
    linked_project_id: null,
    is_pinned: true,
    is_closed: false,
    accepted_answer_id: "e1111111-1111-4111-8111-111111111111",
    has_verified_proof: false,
    upvotes_count: 5,
    answers_count: 1,
    created_at: "2026-12-15T10:00:00.000Z",
    updated_at: "2026-12-15T10:00:00.000Z",
  },
  {
    id: "d2222222-2222-4222-8222-222222222222",
    author_id: FIXTURE_USERS.onboarded.id,
    title: "اثبات من روی این قضیه گیر کرد",
    body: "کد زیر را نوشتم اما Lean خطا می‌دهد و نمی‌دانم چرا.",
    lean_code: "theorem test (a : Nat) : a + 0 = a := by\n  simp\n",
    post_type: "question",
    tags: ["code-error"],
    linked_lesson_slug: "anatomy-of-proof",
    linked_exercise_slug: null,
    linked_project_id: null,
    is_pinned: false,
    is_closed: false,
    accepted_answer_id: null,
    has_verified_proof: false,
    upvotes_count: 2,
    answers_count: 0,
    created_at: "2026-12-16T10:00:00.000Z",
    updated_at: "2026-12-16T10:00:00.000Z",
  },
  {
    id: "d3333333-3333-4333-8333-333333333333",
    author_id: FIXTURE_USERS.admin.id,
    title: "قضیه جالب درباره جمع",
    body: "این قضیه را در پروژه جمع اعداد طبیعی دیدم؛ بسیار مفید است.",
    lean_code: null,
    post_type: "theorem",
    tags: ["basics"],
    linked_lesson_slug: null,
    linked_exercise_slug: null,
    linked_project_id: FIXTURE_PROJECTS[0].id,
    is_pinned: false,
    is_closed: false,
    accepted_answer_id: null,
    has_verified_proof: true,
    upvotes_count: 8,
    answers_count: 0,
    created_at: "2026-12-17T10:00:00.000Z",
    updated_at: "2026-12-17T10:00:00.000Z",
  },
];

export const FIXTURE_FORUM_ANSWERS = [
  {
    id: "e1111111-1111-4111-8111-111111111111",
    post_id: "d1111111-1111-4111-8111-111111111111",
    author_id: FIXTURE_USERS.admin.id,
    body: "ابتدا حالت پایه را بررسی کنید و سپس از فرض استقرا استفاده کنید.",
    lean_code: null,
    is_proof_verified: false,
    upvotes_count: 3,
    created_at: "2026-12-15T12:00:00.000Z",
    updated_at: "2026-12-15T12:00:00.000Z",
  },
];

export function buildUsersTable() {
  return Object.values(FIXTURE_USERS).map((u) => ({
    id: u.id,
    aud: "authenticated",
    role: "authenticated",
    email: u.email,
    password: USER_PASSWORD,
    email_confirmed: u.email !== FIXTURE_USERS.unconfirmed.email,
    created_at: "2026-11-01T09:00:00.000Z",
    updated_at: "2026-11-01T09:00:00.000Z",
    app_metadata: { provider: "email", providers: ["email"] },
    user_metadata: { full_name: u.displayName },
    identities: [
      {
        id: u.id,
        user_id: u.id,
        identity_data: { email: u.email, sub: u.id },
        provider: "email",
      },
    ],
  }));
}

export function buildProfilesTable() {
  return Object.values(FIXTURE_USERS).map((u) => ({
    id: u.id,
    display_name: u.displayName,
    avatar_url: null,
    onboarding_completed: u.onboardingCompleted,
    skill_level: u.skillLevel,
    placement_lesson_slug: null,
    reputation: u.reputation,
    role: u.role,
    xp: u.xp,
    streak: u.streak,
    last_active_date: "2026-12-20",
    created_at: "2026-11-01T09:00:00.000Z",
    updated_at: "2026-12-20T09:00:00.000Z",
  }));
}

export function createSeedTables(): Record<string, any[]> {
  // Clone deeply so each reset starts from an identical snapshot.
  const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
  return {
    units: clone(FIXTURE_UNITS),
    lessons: clone(FIXTURE_LESSONS),
    profiles: clone(buildProfilesTable()),
    lesson_completions: [
      {
        id: "lc-1",
        user_id: FIXTURE_USERS.onboarded.id,
        lesson_slug: "what-is-formal-proof",
        completed_at: "2026-12-01T10:00:00.000Z",
      },
    ],
    daily_challenges: [clone(FIXTURE_DAILY_CHALLENGE)],
    practice_exercises: clone(FIXTURE_EXERCISES),
    daily_challenge_completions: [],
    practice_completions: [],
    projects: clone(FIXTURE_PROJECTS),
    project_files: clone(FIXTURE_PROJECT_FILES),
    project_comments: clone(FIXTURE_PROJECT_COMMENTS),
    project_stars: [
      {
        id: "star-1",
        user_id: FIXTURE_USERS.onboarded.id,
        project_id: FIXTURE_PROJECTS[0].id,
        created_at: "2026-12-02T10:00:00.000Z",
      },
    ],
    forum_posts: clone(FIXTURE_FORUM_POSTS),
    forum_answers: clone(FIXTURE_FORUM_ANSWERS),
    forum_votes: [],
    forum_reports: [],
  };
}

export const MOCK_SCENARIOS = ["default", "empty"] as const;
export type MockScenario = (typeof MOCK_SCENARIOS)[number];
