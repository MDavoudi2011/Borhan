"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { RoadmapSidebar, type RoadmapSidebarUnitItem } from "@/app/(app)/learn/_components/roadmap-sidebar";
import { RoadmapTopBar } from "@/app/(app)/learn/_components/roadmap-top-bar";
import type {
  LessonNodeState,
  RoadmapLessonItem,
  RoadmapUnitItem,
} from "@/app/(app)/learn/_components/roadmap-types";
import {
  UnitBanner,
  type UnitBannerStatus,
} from "@/app/(app)/learn/_components/unit-banner";
import { WindingPath } from "@/app/(app)/learn/_components/winding-path";
import { LearnPageSkeleton } from "@/components/ui/page-skeletons";
import { useProgress } from "@/engine/use-progress";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface CurriculumRoadmapProps {
  units: readonly RoadmapUnitItem[];
  playableSlugs: readonly string[];
  totalPlayableCount: number;
}

type OffscreenDirection = "above" | "below" | null;

export function CurriculumRoadmap({
  units,
  playableSlugs,
  totalPlayableCount,
}: CurriculumRoadmapProps) {
  const {
    progress,
    effectiveStreak,
    completedCount,
    masteredCount,
    activeLessonSlug,
    isHydrated,
    isLessonCompleted,
    isLessonMastered,
    isLessonUnlocked,
  } = useProgress(playableSlugs);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [offscreenDir, setOffscreenDir] = useState<OffscreenDirection>(null);
  const unitRefs = useRef<Record<string, HTMLElement | null>>({});
  const activeNodeElRef = useRef<HTMLDivElement | null>(null);
  const hasAutoScrolledRef = useRef(false);

  const setActiveNodeRef = useCallback((el: HTMLDivElement | null) => {
    activeNodeElRef.current = el;
  }, []);

  const activeUnitInfo = useMemo(() => {
    if (!activeLessonSlug) return { index: -1, id: null as string | null };
    const index = units.findIndex(
      (u) => !u.comingSoon && u.lessons.some((l) => l.slug === activeLessonSlug)
    );
    return { index, id: index >= 0 ? units[index].id : null };
  }, [units, activeLessonSlug]);

  const activeLessonGlobalIndex = activeLessonSlug
    ? playableSlugs.indexOf(activeLessonSlug)
    : -1;

  // Smart auto-scroll once per mount after hydration when active lesson is beyond Unit 0
  useEffect(() => {
    if (!isHydrated || hasAutoScrolledRef.current) return;
    hasAutoScrolledRef.current = true;

    const shouldScroll =
      activeUnitInfo.index > 0 || activeLessonGlobalIndex >= 3;
    if (!shouldScroll) return;

    const targetEl =
      activeNodeElRef.current ??
      (activeUnitInfo.id ? unitRefs.current[activeUnitInfo.id] : null);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "instant", block: "center" });
    }
  }, [
    isHydrated,
    activeUnitInfo.id,
    activeUnitInfo.index,
    activeLessonGlobalIndex,
  ]);

  // Show floating jump pill ONLY when active lesson/unit is scrolled offscreen
  useEffect(() => {
    if (!isHydrated || !activeUnitInfo.id) return;
    const targetEl =
      activeNodeElRef.current ?? unitRefs.current[activeUnitInfo.id];
    if (!targetEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setOffscreenDir(null);
        } else {
          setOffscreenDir(entry.boundingClientRect.top < 0 ? "above" : "below");
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(targetEl);
    return () => observer.disconnect();
  }, [isHydrated, activeUnitInfo.id, activeLessonSlug]);

  useEffect(() => {
    if (!selectedNodeId) return;

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") setSelectedNodeId(null);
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

  function resolveLessonState(
    lesson: RoadmapLessonItem,
    unitIndex: number,
    lessonIndex: number,
    prevUnitExamSlug: string | null
  ): LessonNodeState {
    if (lesson.comingSoon) return "coming-soon";
    if (isLessonCompleted(lesson.slug)) return "completed";
    if (activeLessonSlug && lesson.slug === activeLessonSlug) return "current";
    if (isLessonUnlocked(lesson.slug)) return "available";
    if (unitIndex > 0 && lessonIndex === 0 && prevUnitExamSlug) {
      return "jump-ahead";
    }
    return "locked";
  }

  function handleSelectNode(lessonId: string): void {
    setSelectedNodeId((prev) => (prev === lessonId ? null : lessonId));
  }

  function handleJumpToActive(): void {
    const targetEl =
      activeNodeElRef.current ??
      (activeUnitInfo.id ? unitRefs.current[activeUnitInfo.id] : null);
    targetEl?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  if (!isHydrated) {
    return <LearnPageSkeleton />;
  }

  const sidebarUnits: RoadmapSidebarUnitItem[] = units.map((unit) => {
    const playable = unit.comingSoon
      ? []
      : unit.lessons.filter((item) => !item.comingSoon);
    const mastered = playable.filter((item) => isLessonMastered(item.slug)).length;
    const active = Boolean(
      activeLessonSlug && playable.some((item) => item.slug === activeLessonSlug)
    );
    const unlocked = playable.some((item) => isLessonUnlocked(item.slug));
    return {
      id: unit.id,
      order: unit.order,
      title: unit.title,
      comingSoon: unit.comingSoon,
      masteredCount: mastered,
      totalCount: playable.length,
      active,
      locked: !unit.comingSoon && !unlocked,
    };
  });

  return (
    <div className="bg-roadmap-canvas flex flex-1 flex-col">
      <h1 className="sr-only">مسیر یادگیری</h1>
      <RoadmapTopBar
        completedCount={masteredCount}
        totalPlayableCount={totalPlayableCount}
        streak={effectiveStreak}
        xp={progress.xp}
      />

      <main className="animate-page-enter mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-start gap-8 px-4 pt-6 pb-24 sm:px-6 sm:pt-8 lg:grid-cols-[324px_minmax(0,1fr)] lg:px-8">
        <RoadmapSidebar
          completedCount={masteredCount}
          totalPlayableCount={totalPlayableCount}
          streak={effectiveStreak}
          xp={progress.xp}
          activeLessonSlug={activeLessonSlug}
          units={sidebarUnits}
          onJumpToUnit={(unitId) => {
            unitRefs.current[unitId]?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }}
        />

        <div className="flex w-full min-w-0 flex-col gap-8">
        {units.map((unit, index) => {
          const playableInUnit = unit.comingSoon
            ? []
            : unit.lessons.filter((item) => !item.comingSoon);
          const masteredInUnit = playableInUnit.filter((item) =>
            isLessonMastered(item.slug)
          ).length;
          const allMasteredInUnit =
            playableInUnit.length > 0 &&
            masteredInUnit === playableInUnit.length;
          const hasAnyUnlockedInUnit = playableInUnit.some((item) =>
            isLessonUnlocked(item.slug)
          );

          const activeInUnit = activeLessonSlug
            ? playableInUnit.find((item) => item.slug === activeLessonSlug)
            : undefined;

          const unitStatus: UnitBannerStatus = unit.comingSoon
            ? "coming-soon"
            : activeInUnit
              ? "active"
              : allMasteredInUnit
                ? "completed"
                : hasAnyUnlockedInUnit
                  ? "unlocked"
                  : "locked";

          const furthestUnlockedInUnit = [...playableInUnit]
            .reverse()
            .find(
              (item) =>
                !isLessonCompleted(item.slug) && isLessonUnlocked(item.slug)
            );

          const nextUnitLesson =
            activeInUnit ??
            (allMasteredInUnit ? playableInUnit[0] : furthestUnlockedInUnit);

          const prevUnit = index > 0 ? units[index - 1] : null;
          const prevUnitExamSlug =
            prevUnit && !prevUnit.comingSoon
              ? (prevUnit.lessons.find((l) => !l.comingSoon && l.isExam)?.slug ??
                  prevUnit.lessons.filter((l) => !l.comingSoon).at(-1)?.slug ??
                  null)
              : null;

          return (
            <section
              key={unit.id}
              data-unit-id={unit.id}
              ref={(el) => {
                unitRefs.current[unit.id] = el;
              }}
              aria-label={`فصل ${toPersianDigits(unit.order)}: ${unit.title}`}
              className={cn(
                "flex scroll-mt-20 flex-col gap-3",
                `unit-theme-${unit.order % 6}`
              )}
            >
              <UnitBanner
                unit={unit}
                status={unitStatus}
                completedInUnit={masteredInUnit}
                continueHref={
                  nextUnitLesson ? `/learn/${nextUnitLesson.slug}` : undefined
                }
              />

              <WindingPath
                unitIndex={index}
                unitOrder={unit.order}
                lessons={unit.lessons}
                comingSoon={unit.comingSoon}
                selectedLessonId={selectedNodeId}
                hasCompletedAny={completedCount > 0}
                prevUnitExamSlug={prevUnitExamSlug}
                getLessonState={(lesson, lessonIndex) =>
                  resolveLessonState(lesson, index, lessonIndex, prevUnitExamSlug)
                }
                onSelectLesson={handleSelectNode}
                onClosePopover={() => setSelectedNodeId(null)}
                activeNodeRef={activeInUnit ? setActiveNodeRef : undefined}
              />
            </section>
          );
        })}
        </div>
      </main>

      {offscreenDir ? (
        <button
          type="button"
          onClick={handleJumpToActive}
          className="animate-step-enter fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom)+0.75rem)] left-1/2 z-30 inline-flex min-h-[44px] -translate-x-1/2 items-center gap-1.5 rounded-full border border-primary/45 bg-card/95 px-4 text-xs font-semibold text-primary shadow-md backdrop-blur-sm transition-[color,background-color,transform] duration-150 outline-none hover:bg-accent active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring lg:bottom-6"
        >
          {offscreenDir === "above" ? (
            <ArrowUp aria-hidden="true" strokeWidth={2} className="size-3.5" />
          ) : (
            <ArrowDown aria-hidden="true" strokeWidth={2} className="size-3.5" />
          )}
          <span>پرش به درس فعلی</span>
        </button>
      ) : null}
    </div>
  );
}
