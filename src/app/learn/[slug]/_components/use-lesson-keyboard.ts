"use client";

import { useEffect } from "react";
import type { VerificationStatus } from "@/engine/lesson-runner";
import type { LessonStep } from "@/engine/schema";
import { shuffleOptionsDeterministically } from "@/engine/shuffle-options";

const INTERACTIVE_TARGET_SELECTOR =
  "button, a, [role='button'], [role='link'], summary, input, textarea, select, [contenteditable]";

export function isEditableOrInteractiveTarget(
  target: EventTarget | null
): boolean {
  const element = target as HTMLElement | null;
  if (!element) return false;
  if (
    element.tagName === "INPUT" ||
    element.tagName === "TEXTAREA" ||
    element.tagName === "SELECT" ||
    element.isContentEditable
  ) {
    return true;
  }
  return (
    typeof element.closest === "function" &&
    element.closest(INTERACTIVE_TARGET_SELECTOR) !== null
  );
}

export function shouldIgnoreLessonKeydown(event: {
  readonly defaultPrevented: boolean;
  readonly target: EventTarget | null;
}): boolean {
  return event.defaultPrevented || isEditableOrInteractiveTarget(event.target);
}

export interface UseLessonKeyboardOptions {
  isCompleted: boolean;
  status: VerificationStatus;
  currentStep: LessonStep;
  canAdvance: boolean;
  canCheck: boolean;
  onAdvance: () => void;
  onCheck: () => void;
  onToggleHint: () => void;
  onSelectOption: (optionId: string) => void;
}

export function useLessonKeyboard({
  isCompleted,
  status,
  currentStep,
  canAdvance,
  canCheck,
  onAdvance,
  onCheck,
  onToggleHint,
  onSelectOption,
}: UseLessonKeyboardOptions): void {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.metaKey || event.ctrlKey || event.altKey || isCompleted) return;

      if (shouldIgnoreLessonKeydown(event)) {
        return;
      }

      if (event.key === "Enter") {
        if (canAdvance) {
          event.preventDefault();
          onAdvance();
        } else if (canCheck) {
          event.preventDefault();
          onCheck();
        }
        return;
      }

      if (
        (event.key === "h" || event.key === "H") &&
        currentStep.hint &&
        status !== "correct"
      ) {
        event.preventDefault();
        onToggleHint();
        return;
      }

      if (
        currentStep.type !== "concept" &&
        currentStep.type !== "code-write" &&
        status !== "correct"
      ) {
        const displayedOptions = shuffleOptionsDeterministically(
          currentStep.options,
          currentStep.id
        );
        const optionIndex = Number(event.key) - 1;
        if (
          Number.isInteger(optionIndex) &&
          optionIndex >= 0 &&
          optionIndex < displayedOptions.length
        ) {
          event.preventDefault();
          onSelectOption(displayedOptions[optionIndex].id);
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isCompleted,
    status,
    currentStep,
    canAdvance,
    canCheck,
    onAdvance,
    onCheck,
    onToggleHint,
    onSelectOption,
  ]);
}

