import type { Metadata } from "next";
import { CurriculumRoadmap } from "@/app/(app)/learn/_components/curriculum-roadmap";
import type { RoadmapUnitItem } from "@/app/(app)/learn/_components/roadmap-types";
import { getPublishedCurriculum } from "@/lib/curriculum";

export const metadata: Metadata = {
  title: "مسیر یادگیری | برهان",
  description: "نقشهٔ راه تعاملی یادگیری اثبات قضایای ریاضی به زبان فارسی.",
};

export default async function LearnRoadmapPage() {
  const { units, playableSlugs, totalPlayableCount } =
    await getPublishedCurriculum();

  const roadmapUnits: RoadmapUnitItem[] = units.map((unit) => ({
    id: unit.id,
    order: unit.order,
    title: unit.title,
    summary: unit.summary,
    comingSoon: unit.comingSoon,
    lessons: unit.lessons.map((lesson) => ({
      id: lesson.id,
      slug: lesson.slug,
      order: lesson.order,
      title: lesson.title,
      shortTitle: lesson.shortTitle,
      summary: lesson.summary,
      comingSoon: lesson.comingSoon || undefined,
    })),
  }));

  return (
    <CurriculumRoadmap
      units={roadmapUnits}
      playableSlugs={playableSlugs}
      totalPlayableCount={totalPlayableCount}
    />
  );
}
