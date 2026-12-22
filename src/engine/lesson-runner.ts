import { checkLeanProof, type CheckResult } from "@/engine/lean-checker";
import type {
  InteractiveLessonStep,
  Lesson,
  LessonStep,
  OptionInteractiveStep,
  ProofState,
  StepOption,
} from "@/engine/schema";
import type { HybridLeanCheckResult } from "@/lib/lean/types";

export type VerificationStatus = "idle" | "correct" | "incorrect";

export interface LessonRunnerState {
  readonly stepIndex: number;
  readonly selectedOptionId: string | null;
  readonly codeValue: string;
  readonly codeCheckResult: HybridLeanCheckResult | CheckResult | null;
  readonly status: VerificationStatus;
  readonly hintVisible: boolean;
  readonly isCompleted: boolean;
  readonly elapsedSeconds: number;
  readonly attemptsByStep: Readonly<Record<string, number>>;
  readonly firstTryCorrectCount: number;
}

export interface StepFeedback {
  readonly tone: "verified" | "error";
  readonly title: string;
  readonly message: string;
  readonly codeSnippet?: string;
}

export interface LessonCompletionSummary {
  readonly totalSteps: number;
  readonly interactiveSteps: number;
  readonly firstTryCorrectCount: number;
  readonly totalAttempts: number;
  readonly elapsedSeconds: number;
  readonly formattedDuration: string;
}

export function isInteractiveStep(step: LessonStep): step is InteractiveLessonStep {
  return step.type !== "concept";
}

export function isOptionInteractiveStep(
  step: LessonStep
): step is OptionInteractiveStep {
  return step.type !== "concept" && step.type !== "code-write";
}

export function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function getCodeWriteInitialPreview(starterCode: string): CheckResult {
  const withoutSorry = starterCode.replace(/\bsorry\b/g, "");
  return checkLeanProof(withoutSorry);
}

function getInitialCodeForStep(step: LessonStep | undefined): string {
  return step?.type === "code-write" ? step.starterCode : "";
}

export function createInitialRunnerState(lesson?: Lesson): LessonRunnerState {
  const firstStep = lesson?.steps[0];
  return {
    stepIndex: 0,
    selectedOptionId: null,
    codeValue: getInitialCodeForStep(firstStep),
    codeCheckResult: null,
    status: "idle",
    hintVisible: false,
    isCompleted: false,
    elapsedSeconds: 0,
    attemptsByStep: {},
    firstTryCorrectCount: 0,
  };
}

export function getCurrentStep(lesson: Lesson, state: LessonRunnerState): LessonStep {
  const safeIndex = Math.min(Math.max(state.stepIndex, 0), lesson.steps.length - 1);
  return lesson.steps[safeIndex];
}

export function getDisplayedProofState(
  step: LessonStep,
  status: VerificationStatus
): ProofState | null {
  if (step.type === "code-write") {
    return null;
  }
  if (step.type === "concept") {
    return step.proofState;
  }
  return status === "correct" ? step.nextProofState : step.initialProofState;
}

export function getSelectedOption(
  step: LessonStep,
  selectedOptionId: string | null
): StepOption | null {
  if (!isOptionInteractiveStep(step) || !selectedOptionId) return null;
  return step.options.find((opt) => opt.id === selectedOptionId) ?? null;
}

export function getActiveFeedback(
  step: LessonStep,
  state: LessonRunnerState
): StepFeedback | null {
  if (step.type === "code-write") {
    if (state.status !== "correct") return null;
    return {
      tone: "verified",
      title: "اثبات تأیید شد",
      message: step.successMessage,
    };
  }

  if (!isOptionInteractiveStep(step) || state.status === "idle") return null;
  const option = getSelectedOption(step, state.selectedOptionId);
  if (!option) return null;

  if (state.status === "correct") {
    return {
      tone: "verified",
      title: step.nextProofState.accomplished ? "اثبات کامل شد" : "درست است",
      message: option.feedbackFa,
    };
  }

  return {
    tone: "error",
    title: "این گزینه با هدف سازگار نیست",
    message: option.feedbackFa,
  };
}

export function getProgressPercent(
  lesson: Lesson,
  state: LessonRunnerState
): number {
  if (lesson.steps.length === 0) return 0;
  if (state.isCompleted) return 100;
  const completedSteps =
    state.stepIndex + (state.status === "correct" ? 1 : 0);
  return Math.round((completedSteps / lesson.steps.length) * 100);
}

export function canCheckStep(
  step: LessonStep,
  state: LessonRunnerState
): boolean {
  if (step.type === "code-write") {
    return state.codeValue.trim().length > 0 && state.status !== "correct";
  }
  if (!isOptionInteractiveStep(step)) return false;
  return state.selectedOptionId !== null && state.status !== "correct";
}

