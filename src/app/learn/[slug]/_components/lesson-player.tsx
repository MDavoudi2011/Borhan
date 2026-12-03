"use client";

import { useCallback, useState } from "react";
import {
  LessonCompleteCard,
  type NextLessonLink,
} from "@/app/learn/[slug]/_components/lesson-complete-card";
import { ProofPlayer } from "@/components/proof-player/proof-player";
import type { Lesson } from "@/engine/schema";
import { useProgress } from "@/engine/use-progress";

export interface LessonPlayerProps {
  lesson: Lesson;
  nextLesson: NextLessonLink | null;
}

interface CompletionReward {
  readonly xpEarned: number;
  readonly isFirstCompletion: boolean;
}

export function LessonPlayer({ lesson, nextLesson }: LessonPlayerProps) {
  const { completeLesson, effectiveStreak } = useProgress();
  const [reward, setReward] = useState<CompletionReward>({
    xpEarned: lesson.xpReward,
    isFirstCompletion: true,
  });

  const handleComplete = useCallback(() => {
    const result = completeLesson(lesson.slug, lesson.xpReward);
    setReward({
      xpEarned: result.xpEarned,
      isFirstCompletion: result.isFirstCompletion,
    });
  }, [completeLesson, lesson.slug, lesson.xpReward]);

  return (
    <ProofPlayer
      lesson={lesson}
      closeHref="/learn"
      closeAriaLabel="خروج و بازگشت به مسیر یادگیری"
      finishLabel="پایان درس"
      onComplete={handleComplete}
      renderCompleted={({ summary, onRestart }) => (
        <LessonCompleteCard
          lessonTitle={lesson.title}
          summary={summary}
          xpEarned={reward.xpEarned}
          isFirstCompletion={reward.isFirstCompletion}
          streak={effectiveStreak}
          nextLesson={nextLesson}
          onRestart={onRestart}
        />
      )}
    />
  );
}
