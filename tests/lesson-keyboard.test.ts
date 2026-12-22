import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isEditableOrInteractiveTarget,
  shouldIgnoreLessonKeydown,
} from "@/app/learn/[slug]/_components/use-lesson-keyboard";

function fakeElement(overrides: {
  tagName?: string;
  isContentEditable?: boolean;
  closest?: (selector: string) => unknown;
}): HTMLElement {
  return {
    tagName: overrides.tagName ?? "DIV",
    isContentEditable: overrides.isContentEditable ?? false,
    closest: overrides.closest ?? (() => null),
  } as unknown as HTMLElement;
}

describe("lesson keyboard guard", () => {
  it("ignores keys when defaultPrevented or focused on editable/interactive elements", () => {
    assert.equal(
      shouldIgnoreLessonKeydown({ defaultPrevented: true, target: null }),
      true
    );
    assert.equal(
      isEditableOrInteractiveTarget(fakeElement({ tagName: "INPUT" })),
      true
    );
    assert.equal(
      isEditableOrInteractiveTarget(fakeElement({ tagName: "TEXTAREA" })),
      true
    );
    assert.equal(
      isEditableOrInteractiveTarget(
        fakeElement({ isContentEditable: true })
      ),
      true
    );
    assert.equal(
      isEditableOrInteractiveTarget(
        fakeElement({ closest: () => fakeElement({ tagName: "BUTTON" }) })
      ),
      true
    );
    assert.equal(
      isEditableOrInteractiveTarget(
        fakeElement({ closest: () => fakeElement({ tagName: "A" }) })
      ),
      true
    );
  });

  it("handles Enter on non-interactive areas normally", () => {
    assert.equal(
      shouldIgnoreLessonKeydown({
        defaultPrevented: false,
        target: fakeElement({ closest: () => null }),
      }),
      false
    );
    assert.equal(shouldIgnoreLessonKeydown({ defaultPrevented: false, target: null }), false);
  });
});
