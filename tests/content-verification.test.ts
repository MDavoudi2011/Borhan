import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  collectContentErrors,
  extractLessonsFromSql,
  validateLessonKinds,
  type ExtractedLesson,
} from "../scripts/verify-content";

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
      lessons.map((lesson) => [lesson.slug, lesson.lessonKind]),
      [
        ["unit-0-exam", "exam"],
        ["lesson-one", "lesson"],
      ]
    );
  });

  it("fails when an exam loses its lesson_kind or an exam is missing", () => {
    const base: ExtractedLesson[] = [];
    for (let unit = 0; unit < 6; unit++) {
      base.push({
        unitSlug: `unit-${unit}`,
        slug: `unit-${unit}-exam`,
        title: "Exam",
        comingSoon: false,
        lessonKind: "exam",
        stepsJson: "[]",
      });
    }
    base.push({
      unitSlug: "unit-0",
      slug: "intro",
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
        title: "Exam",
        comingSoon: false,
        lessonKind: "exam" as const,
        stepsJson: "[]",
      })),
      {
        unitSlug: "unit-0",
        slug: "intro",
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
});
