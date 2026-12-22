import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import React from "react";
import { fireEvent, within } from "@testing-library/react";
import { CollapsiblePanel } from "@/components/ui/collapsible-panel";
import { CustomSelect } from "@/components/ui/custom-select";
import { FormattedText } from "@/components/ui/formatted-text";
import { MathText } from "@/components/ui/math-text";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { getPaginationItems, Pagination } from "@/components/ui/pagination";
import { ProofBlock } from "@/components/ui/proof-block";
import { TacticChip } from "@/components/ui/tactic-chip";
import { ThemeSegmentedControl } from "@/components/profile/theme-segmented-control";
import { setDocumentTheme, ThemeToggle } from "@/components/theme-toggle";
import { cleanup, render } from "../helpers/render";

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove("dark");
  window.localStorage.clear();
});

describe("CustomSelect", () => {
  const options = [
    { value: "xp", label: "XP" },
    { value: "streak", label: "Streak" },
    { value: "community", label: "Community" },
  ] as const;

  it("opens on click, selects by click and reports changes", () => {
    const changes: string[] = [];
    const { getByRole, getAllByRole } = render(
      React.createElement(CustomSelect, {
        value: "xp",
        options,
        ariaLabel: "Category",
        onChange: (v) => changes.push(v),
      })
    );
    const trigger = getByRole("combobox", { name: "Category" });
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
    fireEvent.click(trigger);
    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    assert.equal(getAllByRole("option").length, 3);
    fireEvent.click(getByRole("option", { name: "Streak" }));
    assert.deepEqual(changes, ["streak"]);
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
  });

  it("supports keyboard navigation, selection and Escape close", () => {
    const changes: string[] = [];
    const { getByRole, container } = render(
      React.createElement(CustomSelect, {
        value: "xp",
        options,
        ariaLabel: "Category",
        onChange: (v) => changes.push(v),
      })
    );
    const trigger = getByRole("combobox", { name: "Category" });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    fireEvent.keyDown(container.firstChild as Element, { key: "ArrowDown" });
    fireEvent.keyDown(container.firstChild as Element, { key: "Enter" });
    assert.deepEqual(changes, ["streak"]);

    fireEvent.keyDown(trigger, { key: " " });
    fireEvent.keyDown(container.firstChild as Element, { key: "End" });
    fireEvent.keyDown(container.firstChild as Element, { key: "Escape" });
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
  });

  it("closes on outside pointerdown", () => {
    const { getByRole, queryByRole } = render(
      React.createElement(CustomSelect, {
        value: "xp",
        options,
        ariaLabel: "Category",
        onChange: () => {},
      })
    );
    const trigger = getByRole("combobox", { name: "Category" });
    fireEvent.click(trigger);
    assert.ok(queryByRole("listbox"));
    fireEvent.pointerDown(document.body);
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
  });
});

describe("Pagination", () => {
  it("computes stable token windows for compact and desktop modes", () => {
    assert.deepEqual(getPaginationItems(1, 1), [1]);
    assert.deepEqual(getPaginationItems(2, 5), [1, 2, 3, 4, 5]);
    assert.deepEqual(getPaginationItems(1, 10), [1, 2, 3, 4, "ellipsis-end", 10]);
    assert.deepEqual(getPaginationItems(5, 10), [1, "ellipsis-start", 4, 5, 6, "ellipsis-end", 10]);
    assert.deepEqual(getPaginationItems(10, 10), [1, "ellipsis-start", 7, 8, 9, 10]);
    assert.deepEqual(getPaginationItems(1, 8, true), [1, 2, 3, "ellipsis-end", 8]);
    assert.deepEqual(getPaginationItems(4, 8, true), [1, "ellipsis-start", 4, "ellipsis-end", 8]);
    assert.deepEqual(getPaginationItems(8, 8, true), [1, "ellipsis-start", 6, 7, 8]);
  });

  it("renders controls and fires page changes within bounds", () => {
    const pages: number[] = [];
    const { getByRole, getAllByRole, container } = render(
      React.createElement(Pagination, {
        currentPage: 1,
        totalPages: 4,
        onPageChange: (p) => pages.push(p),
      })
    );
    const prev = getByRole("button", { name: "صفحهٔ قبلی" });
    const next = getByRole("button", { name: "صفحهٔ بعدی" });
    assert.equal((prev as HTMLButtonElement).disabled, true);
    assert.equal((next as HTMLButtonElement).disabled, false);
    const current = getAllByRole("button", { current: "page" });
    assert.equal(current.length, 2);

    fireEvent.click(next);
    fireEvent.click(getAllByRole("button", { name: "صفحهٔ ۳" })[0]);
    assert.deepEqual(pages, [2, 3]);
    cleanup();
    const empty = render(
      React.createElement(Pagination, { currentPage: 1, totalPages: 1, onPageChange: () => {} })
    );
    assert.equal(empty.container.innerHTML, "");
    void container;
  });
});