export function canAdvanceStep(
  step: LessonStep,
  state: LessonRunnerState
): boolean {
  if (!isInteractiveStep(step)) return true;
  return state.status === "correct";
}

export function selectOption(
  state: LessonRunnerState,
  optionId: string
): LessonRunnerState {
  if (state.status === "correct") return state;
  return {
    ...state,
    selectedOptionId: optionId,
    status: state.status === "incorrect" ? "idle" : state.status,
  };
}

export function updateCodeValue(
  state: LessonRunnerState,
  nextCode: string
): LessonRunnerState {
  return {
    ...state,
    codeValue: nextCode,
    status: state.status === "idle" ? "idle" : "idle",
  };
}

export function isActiveCheckRequest(
  active: AbortController | null,
  request: AbortController
): boolean {
  return active === request;
}

export function resetCodeValue(
  lesson: Lesson,
  state: LessonRunnerState
): LessonRunnerState {
  const step = getCurrentStep(lesson, state);
  if (step.type !== "code-write") return state;
  return {
    ...state,
    codeValue: step.starterCode,
    codeCheckResult: null,
    status: "idle",
  };
}

export function toggleHint(state: LessonRunnerState): LessonRunnerState {
  return {
    ...state,
    hintVisible: !state.hintVisible,
  };
}

export function applyCodeCheckResult(
  lesson: Lesson,
  state: LessonRunnerState,
  result: HybridLeanCheckResult | CheckResult,
  submittedCode?: string
): LessonRunnerState {
  const step = getCurrentStep(lesson, state);
  if (state.status === "correct" || step.type !== "code-write") return state;
  if (submittedCode !== undefined && state.codeValue !== submittedCode) {
    return state;
  }

  const previousAttempts = state.attemptsByStep[step.id] ?? 0;
  const isCorrect = result.ok && result.accomplished;

  return {
    ...state,
    codeCheckResult: result,
    status: isCorrect ? "correct" : "incorrect",
    attemptsByStep: {
      ...state.attemptsByStep,
      [step.id]: previousAttempts + 1,
    },
    firstTryCorrectCount:
      isCorrect && previousAttempts === 0
        ? state.firstTryCorrectCount + 1
        : state.firstTryCorrectCount,
  };
}

export function checkCurrentStep(
  lesson: Lesson,
  state: LessonRunnerState
): LessonRunnerState {
  const step = getCurrentStep(lesson, state);
  if (state.status === "correct") return state;

  if (step.type === "code-write") {
    if (!state.codeValue.trim()) return state;
    const result = checkLeanProof(state.codeValue, step.starterCode);
    return applyCodeCheckResult(lesson, state, result);
  }

  if (!isOptionInteractiveStep(step) || !state.selectedOptionId) return state;

  const previousAttempts = state.attemptsByStep[step.id] ?? 0;
  const isCorrect = state.selectedOptionId === step.correctOptionId;

  return {
    ...state,
    status: isCorrect ? "correct" : "incorrect",
    attemptsByStep: {
      ...state.attemptsByStep,
      [step.id]: previousAttempts + 1,
    },
    firstTryCorrectCount:
      isCorrect && previousAttempts === 0
        ? state.firstTryCorrectCount + 1
        : state.firstTryCorrectCount,
  };
}

export function advanceStep(
  lesson: Lesson,
  state: LessonRunnerState,
  elapsedSeconds = 0
): LessonRunnerState {
  const step = getCurrentStep(lesson, state);
  if (!canAdvanceStep(step, state)) return state;

  const nextIndex = state.stepIndex + 1;
  if (nextIndex >= lesson.steps.length) {
    return {
      ...state,
      isCompleted: true,
      elapsedSeconds: Math.max(1, Math.floor(elapsedSeconds)),
    };
  }

  const nextStep = lesson.steps[nextIndex];
  return {
    ...state,
    stepIndex: nextIndex,
    selectedOptionId: null,
    codeValue: getInitialCodeForStep(nextStep),
    codeCheckResult: null,
    status: "idle",
    hintVisible: false,
  };
}

export function getCompletionSummary(
  lesson: Lesson,
  state: LessonRunnerState
): LessonCompletionSummary {
  const interactiveSteps = lesson.steps.filter(isInteractiveStep).length;
  const totalAttempts = Object.values(state.attemptsByStep).reduce(
    (sum, count) => sum + count,
    0
  );

  return {
    totalSteps: lesson.steps.length,
    interactiveSteps,
    firstTryCorrectCount: state.firstTryCorrectCount,
    totalAttempts,
    elapsedSeconds: state.elapsedSeconds,
    formattedDuration: formatDuration(state.elapsedSeconds),
  };
}
