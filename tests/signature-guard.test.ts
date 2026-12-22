import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  findForbiddenDirective,
  PLACEHOLDER_FORBIDDEN_MESSAGE_FA,
  SIGNATURE_TAMPERED_MESSAGE_FA,
  validateLeanSubmission,
} from "@/lib/lean/signature-guard";

const STARTER = "theorem add_zero_thm (n : Nat) : n + 0 = n := by\n  sorry";
const VALID_PROOF =
  "theorem add_zero_thm (n : Nat) : n + 0 = n := by\n  rw [Nat.add_zero]";

describe("validateLeanSubmission", () => {
  it("accepts a valid proof matching the expected signature", () => {
    assert.deepEqual(validateLeanSubmission(VALID_PROOF, "lesson", STARTER), {
      ok: true,
    });
  });

  it("rejects tampered signatures and extra top-level declarations", () => {
    const tampered = validateLeanSubmission(
      "theorem fake : 1 = 1 := by\n  rfl",
      "practice",
      STARTER
    );
    assert.equal(tampered.ok, false);
    if (!tampered.ok) {
      assert.equal(tampered.messageFa, SIGNATURE_TAMPERED_MESSAGE_FA);
    }

    const extraDecl = validateLeanSubmission(
      `${VALID_PROOF}\n\ntheorem sneaky : 1 = 1 := by\n  rfl`,
      "practice",
      STARTER
    );
    assert.equal(extraDecl.ok, false);
    if (!extraDecl.ok) {
      assert.equal(extraDecl.messageFa, SIGNATURE_TAMPERED_MESSAGE_FA);
    }
  });

  it("accepts Unicode/ASCII operator equivalence and harmless formatting", () => {
    const starter = "theorem imp_ok (P Q : Prop) : P → Q → P := by\n  sorry";
    const proof = "theorem imp_ok (P Q : Prop) : P -> Q -> P := by\n  intro hp _\n  exact hp";
    assert.deepEqual(validateLeanSubmission(proof, "lesson", starter), { ok: true });

    const formattedStarter = "theorem add_zero_thm (n : Nat) : n + 0 = n := by\n  sorry";
    const formattedProof =
      "/- comment -/\ntheorem add_zero_thm\n  (n : Nat) :  n + 0 = n  :=\n  by\n  rw [Nat.add_zero]";
    assert.deepEqual(
      validateLeanSubmission(formattedProof, "practice", formattedStarter),
      { ok: true }
    );
  });

  it("rejects forbidden directives in every mode", () => {
    const snippets = [
      "import Mathlib\ntheorem a : 1 = 1 := by rfl",
      "#eval 1 + 1",
      "#print Nat",
      "axiom bogus : False",
      "unsafe def f : Nat := 0",
      "def main : IO Unit := IO.println \"hi\"",
      "def f := System.FilePath.mk \"a\"",
    ];
    for (const mode of ["lesson", "practice", "community"] as const) {
      for (const code of snippets) {
        const result = validateLeanSubmission(code, mode);
        assert.equal(result.ok, false, `Expected rejection in ${mode}: ${code}`);
        if (!result.ok) assert.equal(result.blocked, true);
      }
    }
  });

  it("rejects empty code and sorry/admit placeholders", () => {
    const empty = validateLeanSubmission("   ", "community");
    assert.equal(empty.ok, false);

    for (const code of [
      "theorem a : 1 = 1 := by sorry",
      "theorem a : 1 = 1 := by admit",
    ]) {
      const result = validateLeanSubmission(code, "community");
      assert.equal(result.ok, false);
      if (!result.ok) {
        assert.equal(result.isPlaceholder, true);
        assert.equal(result.messageFa, PLACEHOLDER_FORBIDDEN_MESSAGE_FA);
      }
    }
  });

  it("ignores directives inside comments", () => {
    assert.equal(findForbiddenDirective("-- sorry\ntheorem a : 1 = 1 := by rfl"), null);
    assert.equal(findForbiddenDirective("/- import Mathlib -/\n-- ok"), null);
  });

  it("does not let char literals or raw strings hide directives", () => {
    const starter = "theorem add_zero_thm (n : Nat) : n + 0 = n := by\n  sorry";
    const hiddenPlaceholders = [
      "theorem add_zero_thm (n : Nat) : n + 0 = n := by\n  have c : Char := '\"'\n  sorry",
      "theorem add_zero_thm (n : Nat) : n + 0 = n := by\n  have c : Char := '\\''\n  sorry",
      "theorem add_zero_thm (n : Nat) : n + 0 = n := by\n  have s := r#\"quote \" and \\ slash\"#\n  sorry",
    ];
    for (const code of hiddenPlaceholders) {
      const result = validateLeanSubmission(code, "lesson", starter);
      assert.equal(result.ok, false, `Expected placeholder rejection: ${code}`);
      if (!result.ok) assert.equal(result.isPlaceholder, true);
    }

    for (const code of [
      "theorem t : True := by\n  have c : Char := '\"'\n  trivial\naxiom hack : False",
      "theorem t : True := by\n  have c : Char := '\\''\n  trivial\n#eval 1",
      "theorem t : True := by\n  have s := r#\"raw \" # text\"#\n  trivial\nunsafe def u : Nat := 0",
    ]) {
      const result = validateLeanSubmission(code, "community");
      assert.equal(result.ok, false, `Expected blocked rejection: ${code}`);
      if (!result.ok) assert.equal(result.blocked, true);
    }
  });

  it("rejects prefixed, indented and same-line extra declarations", () => {
    const modifiers = [
      "noncomputable",
      "private",
      "protected",
      "partial",
      "unsafe",
      "local",
      "scoped",
    ];
    for (const modifier of modifiers) {
      const code = VALID_PROOF + "\n" + modifier + " def helper : Nat := 0";
      const result = validateLeanSubmission(code, "lesson", STARTER);
      assert.equal(result.ok, false, "Expected rejection for prefix " + modifier);
      if (!result.ok && modifier !== "unsafe") {
        assert.equal(result.messageFa, SIGNATURE_TAMPERED_MESSAGE_FA);
      }
    }

    for (const code of [
      VALID_PROOF + "\n    def helper : Nat := 0",
      VALID_PROOF + " def helper : Nat := 0",
      VALID_PROOF + "; def helper : Nat := 0",
    ]) {
      const result = validateLeanSubmission(code, "lesson", STARTER);
      assert.equal(result.ok, false, "Expected rejection: " + code);
      if (!result.ok) {
        assert.equal(result.messageFa, SIGNATURE_TAMPERED_MESSAGE_FA);
      }
    }
  });

  it("rejects each appended command keyword after the tactic block", () => {
    const commands = [
      "axiom h : False",
      "opaque h : Nat",
      "mutual",
      "namespace Foo",
      "section Foo",
      "open Nat",
      "variable (n : Nat)",
      "set_option maxHeartbeats 1000",
      "#eval 1",
      "macro_rules | `(tactic| trivial) => `(tactic| rfl)",
      "elab_rules : tactic | `(tactic| trivial) => pure ()",
    ];
    for (const command of commands) {
      const code = VALID_PROOF + "\n" + command;
      const result = validateLeanSubmission(code, "practice", STARTER);
      assert.equal(result.ok, false, "Expected rejection for command: " + command);
    }
  });
});
