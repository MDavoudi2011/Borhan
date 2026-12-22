import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import type { CheckResult } from "@/engine/lean-checker";
import {
  applyCodeCheckResult,
  createInitialRunnerState,
  isActiveCheckRequest,
  updateCodeValue,
} from "@/engine/lesson-runner";
import type { Lesson } from "@/engine/schema";

const lesson: Lesson = {
  id: "lesson-1",
  slug: "lesson-1",
  unitId: "unit-1",
  title: "Test lesson",
  summary: "Test",
  order: 1,
  xpReward: 25,
  steps: [
    {
      id: "step-1",
      type: "code-write",
      title: "Prove",
      prompt: "Prove it",
      starterCode: "theorem t : True := by sorry",
      solutionCode: "theorem t : True := by trivial",
      successMessage: "Done",
    },
  ],
};

const correct = { ok: true, accomplished: true } as unknown as CheckResult;

describe("lesson runner stale code check result", () => {
  it("ignores a result submitted for code the learner has since edited", () => {
    const initial = createInitialRunnerState(lesson);
    const edited = updateCodeValue(initial, "theorem t : False := by sorry");

    const stale = applyCodeCheckResult(
      lesson,
      edited,
      correct,
      initial.codeValue
    );

    assert.equal(stale.status, "idle");
    assert.equal(stale.codeCheckResult, null);
    assert.deepEqual(stale.attemptsByStep, {});
    assert.equal(stale.firstTryCorrectCount, 0);
  });

  it("applies a result when visible code matches the submitted code", () => {
    const initial = createInitialRunnerState(lesson);
    const current = updateCodeValue(initial, "theorem t : True := by trivial");

    const applied = applyCodeCheckResult(
      lesson,
      current,
      correct,
      current.codeValue
    );

    assert.equal(applied.status, "correct");
    assert.equal(applied.firstTryCorrectCount, 1);
    assert.equal(applied.attemptsByStep["step-1"], 1);
  });

  it("ignores cleanup events from superseded check requests", () => {
    const first = new AbortController();
    const second = new AbortController();

    assert.equal(isActiveCheckRequest(second, second), true);
    assert.equal(isActiveCheckRequest(second, first), false);
    assert.equal(isActiveCheckRequest(null, first), false);

    const source = readFileSync(
      path.resolve(process.cwd(), "src/engine/use-lesson-runner.ts"),
      "utf8"
    );
    assert.match(
      source,
      /if \(isActiveCheckRequest\(abortRef\.current, controller\)\) \{\s*abortRef\.current = null;\s*checkingRef\.current = false;\s*setIsChecking\(false\);\s*\}/
    );
  });

  it("dispatches submittedCode with async check results", () => {
    const source = readFileSync(
      path.resolve(process.cwd(), "src/engine/use-lesson-runner.ts"),
      "utf8"
    );
    assert.match(source, /submittedCode:\s*string;/);
    assert.match(source, /submittedCode,\s*\}\);/);
    assert.match(source, /action\.submittedCode/);
  });
});
