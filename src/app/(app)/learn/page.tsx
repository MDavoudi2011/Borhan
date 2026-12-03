import type { Metadata } from "next";
import { CurriculumRoadmap } from "@/app/(app)/learn/_components/curriculum-roadmap";
import type {
  RoadmapLessonItem,
  RoadmapUnitItem,
} from "@/app/(app)/learn/_components/roadmap-types";
import { getLessonBySlug, LESSONS, UNITS } from "@/content";

export const metadata: Metadata = {
  title: "مسیر یادگیری | برهان",
  description: "نقشهٔ راه تعاملی یادگیری اثبات قضایای ریاضی به زبان فارسی.",
};

function buildRoadmapUnits(): RoadmapUnitItem[] {
  return UNITS.map((unit) => {
    const playableItems: RoadmapLessonItem[] = unit.lessonSlugs.flatMap(
      (slug) => {
        const lesson = getLessonBySlug(slug);
        if (!lesson) return [];
        return [
          {
            id: lesson.id,
            slug: lesson.slug,
            order: lesson.order,
            title: lesson.title,
            shortTitle: lesson.shortTitle ?? lesson.title,
            summary: lesson.summary,
          },
        ];
      }
    );

    const upcomingItems: RoadmapLessonItem[] = unit.upcomingLessons.map(
      (item) => ({
        id: item.id,
        slug: item.slug,
        order: item.order,
        title: item.title,
        shortTitle: item.shortTitle ?? item.title,
        summary: item.summary,
        comingSoon: true,
      })
    );

    return {
      id: unit.id,
      order: unit.order,
      title: unit.title,
      summary: unit.summary,
      comingSoon: unit.comingSoon,
      lessons: [...playableItems, ...upcomingItems],
    };
  });
}

export default function LearnRoadmapPage() {
  const units = buildRoadmapUnits();

  return (
    <CurriculumRoadmap
      units={units}
      totalPlayableCount={LESSONS.length}
    />
  );
}
