import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { APP_NAV_TABS, APP_TOP_NAV_TABS, isAppTabActive } from "@/data/navigation";
import { ONBOARDING_LEVELS, PLACEMENT_QUESTIONS } from "@/data/onboarding";
import { DIFFICULTY_LABELS, DIFFICULTY_ORDER, PRACTICE_COPY } from "@/data/practice";
import {
  PROJECT_SCOPES,
  PROJECT_SORTS,
  PROJECT_TAGS,
  PROJECT_TEMPLATES,
  PROJECTS_COPY,
} from "@/data/projects";
import {
  COMMUNITY_COPY,
  FORUM_FILTERS,
  FORUM_POST_TYPES,
  FORUM_REPORT_REASONS,
  FORUM_TAGS,
  FORUM_TAG_LABELS,
  getVisiblePostTags,
} from "@/data/community";
import { LEADERBOARD_COPY, LEADERBOARD_TABS } from "@/data/leaderboard";
import { DAILY_CHALLENGE_FALLBACKS } from "@/data/daily-challenge-fallbacks";
import {
  getPlayableLessonSlugs,
  getPublishedCurriculum,
  getPublishedLessonResult,
  getPublishedLessonWithNext,
  setCurriculumClientForTests,
} from "@/lib/curriculum";
import { extractLessonsFromSql } from "../../scripts/verify-content";
import { createMockSupabase, type MockOp } from "../helpers/supabase";

const CURRICULUM_FILES = [
  "supabase/migrations/20261204170000_unit_0_foundations.sql",
  "supabase/migrations/20261204120000_curriculum_v2_units_1_2.sql",
  "supabase/migrations/20261204190000_curriculum_units_3_4_5.sql",
  "supabase/migrations/20261205080000_unit_exams_and_jump_rpc.sql",
  "supabase/migrations/20261205090000_polish_curriculum_summaries.sql",
];

function routeExists(href: string): boolean {
  const clean = href.split("?")[0].split("#")[0].replace(/^\/+/, "");
  if (!clean) return true;
  const pageFile = path.resolve(process.cwd(), "src/app", clean, "page.tsx");
  const groupPage = path.resolve(process.cwd(), "src/app/(app)", clean, "page.tsx");
  const marketingPage = path.resolve(process.cwd(), "src/app/(marketing)", clean, "page.tsx");
  return existsSync(pageFile) || existsSync(groupPage) || existsSync(marketingPage);
}

function liveLessonSlugs(): Set<string> {
  const slugs = new Set<string>();
  for (const file of CURRICULUM_FILES) {
    const sql = readFileSync(path.resolve(process.cwd(), file), "utf8");
    for (const lesson of extractLessonsFromSql(sql)) {
      if (!lesson.comingSoon) slugs.add(lesson.slug);
    }
  }
  return slugs;
}

function unique<T>(items: readonly T[]): boolean {
  return new Set(items).size === items.length;
}

const unitsRow = [
  { id: "u0", slug: "unit-0", order_index: 1, title: "Unit 0", summary: "", coming_soon: false },
  { id: "u1", slug: "unit-1", order_index: 2, title: "Unit 1", summary: "", coming_soon: true },
  { id: "", slug: "bad", order_index: 3, title: "Bad", summary: "", coming_soon: false },
];
const lessonsRow = [
  {
    id: "l1", unit_id: "u0", slug: "l-one", order_index: 1, title: "One",
    short_title: null, summary: "s", xp_reward: 10, lesson_kind: "lesson", coming_soon: false,
  },
  {
    id: "l2", unit_id: "u0", slug: "l-two", order_index: 2, title: "Two",
    short_title: "  Two short  ", summary: "s", xp_reward: 20, lesson_kind: "exam", coming_soon: false,
  },
  {
    id: "l3", unit_id: "u0", slug: "l-soon", order_index: 3, title: "Soon",
    short_title: null, summary: "s", xp_reward: 10, coming_soon: true,
  },
  {
    id: "l4", unit_id: "u1", slug: "l-hidden", order_index: 1, title: "Hidden",
    short_title: null, summary: "s", xp_reward: 10, coming_soon: false,
  },
  { id: "", unit_id: "u0", slug: "bad", order_index: 9, title: "Bad", summary: "s", xp_reward: 1, coming_soon: false },
];

