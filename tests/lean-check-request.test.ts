import test from "node:test";
import assert from "node:assert/strict";
import { LessonStepSchema } from "../src/engine/schema";
import { extractLessonStepStarter } from "../src/lib/lean/authoritative-starter";
import { checkRequestSchema } from "../src/lib/lean/check-request";

const codeWriteStep = LessonStepSchema.parse({
  id: "step-1",
  type: "code-write",
  title: "prove",
  prompt: "prove it",
  starterCode: "theorem bogus : True := by sorry",
  solutionCode: "theorem bogus : True := by trivial",
  successMessage: "ok",
});

test("check request rejects missing mode and missing authoritative identifiers", () => {
  assert.equal(checkRequestSchema.safeParse({ code: "theorem t : True := by trivial" }).success, false);
  assert.equal(
    checkRequestSchema.safeParse({ code: "x", mode: "lesson" }).success,
    false
  );
  assert.equal(
    checkRequestSchema.safeParse({ code: "x", mode: "lesson", slug: "s" }).success,
    false
  );
  assert.equal(
    checkRequestSchema.safeParse({ code: "x", mode: "practice" }).success,
    false
  );
  assert.equal(
    checkRequestSchema.safeParse({
      code: "x",
      mode: "practice",
      slug: "ex",
      challengeId: "00000000-0000-4000-8000-000000000000",
    }).success,
    false
  );
  assert.equal(
    checkRequestSchema.safeParse({ code: "x", mode: "community" }).success,
    true
  );
});

test("lesson starter comes from the stored code-write step", () => {
  assert.equal(
    extractLessonStepStarter([codeWriteStep], "step-1"),
    "theorem bogus : True := by sorry"
  );
  assert.equal(extractLessonStepStarter([codeWriteStep], "other-step"), null);
  assert.equal(extractLessonStepStarter("not-an-array", "step-1"), null);
});
