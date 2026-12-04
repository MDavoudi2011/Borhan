"use client";

import { useEffect } from "react";
import type { VerificationStatus } from "@/engine/lesson-runner";
import type { LessonStep } from "@/engine/schema";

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

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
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
        const optionIndex = Number(event.key) - 1;
        if (
          Number.isInteger(optionIndex) &&
          optionIndex >= 0 &&
          optionIndex < currentStep.options.length
        ) {
          event.preventDefault();
          onSelectOption(currentStep.options[optionIndex].id);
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