function curriculumMock(options: {
  units?: unknown;
  lessons?: unknown;
  unitError?: { message: string } | null;
  lessonError?: { message: string } | null;
  lessonDetail?: unknown;
  parentUnit?: unknown;
} = {}) {
  const { client } = createMockSupabase({
    from: {
      units: (ops: readonly MockOp[]) => {
        if (ops.some((o) => o.op === "eq" && o.args[0] === "id")) {
          return { data: options.parentUnit ?? { id: "u0", coming_soon: false, is_published: true }, error: options.unitError ?? null };
        }
        return { data: "units" in options ? options.units : unitsRow, error: options.unitError ?? null };
      },
      lessons: (ops: readonly MockOp[]) => {
        if (ops.some((o) => o.op === "eq" && o.args[0] === "slug")) {
          return { data: options.lessonDetail ?? null, error: options.lessonError ?? null };
        }
        return { data: "lessons" in options ? options.lessons : lessonsRow, error: options.lessonError ?? null };
      },
    },
  });
  return client;
}

function conceptStep(id: string) {
  return {
    id,
    type: "concept",
    title: "Intro",
    prompt: "What is Lean?",
    body: ["Body"],
    proofState: { hypotheses: [], goal: "True", codeLines: ["by trivial"] },
  };
}

function lessonDetailRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "l1", unit_id: "u0", slug: "l-one", order_index: 1, title: "One",
    short_title: null, summary: "s", xp_reward: 10, lesson_kind: "lesson",
    coming_soon: false,
    steps: [conceptStep("s1")],
    ...overrides,
  };
}

after(() => {
  setCurriculumClientForTests(null);
});

