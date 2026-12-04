"use client";

import { useEffect, useState } from "react";
import { RoadmapTopBar } from "@/app/(app)/learn/_components/roadmap-top-bar";
import type {
  LessonNodeState,
  RoadmapLessonItem,
  RoadmapUnitItem,
} from "@/app/(app)/learn/_components/roadmap-types";
import { UnitBanner } from "@/app/(app)/learn/_components/unit-banner";
import { WindingPath } from "@/app/(app)/learn/_components/winding-path";
import { Separator } from "@/components/ui/separator";
import { useProgress } from "@/engine/use-progress";
import { toPersianDigits } from "@/lib/format";

export interface CurriculumRoadmapProps {
  units: readonly RoadmapUnitItem[];
  playableSlugs: readonly string[];
  totalPlayableCount: number;
}

export function CurriculumRoadmap({
  units,
  playableSlugs,
  totalPlayableCount,
}: CurriculumRoadmapProps) {
  const {
    progress,
    effectiveStreak,
    completedCount,
    isLessonCompleted,
    isLessonUnlocked,
  } = useProgress(playableSlugs);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedNodeId) return;

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        setSelectedNodeId(null);
      }
    }

    function handlePointerDown(event: PointerEvent): void {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest("[data-node-popover='true']") ||
        target.closest("[data-node-trigger='true']")
      ) {
        return;
      }
      setSelectedNodeId(null);
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [selectedNodeId]);

  function resolveLessonState(lesson: RoadmapLessonItem): LessonNodeState {
    if (lesson.comingSoon) return "coming-soon";
    if (isLessonCompleted(lesson.slug)) return "completed";
    if (isLessonUnlocked(lesson.slug)) return "current";
    return "locked";
  }

  function handleSelectNode(lessonId: string): void {
    setSelectedNodeId((prev) => (prev === lessonId ? null : lessonId));
  }

  return (
    <div className="flex flex-1 flex-col">
      <RoadmapTopBar
        completedCount={completedCount}
        totalPlayableCount={totalPlayableCount}
        streak={effectiveStreak}
        xp={progress.xp}
      />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-6 pb-24 sm:px-6 sm:pt-8">
        {units.map((unit, index) => {
          const playableInUnit = unit.comingSoon
            ? []
            : unit.lessons.filter((item) => !item.comingSoon);
          const completedInUnit = playableInUnit.filter((item) =>
            isLessonCompleted(item.slug)
          ).length;
          const nextUnitLesson =
            playableInUnit.find(
              (item) =>
                !isLessonCompleted(item.slug) && isLessonUnlocked(item.slug)
            ) ??
            (playableInUnit.length > 0 &&
            playableInUnit.every((item) => isLessonCompleted(item.slug))
              ? playableInUnit[0]
              : undefined);

          return (
            <section
              key={unit.id}
              aria-label={`فصل ${toPersianDigits(unit.order)}: ${unit.title}`}
              className="flex flex-col gap-4"
            >
              {index > 0 ? <Separator className="my-2" /> : null}

              <UnitBanner
                unit={unit}
                completedInUnit={completedInUnit}
                continueHref={
                  nextUnitLesson ? `/learn/${nextUnitLesson.slug}` : undefined
                }
              />

              <WindingPath
                lessons={unit.lessons}
                comingSoon={unit.comingSoon}
                selectedLessonId={selectedNodeId}
                hasCompletedAny={completedCount > 0}
                getLessonState={resolveLessonState}
                onSelectLesson={handleSelectNode}
                onClosePopover={() => setSelectedNodeId(null)}
              />
            </section>
          );
        })}
      </main>
    </div>
  );
}
