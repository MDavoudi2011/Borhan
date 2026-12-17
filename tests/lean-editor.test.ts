import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getLeanCompletions } from "@/engine/lean-autocomplete";
import {
  applyAutoPairKey,
  applyOutdent,
  applyPairBackspace,
  applySmartEnter,
} from "@/engine/lean-editor-editing";
import {
  applyLeanUnicodeAtCursor,
  applyLeanUnicodeOnTab,
  normalizeLeanUnicode,
} from "@/engine/lean-unicode";

describe("lean editor helpers", () => {
  it("converts backslash abbreviations into Unicode symbols", () => {
    const src = "theorem t : \\forall a : Nat, a = a := by ";
    const res = applyLeanUnicodeAtCursor(
      "theorem t : \\forall",
      "theorem t : \\forall".length
    );
    assert.equal(res.replaced, true);
    assert.equal(res.value, "theorem t : ∀");

    const tabRes = applyLeanUnicodeOnTab("a \\<", 4);
    assert.equal(tabRes.replaced, true);
    assert.equal(tabRes.value, "a ⟨");

    assert.equal(normalizeLeanUnicode(src), "theorem t : ∀ a : Nat, a = a := by ");
  });

  it("provides context-aware autocomplete items and skips comments", () => {
    const code = "theorem t (h : a = b) : a = b := by\n  rw [";
    const inBracket = getLeanCompletions(code, code.length, true);
    assert.ok(inBracket);
    assert.ok(inBracket.items.some((item) => item.label === "h"));

    const commentCode = "theorem t : a = a := by\n  -- rw";
    assert.equal(getLeanCompletions(commentCode, commentCode.length, false), null);
  });

  it("handles smart indentation, auto-pairing, and outdenting", () => {
    const enterCode = "theorem t : a = a := by";
    const entered = applySmartEnter(enterCode, enterCode.length, enterCode.length);
    assert.equal(entered.value, "theorem t : a = a := by\n  ");

    const paired = applyAutoPairKey("[", "rw ", 3, 3);
    assert.ok(paired);
    assert.equal(paired.value, "rw []");
    assert.equal(paired.cursor, 4);

    const deleted = applyPairBackspace(paired.value, paired.cursor, paired.cursor);
    assert.ok(deleted);
    assert.equal(deleted.value, "rw ");

    const outdented = applyOutdent("  rfl", 5);
    assert.ok(outdented);
    assert.equal(outdented.value, "rfl");
  });
});
