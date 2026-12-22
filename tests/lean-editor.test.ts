import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { getLeanCompletions, TACTIC_ITEMS } from "@/engine/lean-autocomplete";
import { checkLeanProof } from "@/engine/lean-checker";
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
    assert.equal(
      normalizeLeanUnicode("(n : \\nat) (m : \\N) (i : ℤ)"),
      "(n : Nat) (m : Nat) (i : Int)"
    );
  });

  it("provides context-aware autocomplete items and skips comments", () => {
    const code = "theorem t (h : a = b) : a = b := by\n  rw [";
    const inBracket = getLeanCompletions(code, code.length, true);
    assert.ok(inBracket);
    assert.ok(inBracket.items.some((item) => item.label === "h"));

    const commentCode = "theorem t : a = a := by\n  -- rw";
    assert.equal(getLeanCompletions(commentCode, commentCode.length, false), null);
  });

  it("offers only tactics recognized by the local checker", () => {
    const header = "theorem tactic_check (P : Prop) (hp : P) : P := by";
    for (const item of TACTIC_ITEMS) {
      const tactic =
        item.insertText.trim() === "induction"
          ? "induction n"
          : item.insertText;
      const res = checkLeanProof(`${header}\n  ${tactic}`);
      const message = res.error?.messageFa ?? "";
      assert.ok(
        !message.includes("شناخته نشد یا پشتیبانی نمی‌شود"),
        `Autocomplete tactic "${item.label}" is rejected as unsupported: ${message}`
      );
    }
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

  it("exposes autocomplete as an ARIA combobox/listbox pair", () => {
    const editor = readFileSync(
      path.resolve(process.cwd(), "src/components/practice/lean-code-editor.tsx"),
      "utf8"
    );
    const autocomplete = readFileSync(
      path.resolve(
        process.cwd(),
        "src/components/practice/editor-autocomplete.tsx"
      ),
      "utf8"
    );
    assert.match(editor, /useId\(\)/);
    assert.match(editor, /role="combobox"/);
    assert.match(editor, /aria-autocomplete="list"/);
    assert.match(editor, /aria-expanded=\{isAutocompleteOpen\}/);
    assert.match(editor, /aria-controls=\{isAutocompleteOpen \? listboxId : undefined\}/);
    assert.match(editor, /aria-activedescendant=\{activeOptionId\}/);
    assert.match(autocomplete, /id=\{id\}/);
    assert.match(autocomplete, /id=\{`\$\{id\}-option-\$\{idx\}`\}/);
  });
});