describe("CollapsiblePanel", () => {
  it("reflects open state in aria-hidden and inert", () => {
    const { container, rerender } = render(
      React.createElement(CollapsiblePanel, { open: false, children: React.createElement("p", null, "body") })
    );
    const panel = container.firstChild as HTMLElement;
    assert.equal(panel.getAttribute("aria-hidden"), "true");
    assert.equal(panel.hasAttribute("inert"), true);
    rerender(
      React.createElement(CollapsiblePanel, { open: true, children: React.createElement("p", null, "body") })
    );
    assert.equal(panel.getAttribute("aria-hidden"), "false");
  });
});

describe("TacticChip", () => {
  it("sets pressed and data-state and forwards clicks", () => {
    let clicks = 0;
    const { getByRole, rerender } = render(
      React.createElement(TacticChip, {
        tactic: "rfl",
        selected: true,
        feedback: "correct",
        onClick: () => { clicks += 1; },
      })
    );
    const button = getByRole("button", { name: "rfl" });
    assert.equal(button.getAttribute("aria-pressed"), "true");
    assert.equal(button.getAttribute("data-state"), "correct");
    fireEvent.click(button);
    assert.equal(clicks, 1);

    rerender(
      React.createElement(TacticChip, { tactic: "rfl", selected: true, feedback: "incorrect" })
    );
    assert.equal(button.getAttribute("data-state"), "incorrect");

    rerender(React.createElement(TacticChip, { tactic: "rfl", disabled: true }));
    assert.equal(button.getAttribute("data-state"), "disabled");
    assert.equal((button as HTMLButtonElement).disabled, true);
  });
});

describe("ModalDialog", () => {
  it("portals an accessible dialog and closes via button, backdrop and Escape", () => {
    let closes = 0;
    const { rerender } = render(
      React.createElement(ModalDialog, {
        open: true,
        title: "Confirm",
        onClose: () => { closes += 1; },
        children: React.createElement("p", null, "Content"),
      })
    );
    const view = within(document.body);
    const dialog = view.getByRole("dialog", { name: "Confirm" });
    assert.equal(dialog.getAttribute("aria-modal"), "true");
    assert.ok(view.getByText("Content"));
    fireEvent.click(view.getByRole("button", { name: "بستن" }));
    assert.equal(closes, 1);
    const backdrop = dialog.querySelector('[aria-hidden="true"]');
    assert.ok(backdrop);
    fireEvent.click(backdrop!);
    assert.equal(closes, 2);
    fireEvent.keyDown(document, { key: "Escape" });
    assert.equal(closes, 3);

    rerender(
      React.createElement(ModalDialog, { open: false, title: "Confirm", onClose: () => {}, children: null })
    );
    assert.equal(view.queryByRole("dialog"), null);
  });
});

describe("ProofBlock, FormattedText and MathText", () => {
  it("renders tokenized proof lines and goal state", () => {
    const { getByText } = render(
      React.createElement(ProofBlock, {
        title: "Proof",
        lines: [
          { lineNumber: 1, tokens: [{ text: "theorem", kind: "keyword" }, { text: " t" }], highlighted: true },
        ],
        proofState: { hypotheses: [{ name: "h", expression: "P" }], goal: "P", accomplished: false },
      })
    );
    assert.ok(getByText("Proof"));
    assert.ok(getByText("theorem"));
    assert.ok(getByText("h"));
    assert.ok(getByText("⊢", { exact: false }));
  });

  it("renders no goals remaining for accomplished proofs", () => {
    const { getByText } = render(
      React.createElement(ProofBlock, {
        lines: [{ lineNumber: 1, tokens: [{ text: "rfl" }] }],
        proofState: { hypotheses: [], goal: "True", accomplished: true },
      })
    );
    assert.ok(getByText("No goals remaining"));
  });

  it("formats inline code and math text", () => {
    const { container } = render(React.createElement(FormattedText, { text: "use `rfl` now" }));
    assert.equal(container.querySelector("code")?.textContent, "rfl");

    const math = render(
      React.createElement(MathText, { text: "## Heading\n\n`code` and $x^2$\n\n- one\n- two" })
    );
    assert.ok(math.getByRole("heading", { name: "Heading" }));
    assert.ok(math.getByText("code"));
    assert.equal(math.container.querySelectorAll("ul li").length, 2);
  });
});

describe("Theme controls", () => {
  it("toggles document theme and updates aria state", () => {
    setDocumentTheme("light", false);
    const { getByRole, unmount } = render(React.createElement(ThemeToggle));
    const toggle = getByRole("button", { name: "تغییر به حالت تیره" });
    fireEvent.click(toggle);
    assert.equal(document.documentElement.classList.contains("dark"), true);
    assert.equal(window.localStorage.getItem("borhan_theme"), "dark");
    assert.ok(getByRole("button", { name: "تغییر به حالت روشن" }));
    unmount();

    const segmented = render(React.createElement(ThemeSegmentedControl));
    assert.ok(segmented.getByRole("group"));
    const light = segmented.getByRole("button", { name: "روشن" });
    fireEvent.click(light);
    assert.equal(document.documentElement.classList.contains("dark"), false);
    assert.equal(light.getAttribute("aria-pressed"), "true");
  });
});
