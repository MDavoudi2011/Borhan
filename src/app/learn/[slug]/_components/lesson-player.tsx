"use client";

import { useCallback, useState } from "react";
import { LessonActionBar } from "@/app/learn/[slug]/_components/lesson-action-bar";
import {
  LessonCompleteCard,
  type NextLessonLink,
} from "@/app/learn/[slug]/_components/lesson-complete-card";
import { LessonTopBar } from "@/app/learn/[slug]/_components/lesson-top-bar";
import { StepStage } from "@/app/learn/[slug]/_components/step-stage";
import { useLessonKeyboard } from "@/app/learn/[slug]/_components/use-lesson-keyboard";
import type { Lesson } from "@/engine/schema";
import { useLessonRunner } from "@/engine/use-lesson-runner";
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

  const {
    state,
    currentStep,
    displayedProofState,
    selectedOption,
    feedback,
    progressPercent,
    canCheck,
    canAdvance,
    isLastStep,
    completionSummary,
    onSelectOption,
    onCheck,
    onAdvance,
    onToggleHint,
    onReset,
  } = useLessonRunner(lesson);

  const handleAdvance = useCallback(() => {
    if (isLastStep && canAdvance) {
      const result = completeLesson(lesson.slug, lesson.xpReward);
      setReward({
        xpEarned: result.xpEarned,
        isFirstCompletion: result.isFirstCompletion,
      });
    }
    onAdvance();
  }, [
    isLastStep,
    canAdvance,
    completeLesson,
    lesson.slug,
    lesson.xpReward,
    onAdvance,
  ]);

  useLessonKeyboard({
    isCompleted: state.isCompleted,
    status: state.status,
    currentStep,
    canAdvance,
    canCheck,
    onAdvance: handleAdvance,
    onCheck,
    onToggleHint,
    onSelectOption,
  });

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <LessonTopBar
        lessonTitle={lesson.title}
        currentStepNumber={
          state.isCompleted ? lesson.steps.length : state.stepIndex + 1
        }
        totalSteps={lesson.steps.length}
        progressPercent={progressPercent}
      />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8">
        {state.isCompleted ? (
          <LessonCompleteCard
            lessonTitle={lesson.title}
            summary={completionSummary}
            xpEarned={reward.xpEarned}
            isFirstCompletion={reward.isFirstCompletion}
            streak={effectiveStreak}
            nextLesson={nextLesson}
            onRestart={onReset}
          />
        ) : (
          <StepStage
            key={currentStep.id}
            step={currentStep}
            displayedProofState={displayedProofState}
            selectedOptionId={state.selectedOptionId}
            selectedOption={selectedOption}
            status={state.status}
            feedback={feedback}
            hintVisible={state.hintVisible}
            onSelectOption={onSelectOption}
          />
        )}
      </main>

      {!state.isCompleted ? (
        <LessonActionBar
          hasHint={Boolean(currentStep.hint)}
          hintVisible={state.hintVisible}
          status={state.status}
          canCheck={canCheck}
          canAdvance={canAdvance}
          isLastStep={isLastStep}
          onToggleHint={onToggleHint}
          onCheck={onCheck}
          onAdvance={handleAdvance}
        />
      ) : null}
    </div>
  );
}
