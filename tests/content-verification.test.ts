import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  collectContentErrors,
  extractIconMapSlugs,
  extractLessonsFromSql,
  extractSummaryUpdateSlugs,
  validateLessonKinds,
  validateDailyFallbacks,
  validateLessonOrders,
  validateReferenceSlugs,
  validateSummaryMigrationSql,
  type ExtractedLesson,
} from "../scripts/verify-content";
import type { GeneratedCodingChallenge } from "@/engine/practice-schema";

describe("content verification", () => {
  it("seeded lessons, alpha renaming checks and practice exercises have no errors", () => {
    const originalLog = console.log;
    console.log = () => {};
    try {
      assert.deepEqual(collectContentErrors(), []);
    } finally {
      console.log = originalLog;
    }
  });

  it("extracts explicit lesson_kind values and defaults to lesson", () => {
    const sql = `(
    (select id from public.units where slug = 'unit-0'),
    'unit-0-exam',
    4,
    'Exam',
    'Short',
    'Summary',
    40,
    $json$[]$json$::jsonb,
    false,
    true,
    'exam'
  ),
  (
    (select id from public.units where slug = 'unit-0'),
    'lesson-one',
    1,
    'Lesson',
    'Short',
    'Summary',
    20,
    $json$[]$json$::jsonb,
    false,
    true
  )`;
    const lessons = extractLessonsFromSql(sql);
    assert.deepEqual(
      lessons.map((lesson) => [lesson.slug, lesson.orderIndex, lesson.lessonKind]),
      [
        ["unit-0-exam", 4, "exam"],
        ["lesson-one", 1, "lesson"],
      ]
    );
  });

  it("fails when an exam loses its lesson_kind or an exam is missing", () => {
    const base: ExtractedLesson[] = [];
    for (let unit = 0; unit < 6; unit++) {
      base.push({
        unitSlug: `unit-${unit}`,
        slug: `unit-${unit}-exam`,
        orderIndex: 10,
        title: "Exam",
        comingSoon: false,
        lessonKind: "exam",
        stepsJson: "[]",
      });
    }
    base.push({
      unitSlug: "unit-0",
      slug: "intro",
      orderIndex: 1,
      title: "Intro",
      comingSoon: false,
      lessonKind: "lesson",
      stepsJson: "[]",
    });
    assert.deepEqual(validateLessonKinds(base), []);

    const downgraded = base.map((lesson) =>
      lesson.slug === "unit-2-exam"
        ? { ...lesson, lessonKind: "lesson" as const }
        : lesson
    );
    const downgradedErrors = validateLessonKinds(downgraded);
    assert.ok(
      downgradedErrors.some((error) => error.includes("unit-2-exam")),
      "Expected an error naming the downgraded exam"
    );
    assert.ok(
      downgradedErrors.some((error) =>
        error.includes("Expected exactly 6 live exams")
      )
    );

    const missing = base.filter((lesson) => lesson.slug !== "unit-4-exam");
    const missingErrors = validateLessonKinds(missing);
    assert.ok(
      missingErrors.some((error) => error.includes("unit-4-exam")),
      "Expected an error naming the missing exam"
    );
    assert.ok(
      missingErrors.some((error) => error.includes("Expected exactly 1 live exam in unit-4"))
    );
  });

  it("fails when a non-exam lesson is marked as an exam", () => {
    const lessons: ExtractedLesson[] = [
      ...Array.from({ length: 6 }, (_, unit) => ({
        unitSlug: `unit-${unit}`,
        slug: `unit-${unit}-exam`,
        orderIndex: 10,
        title: "Exam",
        comingSoon: false,
        lessonKind: "exam" as const,
        stepsJson: "[]",
      })),
      {
        unitSlug: "unit-0",
        slug: "intro",
        orderIndex: 1,
        title: "Intro",
        comingSoon: false,
        lessonKind: "exam" as const,
        stepsJson: "[]",
      },
    ];
    const errors = validateLessonKinds(lessons);
    assert.ok(
      errors.some((error) =>
        error.includes("Non-exam lesson \"intro\" must not have lesson_kind 'exam'")
      )
    );
  });

  it("fails on duplicate live order_index and placeholder conflicts", () => {
    const lesson = (
      overrides: Partial<ExtractedLesson> & Pick<ExtractedLesson, "slug" | "orderIndex">
    ): ExtractedLesson => ({
      unitSlug: "unit-3",
      title: "Lesson",
      comingSoon: false,
      lessonKind: "lesson",
      stepsJson: "[]",
      ...overrides,
    });
    assert.deepEqual(
      validateLessonOrders([
        lesson({ slug: "a", orderIndex: 1 }),
        lesson({ slug: "b", orderIndex: 2 }),
        lesson({
          slug: "placeholder",
          orderIndex: 3,
          comingSoon: true,
        }),
      ]),
      []
    );

    const duplicateErrors = validateLessonOrders([
      lesson({ slug: "a", orderIndex: 1 }),
      lesson({ slug: "b", orderIndex: 1 }),
    ]);
    assert.ok(
      duplicateErrors.some((error) =>
        error.includes('Duplicate live order_index 1 in unit-3: "a" and "b"')
      )
    );

    const placeholderErrors = validateLessonOrders([
      lesson({ slug: "a", orderIndex: 1 }),
      lesson({
        slug: "old-placeholder",
        orderIndex: 1,
        comingSoon: true,
      }),
      lesson({
        slug: "a",
        orderIndex: 9,
        comingSoon: true,
      }),
    ]);
    assert.ok(
      placeholderErrors.some((error) =>
        error.includes(
          'Placeholder lesson "old-placeholder" shares order_index 1 with live lesson "a" in unit-3'
        )
      )
    );
    assert.ok(
      placeholderErrors.some((error) =>
        error.includes(
          'Placeholder lesson "a" shares a slug with a live lesson'
        )
      )
    );
  });

  it("cross-checks onboarding and icon slugs against live lessons", () => {
    const iconSource = `const LESSON_ICON_MAP: Record<string, LucideIcon> = {
  // comment
  "intro": Equal,
  "unit-0-exam": GraduationCap,
};

const OTHER = 1;`;
    assert.deepEqual(extractIconMapSlugs(iconSource), ["intro", "unit-0-exam"]);
    assert.deepEqual(
      validateReferenceSlugs(
        ["intro", "unit-0-exam"],
        ["intro"],
        ["intro", "unit-0-exam"]
      ),
      []
    );

    const errors = validateReferenceSlugs(
      ["intro", "unit-0-exam"],
      ["intro", "missing-target", "missing-fallback"],
      ["intro", "stale-icon"]
    );
    assert.ok(
      errors.some((error) =>
        error.includes('Onboarding references unknown lesson slug "missing-target"')
      )
    );
    assert.ok(
      errors.some((error) =>
        error.includes('Onboarding references unknown lesson slug "missing-fallback"')
      )
    );
    assert.ok(
      errors.some((error) =>
        error.includes('Lesson icon map references unknown lesson slug "stale-icon"')
      )
    );
    assert.ok(
      errors.some((error) =>
        error.includes('Live lesson "unit-0-exam" has no icon map entry')
      )
    );
  });

  it("validates daily fallback coverage and uniqueness against exercises", () => {
    const make = (
      difficulty: GeneratedCodingChallenge["difficulty"],
      index: number
    ): GeneratedCodingChallenge => ({
      title: `چالش نمونه ${index}`,
      summary: "خلاصه‌ای کوتاه برای آزمون",
      statement: "برای هر $a$ ثابت کنید $a + 0 = a$.",
      difficulty,
      starter_code: `theorem daily_test_${index} (a : Nat) : a + 0 = a := by\n  sorry`,
      solution_code: `theorem daily_test_${index} (a : Nat) : a + 0 = a := by\n  rw [Nat.add_zero]`,
    });
    const four = [
      make("easy", 1),
      make("medium", 2),
      make("hard", 3),
      make("expert", 4),
    ];
    const exercises = [
      {
        title: "تمرین مجزا",
        starterCode: "theorem ex_other (a : Nat) : a = a := by\n  sorry",
      },
    ];
    assert.deepEqual(validateDailyFallbacks(four, exercises), []);

    const duplicateTitle = four.map((fallback, index) =>
      index === 1 ? { ...fallback, title: four[0].title } : fallback
    );
    assert.ok(
      validateDailyFallbacks(duplicateTitle, exercises).some((error) =>
        error.includes("Duplicate daily fallback title")
      )
    );

    const duplicateTheorem = four.map((fallback, index) =>
      index === 1
        ? {
            ...fallback,
            starter_code: four[0].starter_code,
            solution_code: four[0].solution_code,
          }
        : fallback
    );
    assert.ok(
      validateDailyFallbacks(duplicateTheorem, exercises).some((error) =>
        error.includes("Duplicate daily fallback theorem")
      )
    );

    const collisions = validateDailyFallbacks(four, [
      {
        title: four[0].title,
        starterCode: "theorem daily_test_1 (a : Nat) : a = a := by\n  sorry",
      },
    ]);
    assert.ok(
      collisions.some((error) =>
        error.includes("duplicates a practice exercise title")
      )
    );
    assert.ok(
      collisions.some((error) =>
        error.includes("duplicates a practice exercise theorem")
      )
    );

    const missingTier = validateDailyFallbacks(four.slice(0, 3), exercises);
    assert.ok(
      missingTier.some((error) => error.includes('no "expert" challenge'))
    );
  });

  it("extracts summary update slugs for units and lessons", () => {
    const sql = `update public.units as u
set summary = v.summary
from (
  values
    ('unit-0', 'one'),
    ('unit-1', 'two')
) as v(slug, summary)
where u.slug = v.slug;
update public.lessons as l
set summary = v.summary
from (
  values
    ('intro', 'a'),
    ('unit-0-exam', 'b')
) as v(slug, summary)
where l.slug = v.slug;`;
    assert.deepEqual(extractSummaryUpdateSlugs(sql, "units"), [
      "unit-0",
      "unit-1",
    ]);
    assert.deepEqual(extractSummaryUpdateSlugs(sql, "lessons"), [
      "intro",
      "unit-0-exam",
    ]);
  });

  it("validates summary update slugs against live units and lessons", () => {
    const sql = `update public.units as u
set summary = v.summary
from (
  values
    ('unit-0', 'one'),
    ('unit-1', 'two')
) as v(slug, summary)
where u.slug = v.slug;
update public.lessons as l
set summary = v.summary
from (
  values
    ('intro', 'a'),
    ('unit-0-exam', 'b')
) as v(slug, summary)
where l.slug = v.slug;`;
    assert.deepEqual(
      validateSummaryMigrationSql(
        sql,
        ["intro", "unit-0-exam"],
        ["unit-0", "unit-1"],
        "summary.sql"
      ),
      []
    );

    const unknownErrors = validateSummaryMigrationSql(
      sql,
      ["intro"],
      ["unit-0"],
      "summary.sql"
    );
    assert.ok(
      unknownErrors.some((error) => error.includes('unknown unit slug "unit-1"'))
    );
    assert.ok(
      unknownErrors.some((error) =>
        error.includes('unknown lesson slug "unit-0-exam"')
      )
    );
    const missingErrors = validateSummaryMigrationSql(
      sql,
      ["intro", "unit-0-exam", "extra-live"],
      ["unit-0", "unit-1", "unit-2"],
      "summary.sql"
    );
    assert.ok(
      missingErrors.some((error) =>
        error.includes('Live unit "unit-2" has no summary update')
      )
    );
    assert.ok(
      missingErrors.some((error) =>
        error.includes('Live lesson "extra-live" has no summary update')
      )
    );

    const duplicateSql = `update public.units as u
set summary = v.summary
from (
  values
    ('unit-0', 'one'),
    ('unit-0', 'two')
) as v(slug, summary)
where u.slug = v.slug;`;
    const duplicateErrors = validateSummaryMigrationSql(
      duplicateSql,
      [],
      ["unit-0"],
      "summary.sql"
    );
    assert.ok(
      duplicateErrors.some((error) =>
        error.includes('Duplicate unit summary update for "unit-0"')
      )
    );
  });
});
