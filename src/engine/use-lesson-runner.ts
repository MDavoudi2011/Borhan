"use client";

import { useEffect, useReducer, useRef } from "react";
import {
  advanceStep,
  canAdvanceStep,
  canCheckStep,
  checkCurrentStep,
  createInitialRunnerState,
  getActiveFeedback,
  getCompletionSummary,
  getCurrentStep,
  getDisplayedProofState,
  getProgressPercent,
  getSelectedOption,
  resetCodeValue,
  selectOption,
  toggleHint,
  updateCodeValue,
  type LessonRunnerState,
} from "@/engine/lesson-runner";
import type { Lesson } from "@/engine/schema";

type RunnerAction =
  | { type: "select"; optionId: string }
  | { type: "update-code"; code: string }
  | { type: "reset-code" }
  | { type: "check" }
  | { type: "advance"; elapsedSeconds: number }
  | { type: "toggle-hint" }
  | { type: "reset" };

export function useLessonRunner(lesson: Lesson) {
  const startedAtRef = useRef<number | null>(null);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, [lesson.id]);

  const [state, dispatch] = useReducer(
    (current: LessonRunnerState, action: RunnerAction): LessonRunnerState => {
      switch (action.type) {
        case "select":
          return selectOption(current, action.optionId);
        case "update-code":
          return updateCodeValue(current, action.code);
        case "reset-code":
          return resetCodeValue(lesson, current);
        case "check":
          return checkCurrentStep(lesson, current);
        case "advance":
          return advanceStep(lesson, current, action.elapsedSeconds);
        case "toggle-hint":
          return toggleHint(current);
        case "reset":
          return createInitialRunnerState(lesson);
      }
    },
    lesson,
    createInitialRunnerState
  );

  const currentStep = getCurrentStep(lesson, state);
  const displayedProofState = getDisplayedProofState(currentStep, state.status);
  const selectedOption = getSelectedOption(currentStep, state.selectedOptionId);
  const feedback = getActiveFeedback(currentStep, state);
  const progressPercent = getProgressPercent(lesson, state);
  const canCheck = canCheckStep(currentStep, state);
  const canAdvance = canAdvanceStep(currentStep, state);
  const isLastStep = state.stepIndex === lesson.steps.length - 1;
  const completionSummary = getCompletionSummary(lesson, state);

  return {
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
    onSelectOption: (optionId: string) =>
      dispatch({ type: "select", optionId }),
    onCodeChange: (code: string) => dispatch({ type: "update-code", code }),
    onResetCode: () => dispatch({ type: "reset-code" }),
    onCheck: () => dispatch({ type: "check" }),
    onAdvance: () => {
      const startedAt = startedAtRef.current ?? Date.now();
      const elapsedSeconds = Math.max(
        1,
        Math.round((Date.now() - startedAt) / 1000)
      );
      dispatch({ type: "advance", elapsedSeconds });
    },
    onToggleHint: () => dispatch({ type: "toggle-hint" }),
    onReset: () => {
      startedAtRef.current = Date.now();
      dispatch({ type: "reset" });
    },
  };
}
