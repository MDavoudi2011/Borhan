import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adaptRemoteRunnerResponse,
  parseUnsolvedGoals,
} from "@/lib/lean/lean-output-adapter";

describe("parseUnsolvedGoals", () => {
  it("parses hypotheses with Unicode names", () => {
    const goals = parseUnsolvedGoals("unsolved goals\ncase inl\nh₁ : P\nhα : Q\nh₂ : R\n⊢ P ∧ Q");
    assert.equal(goals.length, 1);
    assert.deepEqual(goals[0].hypotheses, [
      { name: "h₁", type: "P" },
      { name: "hα", type: "Q" },
      { name: "h₂", type: "R" },
    ]);
    assert.equal(goals[0].target, "P ∧ Q");
  });

  it("joins wrapped type lines onto the previous hypothesis", () => {
    const goals = parseUnsolvedGoals("unsolved goals\ncase inl\nh₁ : P\nhα : Q ∧\n  R\n⊢ P ∧ Q");
    assert.equal(goals.length, 1);
    assert.deepEqual(goals[0].hypotheses, [
      { name: "h₁", type: "P" },
      { name: "hα", type: "Q ∧ R" },
    ]);
  });

  it("splits consecutive anonymous goals into separate targets", () => {
    const goals = parseUnsolvedGoals("unsolved goals\n⊢ P\n⊢ Q");
    assert.equal(goals.length, 2);
    assert.equal(goals[0].target, "P");
    assert.equal(goals[1].target, "Q");
  });

  it("keeps multi-line targets together", () => {
    const goals = parseUnsolvedGoals("unsolved goals\n⊢ P ∧\n  Q");
    assert.equal(goals.length, 1);
    assert.equal(goals[0].target, "P ∧\nQ");
  });

  it("synthesizes an error for an unsolved-goals-only non-accomplished response", () => {
    const result = adaptRemoteRunnerResponse({
      ok: false,
      accomplished: false,
      errors: [],
      warnings: [],
      unsolvedGoals: "⊢ P",
    });
    assert.equal(result.ok, false);
    assert.equal(result.accomplished, false);
    assert.ok(result.error);
    assert.equal(result.error?.line, 1);
    assert.ok(result.error?.messageFa.includes("اثبات هنوز کامل نشده"));
    assert.equal(result.errors?.length, 1);
    assert.equal(result.goals?.length, 1);
    assert.equal(result.goals?.[0].target, "P");
  });
});