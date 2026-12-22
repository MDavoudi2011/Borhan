"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { CheckResult } from "@/engine/lean-checker";
import {
  advanceStep,
  applyCodeCheckResult,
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
  isActiveCheckRequest,
  resetCodeValue,
  selectOption,
  toggleHint,
  updateCodeValue,
  type LessonRunnerState,
} from "@/engine/lesson-runner";
import type { Lesson } from "@/engine/schema";
import { checkLeanProofRemote, triggerLeanWarmup } from "@/lib/lean/client";
import type { HybridLeanCheckResult } from "@/lib/lean/types";

type RunnerAction =
  | { type: "select"; optionId: string }
  | { type: "update-code"; code: string }
  | { type: "reset-code" }
  | { type: "check" }
  | {
      type: "apply-code-result";
      result: HybridLeanCheckResult | CheckResult;
      submittedCode: string;
    }
  | { type: "advance"; elapsedSeconds: number }
  | { type: "toggle-hint" }
  | { type: "reset" };

export function useLessonRunner(lesson: Lesson) {
  const startedAtRef = useRef<number | null>(null);
  const checkingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const hasCodeWriteStep = lesson.steps.some(
    (step) => step.type === "code-write"
  );

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, [lesson.id]);

  useEffect(() => {
    if (hasCodeWriteStep) {
      triggerLeanWarmup();
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [hasCodeWriteStep]);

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
        case "apply-code-result":
          return applyCodeCheckResult(
            lesson,
            current,
            action.result,
            action.submittedCode
          );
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
  const activeStepIdRef = useRef(currentStep.id);
  useEffect(() => {
    activeStepIdRef.current = currentStep.id;
  }, [currentStep.id]);

  const cancelPendingCheck = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    checkingRef.current = false;
    setIsChecking(false);
  }, []);

  const handleCheck = useCallback(() => {
    if (currentStep.type !== "code-write") {
      dispatch({ type: "check" });
      return;
    }

    if (
      checkingRef.current ||
      state.status === "correct" ||
      !state.codeValue.trim()
    ) {
      return;
    }

    checkingRef.current = true;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const stepIdAtStart = currentStep.id;
    const submittedCode = state.codeValue;
    const starterCode = currentStep.starterCode;
    setIsChecking(true);

    void checkLeanProofRemote({
      code: submittedCode,
      expectedStarterCode: starterCode,
      mode: "lesson",
      slug: lesson.slug,
      stepId: stepIdAtStart,
      signal: controller.signal,
    })
      .then((result) => {
        if (
          controller.signal.aborted ||
          activeStepIdRef.current !== stepIdAtStart
        ) {
          return;
        }
        dispatch({
          type: "apply-code-result",
          result,
          submittedCode,
        });
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
      })
      .finally(() => {
        if (isActiveCheckRequest(abortRef.current, controller)) {
          abortRef.current = null;
          checkingRef.current = false;
          setIsChecking(false);
        }
      });
  }, [currentStep, lesson.slug, state.codeValue, state.status]);

  const displayedProofState = getDisplayedProofState(currentStep, state.status);
  const selectedOption = getSelectedOption(currentStep, state.selectedOptionId);
  const feedback = getActiveFeedback(currentStep, state);
  const progressPercent = getProgressPercent(lesson, state);
  const canCheck = !isChecking && canCheckStep(currentStep, state);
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
    isChecking,
    completionSummary,
    onSelectOption: (optionId: string) =>
      dispatch({ type: "select", optionId }),
    onCodeChange: (code: string) => dispatch({ type: "update-code", code }),
    onResetCode: () => {
      cancelPendingCheck();
      dispatch({ type: "reset-code" });
    },
    onCheck: handleCheck,
    onAdvance: () => {
      cancelPendingCheck();
      const startedAt = startedAtRef.current ?? Date.now();
      const elapsedSeconds = Math.max(
        1,
        Math.round((Date.now() - startedAt) / 1000)
      );
      dispatch({ type: "advance", elapsedSeconds });
    },
    onToggleHint: () => dispatch({ type: "toggle-hint" }),
    onReset: () => {
      cancelPendingCheck();
      startedAtRef.current = Date.now();
      dispatch({ type: "reset" });
    },
  };
}