describe("data definitions", () => {
  it("navigation tabs have real routes, unique labels and icons", () => {
    for (const tabs of [APP_NAV_TABS, APP_TOP_NAV_TABS]) {
      assert.ok(unique(tabs.map((t) => t.href)));
      assert.ok(unique(tabs.map((t) => t.label)));
      for (const tab of tabs) {
        assert.ok(tab.icon);
        assert.ok(routeExists(tab.href), `missing route for ${tab.href}`);
      }
    }
    assert.equal(isAppTabActive("/learn", "/learn"), true);
    assert.equal(isAppTabActive("/learn/intro", "/learn"), true);
    assert.equal(isAppTabActive("/learning", "/learn"), false);
    assert.equal(isAppTabActive("/practice", "/learn"), false);
  });

  it("onboarding levels reference live lessons and placement questions are valid", () => {
    const live = liveLessonSlugs();
    assert.deepEqual(ONBOARDING_LEVELS.map((l) => l.id), [1, 2, 3, 4, 5]);
    assert.ok(unique(ONBOARDING_LEVELS.map((l) => l.title)));
    for (const level of ONBOARDING_LEVELS) {
      if (level.id === 1) {
        assert.equal(level.targetLessonSlug, null);
        assert.equal(level.fallbackLessonSlug, null);
      } else {
        assert.ok(level.targetLessonSlug && live.has(level.targetLessonSlug), `unknown target ${level.targetLessonSlug}`);
        assert.ok(level.fallbackLessonSlug && live.has(level.fallbackLessonSlug), `unknown fallback ${level.fallbackLessonSlug}`);
        assert.ok(level.fallbackSkillLevel < level.id);
      }
    }
    for (const level of [2, 3, 4, 5] as const) {
      const question = PLACEMENT_QUESTIONS[level];
      assert.equal(question.levelId, level);
      assert.ok(question.options.length >= 2);
      assert.ok(unique(question.options.map((o) => o.id)));
      assert.ok(question.options.some((o) => o.id === question.correctOptionId));
      assert.ok(question.options.every((o) => o.label.trim().length > 0 && o.feedbackFa.trim().length > 0));
      assert.ok(question.proofState.goal.trim().length > 0);
    }
  });

  it("practice, project, community and leaderboard definitions are consistent", () => {
    const difficulties = ["easy", "medium", "hard", "expert"] as const;
    assert.deepEqual(Object.keys(DIFFICULTY_LABELS).sort(), [...difficulties].sort());
    assert.deepEqual(Object.keys(DIFFICULTY_ORDER).sort(), [...difficulties].sort());
    assert.ok(unique(Object.values(DIFFICULTY_LABELS)));
    const bank = PRACTICE_COPY.bank;
    assert.deepEqual(bank.filters.map((f) => f.id), ["all", ...difficulties]);
    assert.deepEqual(bank.statusFilters.map((f) => f.id), ["all", "pending", "completed"]);
    assert.deepEqual(bank.sorts.map((s) => s.value), ["newest", "oldest", "easiest", "hardest"]);
    assert.ok(unique(bank.filters.map((f) => f.label)));

    assert.ok(unique(PROJECT_TAGS.map((t) => t.slug)));
    assert.ok(unique(PROJECT_TAGS.map((t) => t.label)));
    assert.equal(PROJECT_TAGS.length, 8);
    assert.ok(unique(PROJECT_SORTS.map((s) => s.value)));
    assert.ok(unique(PROJECT_SCOPES.map((s) => s.value)));
    assert.ok(unique(PROJECT_TEMPLATES.map((t) => t.id)));
    const tagSlugs = new Set(PROJECT_TAGS.map((t) => t.slug));
    for (const template of PROJECT_TEMPLATES) {
      assert.ok(template.files.length > 0);
      assert.ok(unique(template.files.map((f) => f.name)));
      assert.ok(template.defaultTags.every((tag) => tagSlugs.has(tag)));
      assert.ok(template.notes_md.trim().length > 0);
    }
    assert.ok(PROJECTS_COPY.workspace.tabWorkspace.length > 0);

    assert.ok(unique(FORUM_TAGS.map((t) => t.slug)));
    assert.ok(unique(FORUM_TAGS.map((t) => t.label)));
    assert.deepEqual(FORUM_POST_TYPES.map((t) => t.value), ["question", "theorem", "discussion"]);
    assert.deepEqual(FORUM_FILTERS.map((f) => f.value), ["latest", "unanswered", "popular", "solved"]);
    assert.ok(unique(FORUM_REPORT_REASONS));
    for (const slug of FORUM_TAGS.map((t) => t.slug)) {
      assert.equal(FORUM_TAG_LABELS[slug], FORUM_TAGS.find((t) => t.slug === slug)?.label);
    }
    assert.ok(FORUM_TAG_LABELS["free-theorem"]);
    assert.ok(FORUM_TAG_LABELS.discussion);
    assert.deepEqual(getVisiblePostTags(["basics", "free-theorem"], "theorem"), ["basics"]);
    assert.deepEqual(getVisiblePostTags(["basics", "discussion"], "discussion"), ["basics"]);
    assert.deepEqual(getVisiblePostTags(["free-theorem", "discussion"], "question"), ["free-theorem", "discussion"]);
    assert.ok(COMMUNITY_COPY.feed.title.length > 0);

    assert.deepEqual(LEADERBOARD_TABS.map((t) => t.id), ["xp", "streak", "community"]);
    assert.ok(unique(LEADERBOARD_TABS.map((t) => t.label)));
    for (const tab of LEADERBOARD_TABS) {
      assert.ok(routeExists(tab.emptyCtaHref), `missing route ${tab.emptyCtaHref}`);
      assert.ok(tab.tipItems.length > 0);
    }
    assert.ok(LEADERBOARD_COPY.pageTitle.length > 0);
  });

  it("daily challenge fallbacks are unique and cover every difficulty", () => {
    assert.ok(DAILY_CHALLENGE_FALLBACKS.length >= 4);
    assert.ok(unique(DAILY_CHALLENGE_FALLBACKS.map((f) => f.title)));
    const difficulties = new Set(DAILY_CHALLENGE_FALLBACKS.map((f) => f.difficulty));
    for (const d of ["easy", "medium", "hard", "expert"]) {
      assert.ok(difficulties.has(d as never), `missing ${d} fallback`);
    }
    for (const fallback of DAILY_CHALLENGE_FALLBACKS) {
      assert.ok(fallback.starter_code.includes("sorry"));
      assert.ok(fallback.solution_code.includes("theorem"));
      assert.notEqual(fallback.starter_code, fallback.solution_code);
      assert.ok(fallback.statement.trim().length > 0);
    }
  });
});

