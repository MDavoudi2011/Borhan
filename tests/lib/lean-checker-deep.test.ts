import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkLeanProof } from "@/engine/lean-checker";

describe("lean-checker parser and header validation", () => {
  it("reports an error for empty code", () => {
    const res = checkLeanProof("   \n  ");
    assert.equal(res.ok, false);
    assert.equal(res.error?.line, 1);
  });

  it("reports parse failure with a line number", () => {
    const res = checkLeanProof("theorem broken ( : Nat := by\n  rfl");
    assert.equal(res.ok, false);
    assert.equal(res.accomplished, false);
    assert.ok(typeof res.error?.line === "number");
  });

  it("accepts alpha-equivalent theorem headers", () => {
    const starter = "theorem av (n : Nat) : n = n := by sorry";
    const proof = "theorem av (x : Nat) : x = x := by\n  rfl";
    const res = checkLeanProof(proof, starter);
    assert.equal(res.ok, true);
    assert.equal(res.accomplished, true);
  });

  it("rejects uses of sorry", () => {
    const res = checkLeanProof("theorem ss : True := by\n  sorry");
    assert.equal(res.ok, false);
    assert.match(res.error?.messageFa ?? "", /sorry/);
    assert.ok(res.goals.length > 0);
  });

  it("returns remaining goals when a proof is incomplete", () => {
    const res = checkLeanProof(
      "theorem inc (P Q : Prop) (hp : P) : P ∧ Q := by\n  constructor\n  · exact hp"
    );
    assert.equal(res.ok, true);
    assert.equal(res.accomplished, false);
    assert.equal(res.goals.length, 1);
  });
});

describe("lean-checker terms and lemmas", () => {
  it("verifies intro on negation and applies hypotheses", () => {
    const res = checkLeanProof(
      "theorem neg (P : Prop) (hp : P) : ¬¬P := by\n  intro h\n  exact h hp"
    );
    assert.equal(res.ok, true);
    assert.equal(res.accomplished, true);
  });

  it("verifies apply, assumption, symm and projections", () => {
    const proofs = [
      "theorem ap (P Q : Prop) (hp : P) (h : P → Q) : Q := by\n  apply h\n  exact hp",
      "theorem asm (P : Prop) (hp : P) : P := by\n  assumption",
      "theorem sm (a b : Nat) (h : a = b) : b = a := by\n  exact h.symm",
      "theorem an (P Q : Prop) (h : P ∧ Q) : P := by\n  exact h.1",
      "theorem iff (P Q : Prop) (h : P ↔ Q) : P → Q := by\n  exact h.mp",
    ];
    for (const proof of proofs) {
      const res = checkLeanProof(proof);
      assert.equal(res.ok, true, proof);
      assert.equal(res.accomplished, true, proof);
    }
  });

  it("reports a type mismatch for an unrelated exact term", () => {
    const res = checkLeanProof(
      "theorem we (P Q : Prop) (hp : P) : Q := by\n  exact hp"
    );
    assert.equal(res.ok, false);
    assert.match(res.error?.messageFa ?? "", /مطابقت/);
  });

  it("reports an intro failure on a non-implication goal", () => {
    const res = checkLeanProof(
      "theorem bi (P : Prop) (hp : P) : P := by\n  intro h"
    );
    assert.equal(res.ok, false);
    assert.match(res.error?.messageFa ?? "", /وارد کرد/);
  });
});

describe("lean-checker rewriting and simplification", () => {
  it("rewrites forward, reverse, multiple and hypothesis-targeted rules", () => {
    const proofs = [
      "theorem rw (a b : Nat) : a + b = b + a := by\n  rw [Nat.add_comm]",
      "theorem rr (a b : Nat) : b + a = a + b := by\n  rw [← Nat.add_comm]",
      "theorem mc (a b : Nat) : a * b = b * a := by\n  rw [Nat.mul_comm]",
      "theorem sa (a b : Nat) : Nat.succ a + b = Nat.succ (a + b) := by\n  rw [Nat.succ_add]",
      "theorem rwa (a b : Nat) (h : a + 0 = b) : a = b := by\n  rw [Nat.add_zero] at h\n  exact h",
    ];
    for (const proof of proofs) {
      const res = checkLeanProof(proof);
      assert.equal(res.ok, true, proof);
      assert.equal(res.accomplished, true, proof);
    }
  });

  it("simplifies with built-in simp rules", () => {
    for (const proof of [
      "theorem s (n : Nat) : n + 0 = n := by\n  simp",
      "theorem ms (n : Nat) : n * 1 + 0 = n := by\n  simp",
    ]) {
      const res = checkLeanProof(proof);
      assert.equal(res.ok, true, proof);
      assert.equal(res.accomplished, true, proof);
    }
  });

  it("rejects unknown rewrite rules", () => {
    const res = checkLeanProof("theorem ur (a : Nat) : a = a := by\n  rw [Nat.not_a_lemma]");
    assert.equal(res.ok, false);
    assert.match(res.error?.messageFa ?? "", /شناخته نشد/);
  });
});

describe("lean-checker compound tactics", () => {
  it("verifies constructor with bullet subgoals", () => {
    const res = checkLeanProof(
      "theorem c (P Q : Prop) (hp : P) (hq : Q) : P ∧ Q := by\n  constructor\n  · exact hp\n  · exact hq"
    );
    assert.equal(res.ok, true);
    assert.equal(res.accomplished, true);
  });

  it("verifies induction with zero and succ branches", () => {
    const res = checkLeanProof(
      "theorem ind (n : Nat) : n + 0 = n := by\n  induction n with\n  | zero => rfl\n  | succ k ih => simp"
    );
    assert.equal(res.ok, true);
    assert.equal(res.accomplished, true);
  });

  it("verifies contradiction and exfalso", () => {
    for (const proof of [
      "theorem contra (h : False) : 1 = 2 := by\n  contradiction",
      "theorem ex (h : False) : 1 = 2 := by\n  exfalso\n  exact h",
    ]) {
      const res = checkLeanProof(proof);
      assert.equal(res.ok, true, proof);
      assert.equal(res.accomplished, true, proof);
    }
  });
});
