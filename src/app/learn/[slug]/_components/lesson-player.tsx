"use client";

import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  LessonCompleteCard,
  type NextLessonLink,
} from "@/app/learn/[slug]/_components/lesson-complete-card";
import { ProofPlayer } from "@/components/proof-player/proof-player";
import { resolveJumpTargetSlug } from "@/engine/progress-store";
import type { Lesson } from "@/engine/schema";
import { useProgress } from "@/engine/use-progress";

export interface LessonPlayerProps {
  lesson: Lesson;
  nextLesson: NextLessonLink | null;
  playableSlugs: readonly string[];
}

interface CompletionReward {
  readonly xpEarned: number;
  readonly isFirstCompletion: boolean;
}

type JumpUnlockStatus = "idle" | "pending" | "success" | "failed";

export function LessonPlayer({
  lesson,
  nextLesson,
  playableSlugs,
}: LessonPlayerProps) {
  const searchParams = useSearchParams();
  const jumpToSlug = resolveJumpTargetSlug(
    lesson.slug,
    searchParams.get("jumpTo"),
    playableSlugs
  );

  const isJumpMode =
    Boolean(jumpToSlug) && lesson.steps.some((step) => step.type !== "concept");

  const effectiveLesson = useMemo<Lesson>(() => {
    if (!isJumpMode) return lesson;
    return {
      ...lesson,
      title: `آزمون میان‌بر • ${lesson.title}`,
      steps: lesson.steps.filter((step) => step.type !== "concept"),
    };
  }, [lesson, isJumpMode]);

  const { completeLesson, unlockViaUnitExam, effectiveStreak } =
    useProgress(playableSlugs);
  const [reward, setReward] = useState<CompletionReward>({
    xpEarned: lesson.xpReward,
    isFirstCompletion: true,
  });
  const [syncError, setSyncError] = useState("");
  const [jumpUnlockStatus, setJumpUnlockStatus] =
    useState<JumpUnlockStatus>("idle");

  const handleComplete = useCallback(() => {
    setSyncError("");
    const result = completeLesson(lesson.slug, lesson.xpReward);
    setReward({
      xpEarned: result.xpEarned,
      isFirstCompletion: result.isFirstCompletion,
    });
    void result.persisted?.then((ok) => {
      if (!ok) {
        setSyncError(
          "ذخیره پیشرفت روی سرور انجام نشد و پیشرفت این درس بازگردانده شد. اتصال خود را بررسی کنید و دوباره تلاش کنید."
        );
      }
    });

    if (isJumpMode && jumpToSlug) {
      setJumpUnlockStatus("pending");
      void unlockViaUnitExam(jumpToSlug, lesson.slug)
        .then((unlocked) => {
          setJumpUnlockStatus(unlocked ? "success" : "failed");
        })
        .catch(() => {
          setJumpUnlockStatus("failed");
        });
    }
  }, [isJumpMode, jumpToSlug, unlockViaUnitExam, completeLesson, lesson.slug, lesson.xpReward]);

  return (
    <ProofPlayer
      key={effectiveLesson.id}
      lesson={effectiveLesson}
      closeHref="/learn"
      closeAriaLabel="خروج و بازگشت به مسیر یادگیری"
      finishLabel={isJumpMode ? "تایید و بازگشایی فصل" : "پایان درس"}
      communityAskHref={`/community/new?lesson=${encodeURIComponent(lesson.slug)}`}
      onComplete={handleComplete}
      renderCompleted={({ summary, onRestart }) => (
        <LessonCompleteCard
          lessonTitle={effectiveLesson.title}
          summary={summary}
          xpEarned={reward.xpEarned}
          isFirstCompletion={reward.isFirstCompletion}
          streak={effectiveStreak}
          nextLesson={nextLesson}
          jumpTargetSlug={isJumpMode ? jumpToSlug : null}
          jumpUnlockStatus={
            jumpUnlockStatus === "idle" ? "pending" : jumpUnlockStatus
          }
          syncError={syncError}
          onRestart={onRestart}
        />
      )}
    />
  );
}
