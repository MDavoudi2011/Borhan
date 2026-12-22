import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import React from "react";
import { useDialogFocus } from "@/lib/use-dialog-focus";
import { act, cleanup, render } from "../helpers/render";

function Harness({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useDialogFocus(open, onClose);
  return React.createElement(
    "div",
    null,
    React.createElement("button", { id: "outside" }, "outside"),
    open
      ? React.createElement(
          "div",
          { ref, role: "dialog", tabIndex: -1 },
          React.createElement("button", { id: "first" }, "first"),
          React.createElement("button", { id: "last" }, "last")
        )
      : null
  );
}

describe("useDialogFocus", () => {
  afterEach(() => {
    cleanup();
    document.body.innerHTML = "";
    document.body.style.overflow = "";
  });

  it("focuses the first focusable element and locks body scroll while open", () => {
    const { rerender } = render(React.createElement(Harness, { open: false, onClose: () => {} }));
    const outside = document.getElementById("outside") as HTMLButtonElement;
    outside.focus();
    assert.equal(document.activeElement, outside);

    rerender(React.createElement(Harness, { open: true, onClose: () => {} }));
    assert.equal(document.activeElement?.id, "first");
    assert.equal(document.body.style.overflow, "hidden");

    rerender(React.createElement(Harness, { open: false, onClose: () => {} }));
    assert.equal(document.body.style.overflow, "");
    assert.equal(document.activeElement, outside);
  });

  it("calls onClose on Escape and traps Tab in both directions", () => {
    let closed = 0;
    const { rerender } = render(
      React.createElement(Harness, { open: true, onClose: () => { closed += 1; } })
    );
    act(() => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    assert.equal(closed, 1);

    const first = document.getElementById("first") as HTMLButtonElement;
    const last = document.getElementById("last") as HTMLButtonElement;
    last.focus();
    act(() => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    });
    assert.equal(document.activeElement, first);

    first.focus();
    act(() => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true })
      );
    });
    assert.equal(document.activeElement, last);

    rerender(React.createElement(Harness, { open: true, onClose: () => {} }));
    assert.equal(document.body.style.overflow, "hidden");
  });

  it("swallows Escape for a covered dialog in a nested stack", () => {
    let innerClosed = 0;
    let outerClosed = 0;
    function Stack() {
      const outerRef = useDialogFocus(true, () => { outerClosed += 1; });
      const innerRef = useDialogFocus(true, () => { innerClosed += 1; });
      return React.createElement(
        "div",
        null,
        React.createElement(
          "div",
          { ref: outerRef, role: "dialog" },
          React.createElement("button", { id: "outer-btn" }, "outer")
        ),
        React.createElement(
          "div",
          { ref: innerRef, role: "dialog" },
          React.createElement("button", { id: "inner-btn" }, "inner")
        )
      );
    }
    render(React.createElement(Stack));
    act(() => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    assert.equal(innerClosed, 1);
    assert.equal(outerClosed, 0);
  });
});