describe("curriculum loader", () => {
  it("returns empty overview when Supabase env is missing", async () => {
    setCurriculumClientForTests(null);
    const overview = await getPublishedCurriculum();
    assert.deepEqual(overview, { units: [], playableSlugs: [], totalPlayableCount: 0 });
    assert.deepEqual(await getPlayableLessonSlugs(), []);
  });

  it("builds units, hides coming-soon items and skips invalid rows", async () => {
    setCurriculumClientForTests(curriculumMock() as never);
    const overview = await getPublishedCurriculum();
    assert.equal(overview.loadError, undefined);
    assert.deepEqual(overview.units.map((u) => u.slug), ["unit-0", "unit-1"]);
    assert.deepEqual(overview.units[0].lessons.map((l) => l.slug), ["l-one", "l-two", "l-soon"]);
    assert.equal(overview.units[0].lessons[0].shortTitle, "One");
    assert.equal(overview.units[0].lessons[1].shortTitle, "Two short");
    assert.equal(overview.units[0].lessons[1].isExam, true);
    assert.equal(overview.units[0].lessons[2].comingSoon, true);
    assert.equal(overview.units[1].lessons[0].comingSoon, true);
    assert.deepEqual(overview.playableSlugs, ["l-one", "l-two"]);
    assert.equal(overview.totalPlayableCount, 2);
    assert.deepEqual(await getPlayableLessonSlugs(), ["l-one", "l-two"]);
  });

  it("returns loadError when Supabase fails or returns no data", async () => {
    setCurriculumClientForTests(curriculumMock({ unitError: { message: "boom" } }) as never);
    const failed = await getPublishedCurriculum();
    assert.equal(failed.loadError, true);
    assert.deepEqual(failed.units, []);

    setCurriculumClientForTests(curriculumMock({ units: null, lessons: null }) as never);
    const empty = await getPublishedCurriculum();
    assert.equal(empty.loadError, true);
  });

  it("loads a published lesson with filtered steps and next lesson", async () => {
    setCurriculumClientForTests(curriculumMock({
      lessonDetail: lessonDetailRow({
        steps: [
          conceptStep("s1"),
          { type: "invalid-kind" },
          conceptStep("s2"),
        ],
      }),
    }) as never);
    const result = await getPublishedLessonResult("l-one");
    assert.equal(result.status, "ok");
    if (result.status !== "ok") return;
    assert.equal(result.data.lesson.slug, "l-one");
    assert.equal(result.data.lesson.steps.length, 2);
    assert.equal(result.data.lesson.xpReward, 10);
    assert.equal(result.data.lesson.isExam, false);
    assert.deepEqual(result.data.nextLesson, { slug: "l-two", title: "Two" });

    const viaHelper = await getPublishedLessonWithNext("l-one");
    assert.equal(viaHelper?.lesson.slug, "l-one");
  });

  it("returns not-found for missing lesson, invalid row, hidden unit or zero valid steps", async () => {
    setCurriculumClientForTests(curriculumMock({ lessonDetail: null }) as never);
    assert.deepEqual(await getPublishedLessonResult("missing"), { status: "not-found" });

    setCurriculumClientForTests(curriculumMock({ lessonDetail: lessonDetailRow({ id: "" }) }) as never);
    assert.deepEqual(await getPublishedLessonResult("l-one"), { status: "not-found" });

    setCurriculumClientForTests(curriculumMock({ lessonDetail: lessonDetailRow(), parentUnit: { id: "u0", coming_soon: true, is_published: true } }) as never);
    assert.deepEqual(await getPublishedLessonResult("l-one"), { status: "not-found" });

    setCurriculumClientForTests(curriculumMock({ lessonDetail: lessonDetailRow({ steps: [{ bad: true }] }) }) as never);
    assert.deepEqual(await getPublishedLessonResult("l-one"), { status: "not-found" });
    assert.equal(await getPublishedLessonWithNext("l-one"), null);
  });

  it("returns error status when lesson fetch fails", async () => {
    setCurriculumClientForTests(curriculumMock({ lessonError: { message: "boom" } }) as never);
    assert.deepEqual(await getPublishedLessonResult("l-one"), { status: "error" });
    setCurriculumClientForTests(curriculumMock({ lessonDetail: lessonDetailRow(), unitError: { message: "boom" } }) as never);
    assert.deepEqual(await getPublishedLessonResult("l-one"), { status: "error" });
  });
});
