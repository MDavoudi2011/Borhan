import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { useLessonRunner } from "@/engine/use-lesson-runner";
import type { Lesson } from "@/engine/schema";
import { act, cleanup, renderHook, waitFor } from "../helpers/render";

const lesson: Lesson = {
  id: "lesson-hook",
  slug: "lesson-hook",
  unitId: "unit-1",
  title: "Hook lesson",
  summary: "Test",
  order: 1,
  xpReward: 25,
  steps: [
    {
      id: "step-code",
      type: "code-write",
      title: "Prove",
      prompt: "Prove",
      starterCode: "theorem t : True := by sorry",
      solutionCode: "theorem t : True := by trivial",
      successMessage: "Well done",
    },
    {
      id: "step-option",
      type: "multiple-choice",
      title: "Pick",
      prompt: "Pick right",
      initialProofState: { hypotheses: [], goal: "True", accomplished: false },
      nextProofState: { hypotheses: [], goal: "True", accomplished: true },
      options: [
        { id: "a", text: "wrong", feedbackFa: "no" },
        { id: "b", text: "right", feedbackFa: "yes" },
      ],
      correctOptionId: "b",
      hint: "hint",
    } as any,
  ],
};

const originalFetch = globalThis.fetch;

describe("useLessonRunner hook", () => {
  beforeEach(() => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/lean/warmup")) {
        return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
      }
      return new Response(
        JSON.stringify({ ok: true, accomplished: true, goals: [], engine: "local-fallback" }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }) as typeof fetch;
  });
  afterEach(() => {
    globalThis.fetch = originalFetch;
    cleanup();
  });

  it("runs code check remotely, advances to option step, and completes", async () => {
    const { result } = renderHook(() => useLessonRunner(lesson));
    assert.equal(result.current.currentStep.id, "step-code");
    assert.equal(result.current.canCheck, true);
    assert.equal(result.current.canAdvance, false);

    act(() => result.current.onCheck());
    await waitFor(() => assert.equal(result.current.state.status, "correct"));
    assert.equal(result.current.isChecking, false);
    assert.equal(result.current.canAdvance, true);
    assert.equal(result.current.feedback?.tone, "verified");

    act(() => result.current.onAdvance());
    assert.equal(result.current.state.stepIndex, 1);
    assert.equal(result.current.currentStep.id, "step-option");
    assert.equal(result.current.state.codeValue, "");

    act(() => result.current.onSelectOption("a"));
    act(() => result.current.onCheck());
    assert.equal(result.current.state.status, "incorrect");
    assert.equal(result.current.feedback?.tone, "error");
    assert.equal(result.current.state.attemptsByStep["step-option"], 1);

    act(() => result.current.onCheck());
    assert.equal(result.current.state.status, "incorrect");
    act(() => result.current.onSelectOption("b"));
    act(() => result.current.onCheck());
    assert.equal(result.current.state.status, "correct");
    assert.equal(result.current.canAdvance, true);

    act(() => result.current.onAdvance());
    assert.equal(result.current.state.isCompleted, true);
    assert.equal(result.current.isLastStep, true);
    assert.equal(result.current.progressPercent, 100);
    assert.equal(result.current.completionSummary.totalSteps, 2);
    assert.equal(result.current.completionSummary.firstTryCorrectCount, 1);
  });

  it("toggles hint, resets code and runner state", () => {
    const { result } = renderHook(() => useLessonRunner(lesson));
    act(() => result.current.onToggleHint());
    assert.equal(result.current.state.hintVisible, true);
    act(() => result.current.onCodeChange("theorem t : True := by trivial"));
    assert.equal(result.current.state.codeValue, "theorem t : True := by trivial");
    act(() => result.current.onResetCode());
    assert.equal(result.current.state.codeValue, "theorem t : True := by sorry");
    act(() => result.current.onReset());
    assert.equal(result.current.state.stepIndex, 0);
    assert.equal(result.current.state.hintVisible, false);
  });
});
