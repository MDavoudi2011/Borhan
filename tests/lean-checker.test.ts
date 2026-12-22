import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkLeanProof } from "@/engine/lean-checker";

describe("lean-checker engine", () => {
  it("verifies proofs using nat unicode abbreviations and symbols", () => {
    for (const type of ["\\nat", "\\Nat", "\\N", "ℕ"]) {
      const proof = `theorem unicode_nat (n : ${type}) : n = n := by\n  rfl`;
      const res = checkLeanProof(proof);
      assert.equal(res.ok, true, `Expected ${type} to verify`);
      assert.equal(res.accomplished, true);
    }
  });

  it("supports intros with explicit variable names", () => {
    const starter =
      "theorem imp_three (P Q : Prop) : P → Q → P := by\n  sorry";
    const proof =
      "theorem imp_three (P Q : Prop) : P → Q → P := by\n  intros hp hq\n  exact hp";
    const res = checkLeanProof(proof, starter);
    assert.equal(res.ok, true);
    assert.equal(res.accomplished, true);
  });

  it("prevents bare intros from clobbering existing hypotheses", () => {
    const starter =
      "theorem no_clobber (h : Nat) : ∀ h : Nat, h = h := by\n  sorry";
    const proof =
      "theorem no_clobber (h : Nat) : ∀ h : Nat, h = h := by\n  intros\n  rfl";
    const res = checkLeanProof(proof, starter);
    assert.equal(res.ok, true);
    assert.equal(res.accomplished, true);
  });

  it("supports multiline := by, block comments, and implicit binders", () => {
    const proof = `/- block comment
  spanning multiple lines
-/
theorem id_implicit {P : Prop} (hp : P) : P :=
  by
  exact hp`;
    const res = checkLeanProof(proof);
    assert.equal(res.ok, true);
    assert.equal(res.accomplished, true);
  });

  it("supports multi-element anonymous constructors ⟨a, b, c⟩", () => {
    const starter =
      "theorem triple_and (P Q R : Prop) (hp : P) (hq : Q) (hr : R) : P ∧ Q ∧ R := by\n  sorry";
    const proof =
      "theorem triple_and (P Q R : Prop) (hp : P) (hq : Q) (hr : R) : P ∧ Q ∧ R := by\n  exact ⟨hp, hq, hr⟩";
    const res = checkLeanProof(proof, starter);
    assert.equal(res.ok, true);
    assert.equal(res.accomplished, true);
  });

  it("supports apply on universally quantified hypotheses", () => {
    const starter =
      "theorem apply_forall (h : ∀ x : Nat, x = x → x + 0 = x) (n : Nat) : n + 0 = n := by\n  sorry";
    const proof =
      "theorem apply_forall (h : ∀ x : Nat, x = x → x + 0 = x) (n : Nat) : n + 0 = n := by\n  apply h\n  rfl";
    const res = checkLeanProof(proof, starter);
    assert.equal(res.ok, true);
    assert.equal(res.accomplished, true);
  });

  it("enforces focus closure on · bullet blocks", () => {
    const starter =
      "theorem bullet_pair (P Q : Prop) (hp : P) (hq : Q) : P ∧ Q := by\n  sorry";
    const invalidProof =
      "theorem bullet_pair (P Q : Prop) (hp : P) (hq : Q) : P ∧ Q := by\n  constructor\n  · rw [Nat.add_zero]\n  · exact hq";
    const invalidRes = checkLeanProof(invalidProof, starter);
    assert.equal(invalidRes.ok, false);
    assert.equal(invalidRes.accomplished, false);

    const validProof =
      "theorem bullet_pair (P Q : Prop) (hp : P) (hq : Q) : P ∧ Q := by\n  constructor\n  · exact hp\n  · exact hq";
    const validRes = checkLeanProof(validProof, starter);
    assert.equal(validRes.ok, true);
    assert.equal(validRes.accomplished, true);
  });

  it("handles partial lemma instantiation without variable capture", () => {
    const starter =
      "theorem comm_partial (a b : Nat) : b + a = a + b := by\n  sorry";
    const proof =
      "theorem comm_partial (a b : Nat) : b + a = a + b := by\n  rw [Nat.add_comm b]";
    const res = checkLeanProof(proof, starter);
    assert.equal(res.ok, true);
    assert.equal(res.accomplished, true);
  });

  it("parses inequality and subtraction symbols cleanly", () => {
    const proof =
      "theorem ne_id (a b : Nat) (h : a ≠ b) : a ≠ b := by\n  exact h";
    const res = checkLeanProof(proof);
    assert.equal(res.ok, true);
    assert.equal(res.accomplished, true);
  });

  it("rejects sorry, admit, statement tampering, and unsound proofs", () => {
    const starter = "theorem add_zero_t (n : Nat) : n + 0 = n := by\n  sorry";

    assert.equal(checkLeanProof(starter, starter).accomplished, false);
    assert.equal(
      checkLeanProof("theorem add_zero_t (n : Nat) : n + 0 = n := by\n  admit", starter)
        .accomplished,
      false
    );
    assert.equal(
      checkLeanProof("theorem add_zero_t (n : Nat) : n = n := by\n  rfl", starter).ok,
      false
    );
    assert.equal(
      checkLeanProof(
        "theorem bad_rfl (a b : Nat) : a = b := by\n  rfl"
      ).accomplished,
      false
    );
  });
});
