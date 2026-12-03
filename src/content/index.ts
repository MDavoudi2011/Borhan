import { CURRICULUM_UNITS, PLAYABLE_LESSONS } from "@/content/curriculum";
import type { Lesson, Unit } from "@/engine/schema";

export const UNITS: readonly Unit[] = CURRICULUM_UNITS;
export const LESSONS: readonly Lesson[] = PLAYABLE_LESSONS;

export const ORDERED_PLAYABLE_SLUGS: readonly string[] = CURRICULUM_UNITS.flatMap(
  (unit) => (unit.comingSoon ? [] : unit.lessonSlugs)
);

const LESSONS_BY_SLUG = new Map<string, Lesson>(
  LESSONS.map((lesson) => [lesson.slug, lesson])
);

export function getLessonBySlug(slug: string): Lesson | undefined {
  return LESSONS_BY_SLUG.get(slug);
}

export function getNextLesson(currentSlug: string): Lesson | null {
  const index = ORDERED_PLAYABLE_SLUGS.indexOf(currentSlug);
  if (index === -1 || index + 1 >= ORDERED_PLAYABLE_SLUGS.length) {
    return null;
  }
  return LESSONS_BY_SLUG.get(ORDERED_PLAYABLE_SLUGS[index + 1]) ?? null;
}

export function getAllLessonSlugs(): string[] {
  return [...ORDERED_PLAYABLE_SLUGS];
}
