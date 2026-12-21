"use client";

import { useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { MessagesSquare } from "lucide-react";
import { LessonActionBar } from "@/app/learn/[slug]/_components/lesson-action-bar";
import { LessonTopBar } from "@/app/learn/[slug]/_components/lesson-top-bar";
import { StepStage } from "@/app/learn/[slug]/_components/step-stage";
import { useLessonKeyboard } from "@/app/learn/[slug]/_components/use-lesson-keyboard";
import { COMMUNITY_COPY } from "@/data/community";
import type { LessonCompletionSummary } from "@/engine/lesson-runner";
import type { Lesson } from "@/engine/schema";
import { useLessonRunner } from "@/engine/use-lesson-runner";

export interface ProofPlayerProps {
  lesson: Lesson;
  closeHref: string;
  closeAriaLabel: string;
  finishLabel?: string;
  communityAskHref?: string;
  onComplete: () => void;
  renderCompleted: (args: {
    summary: LessonCompletionSummary;
    onRestart: () => void;
  }) => React.ReactNode;
}

export function ProofPlayer({
  lesson,
  closeHref,
  closeAriaLabel,
  finishLabel = "پایان درس",
  communityAskHref,
  onComplete,
  renderCompleted,
}: ProofPlayerProps) {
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
    isChecking,
    completionSummary,
    onSelectOption,
    onCodeChange,
    onResetCode,
    onCheck,
    onAdvance,
    onToggleHint,
    onReset,
  } = useLessonRunner(lesson);

  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [state.stepIndex, state.isCompleted]);

  const handleAdvance = useCallback(() => {
    if (isLastStep && canAdvance) {
      onComplete();
    }
    onAdvance();
  }, [isLastStep, canAdvance, onComplete, onAdvance]);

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
        closeHref={closeHref}
        closeAriaLabel={closeAriaLabel}
      />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-3.5 py-4 sm:px-6 sm:py-8">
        {state.isCompleted ? (
          renderCompleted({ summary: completionSummary, onRestart: onReset })
        ) : (
          <>
            <StepStage
              key={currentStep.id}
              step={currentStep}
              displayedProofState={displayedProofState}
              selectedOptionId={state.selectedOptionId}
              selectedOption={selectedOption}
              codeValue={state.codeValue}
              codeCheckResult={state.codeCheckResult}
              status={state.status}
              feedback={feedback}
              hintVisible={state.hintVisible}
              isChecking={isChecking}
              onSelectOption={onSelectOption}
              onCodeChange={onCodeChange}
              onResetCode={onResetCode}
              onCheck={onCheck}
            />
            {communityAskHref ? (
              <div className="mt-5 flex justify-start border-t border-border/60 pt-2">
                <Link
                  href={communityAskHref}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:underline focus-visible:outline-none"
                >
                  <MessagesSquare
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="size-3.5 shrink-0"
                  />
                  <span>{COMMUNITY_COPY.contextualLink.askInCommunity}</span>
                </Link>
              </div>
            ) : null}
          </>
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
          isChecking={isChecking}
          checkLabel={currentStep.type === "code-write" ? "بررسی اثبات" : "بررسی"}
          finishLabel={finishLabel}
          onToggleHint={onToggleHint}
          onCheck={onCheck}
          onAdvance={handleAdvance}
        />
      ) : null}
    </div>
  );
}

