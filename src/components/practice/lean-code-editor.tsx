"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Loader2, Play, RotateCcw } from "lucide-react";
import { EditorAutocomplete } from "@/components/practice/editor-autocomplete";
import type { ProofTokenKind } from "@/components/ui/proof-block";
import { PRACTICE_COPY } from "@/data/practice";
import {
  getLeanCompletions,
  type AutocompleteItem,
  type AutocompleteResult,
} from "@/engine/lean-autocomplete";
import {
  applyAutoPairKey,
  applyOutdent,
  applyPairBackspace,
  applySmartEnter,
} from "@/engine/lean-editor-editing";
import { toProofLines } from "@/engine/lean-tokenizer";
import {
  applyLeanUnicodeAtCursor,
  applyLeanUnicodeOnTab,
  normalizeLeanUnicode,
} from "@/engine/lean-unicode";
import { cn } from "@/lib/utils";

const LEAN_SYMBOLS = ["←", "→", "↔", "∀", "∃", "∧", "∨", "¬", "⟨", "⟩"] as const;
const LINE_HEIGHT_PX = 24;
const CHAR_WIDTH_PX = 7.8;
const EDITOR_PAD_PX = 14;

const TOKEN_CLASSES: Record<ProofTokenKind, string> = {
  plain: "text-foreground",
  keyword: "text-code-keyword",
  symbol: "font-normal text-code-symbol",
  type: "text-code-type",
  comment: "text-code-comment",
};

interface PopupPos {
  readonly top: number;
  readonly left: number;
}

export interface LeanCodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  onRun: () => void;
  onReset: () => void;
  errorLine?: number;
  hideRunButton?: boolean;
  compactRunButton?: boolean;
  isRunning?: boolean;
  focusLine?: { readonly line: number; readonly tick: number } | null;
}

export function LeanCodeEditor({
  value,
  onChange,
  onRun,
  onReset,
  errorLine,
  hideRunButton = false,
  compactRunButton = false,
  isRunning = false,
  focusLine = null,
}: LeanCodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const editorBoxRef = useRef<HTMLDivElement>(null);

  const [completion, setCompletion] = useState<AutocompleteResult | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [popupPos, setPopupPos] = useState<PopupPos>({ top: 38, left: 14 });
  const autocompleteId = useId();
  const listboxId = `${autocompleteId}-listbox`;

  const rawLines = value.replace(/\r\n/g, "\n").split("\n");
  const highlightedLines = toProofLines(rawLines);

  const restoreCursor = useCallback((pos: number) => {
    window.requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(pos, pos);
    });
  }, []);

  useEffect(() => {
    if (!focusLine) return;
    const ta = textareaRef.current;
    if (!ta) return;

    const targetIdx = Math.max(0, focusLine.line - 1);
    const normalized = value.replace(/\r\n/g, "\n");
    const splitLines = normalized.split("\n");
    const clampedIdx = Math.min(targetIdx, Math.max(0, splitLines.length - 1));
    let charOffset = 0;
    for (let i = 0; i < clampedIdx; i++) {
      charOffset += (splitLines[i]?.length ?? 0) + 1;
    }
    const lineEnd = charOffset + (splitLines[clampedIdx]?.length ?? 0);

    const desiredScrollTop = Math.max(
      0,
      clampedIdx * LINE_HEIGHT_PX - Math.floor(ta.clientHeight / 3)
    );

    window.requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.scrollTop = desiredScrollTop;
      if (preRef.current) preRef.current.scrollTop = desiredScrollTop;
      if (gutterRef.current) gutterRef.current.scrollTop = desiredScrollTop;
      el.focus({ preventScroll: true });
      el.setSelectionRange(charOffset, lineEnd);
    });
    // Only react to explicit jump requests (tick/line changes).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusLine?.line, focusLine?.tick]);

  const updateCompletion = useCallback(
    (code: string, cursor: number, explicit = false) => {
      const next = getLeanCompletions(code, cursor, explicit);
      setCompletion(next);
      setSelectedIndex(0);
      if (!next) return;

      const ta = textareaRef.current;
      const box = editorBoxRef.current;
      const before = code.slice(0, cursor);
      const lines = before.split("\n");
      const lineIdx = lines.length - 1;
      const col = lines[lineIdx]?.length ?? 0;

      const scrollTop = ta?.scrollTop ?? 0;
      const scrollLeft = ta?.scrollLeft ?? 0;
      const boxW = box?.clientWidth ?? 320;
      const boxH = box?.clientHeight ?? 240;

      const rawTop = EDITOR_PAD_PX + (lineIdx + 1) * LINE_HEIGHT_PX - scrollTop + 2;
      const rawLeft = EDITOR_PAD_PX + col * CHAR_WIDTH_PX - scrollLeft;
      const estMenuH = Math.min(next.items.length, 8) * 30 + 10;

      const top =
        rawTop + estMenuH > boxH && rawTop - estMenuH - LINE_HEIGHT_PX > 4
          ? rawTop - estMenuH - LINE_HEIGHT_PX
          : Math.max(4, Math.min(rawTop, Math.max(4, boxH - estMenuH)));
      const left = Math.max(8, Math.min(rawLeft, Math.max(8, boxW - 264)));

      setPopupPos({ top, left });
    },
    []
  );

  const acceptCompletion = useCallback(
    (item: AutocompleteItem) => {
      if (!completion) return;
      const nextValue =
        value.slice(0, completion.replaceStart) +
        item.insertText +
        value.slice(completion.replaceEnd);
      const nextCursor =
        completion.replaceStart + item.insertText.length - (item.cursorBack ?? 0);
      onChange(nextValue);
      setCompletion(null);
      restoreCursor(nextCursor);
    },
    [completion, value, onChange, restoreCursor]
  );

  function syncScroll(): void {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
    if (completion) setCompletion(null);
  }

  function insertAtCursor(snippet: string): void {
    const ta = textareaRef.current;
    if (!ta) {
      onChange(value + snippet);
      return;
    }
    const start = ta.selectionStart ?? value.length;
    const end = ta.selectionEnd ?? value.length;
    const next = value.slice(0, start) + snippet + value.slice(end);
    onChange(next);
    setCompletion(null);
    restoreCursor(start + snippet.length);
  }

  function handleChange(event: React.ChangeEvent<HTMLTextAreaElement>): void {
    const rawNext = event.target.value;
    const cursor = event.target.selectionStart ?? rawNext.length;

    if (rawNext.length - value.length > 1) {
      const before = normalizeLeanUnicode(rawNext.slice(0, cursor));
      const after = normalizeLeanUnicode(rawNext.slice(cursor));
      const normalized = before + after;
      onChange(normalized);
      setCompletion(null);
      if (normalized !== rawNext) restoreCursor(before.length);
      return;
    }

    const unicodeRes = applyLeanUnicodeAtCursor(rawNext, cursor);
    onChange(unicodeRes.value);
    if (unicodeRes.replaced) {
      setCompletion(null);
      restoreCursor(unicodeRes.cursor);
    } else {
      updateCompletion(unicodeRes.value, unicodeRes.cursor, false);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>): void {
    if (
      (event.ctrlKey || event.metaKey || event.shiftKey) &&
      event.key === "Enter"
    ) {
      event.preventDefault();
      if (isRunning) return;
      setCompletion(null);
      onRun();
      return;
    }

    if (event.ctrlKey && event.key === " ") {
      event.preventDefault();
      const cursor = textareaRef.current?.selectionStart ?? value.length;
      updateCompletion(value, cursor, true);
      return;
    }

    if (completion && completion.items.length > 0) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % completion.items.length);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelectedIndex(
          (prev) => (prev - 1 + completion.items.length) % completion.items.length
        );
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setCompletion(null);
        return;
      }
      if (event.key === "Tab" || event.key === "Enter") {
        event.preventDefault();
        const chosen = completion.items[selectedIndex] ?? completion.items[0];
        if (chosen) acceptCompletion(chosen);
        return;
      }
    }

    const ta = textareaRef.current;
    const start = ta?.selectionStart ?? value.length;
    const end = ta?.selectionEnd ?? value.length;

    if (event.key === "Enter") {
      event.preventDefault();
      const next = applySmartEnter(value, start, end);
      onChange(next.value);
      setCompletion(null);
      restoreCursor(next.cursor);
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      if (event.shiftKey) {
        const out = applyOutdent(value, start);
        if (out) {
          onChange(out.value);
          restoreCursor(out.cursor);
        }
        return;
      }
      const tabRes = applyLeanUnicodeOnTab(value, start);
      if (tabRes.replaced) {
        onChange(tabRes.value);
        restoreCursor(tabRes.cursor);
      } else {
        insertAtCursor("  ");
      }
      return;
    }

    if (event.key === "Backspace") {
      const pairDel = applyPairBackspace(value, start, end);
      if (pairDel) {
        event.preventDefault();
        onChange(pairDel.value);
        restoreCursor(pairDel.cursor);
      }
      return;
    }

    if (!event.ctrlKey && !event.metaKey && !event.altKey) {
      const pair = applyAutoPairKey(event.key, value, start, end);
      if (pair) {
        event.preventDefault();
        onChange(pair.value);
        restoreCursor(pair.cursor);
        if (event.key === "[") updateCompletion(pair.value, pair.cursor, true);
      }
    }
  }

  const isAutocompleteOpen = Boolean(completion && completion.items.length > 0);
  const activeOptionIndex =
    completion && completion.items.length > 0
      ? Math.min(selectedIndex, completion.items.length - 1)
      : -1;
  const activeOptionId =
    isAutocompleteOpen && activeOptionIndex >= 0
      ? `${listboxId}-option-${activeOptionIndex}`
      : undefined;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface-code">
      <div
        dir="ltr"
        className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-2.5"
      >
        <div
          role="toolbar"
          aria-label="درج سریع نمادهای منطقی"
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-0.5"
        >
          {LEAN_SYMBOLS.map((sym) => (
            <button
              key={sym}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertAtCursor(sym)}
              aria-label={`درج ${sym}`}
              className="inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-md border border-border bg-background px-1.5 font-mono text-xs font-normal text-foreground transition-colors hover:border-primary/50 hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {sym}
            </button>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            dir="rtl"
            onClick={onReset}
            title={PRACTICE_COPY.workspace.resetLabel}
            aria-label={PRACTICE_COPY.workspace.resetLabel}
            className="inline-flex h-8 min-w-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-input bg-background px-2 text-xs font-semibold text-foreground shadow-[1.5px_1.5px_0_0_var(--input-edge)] transition-[color,background-color,transform,box-shadow] duration-150 hover:bg-muted active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-2.5"
          >
            <RotateCcw aria-hidden="true" strokeWidth={1.85} className="size-3.5 shrink-0" />
            <span className="hidden font-sans sm:inline">
              {PRACTICE_COPY.workspace.resetLabel}
            </span>
          </button>

          {!hideRunButton ? (
            <button
              type="button"
              dir="rtl"
              onClick={onRun}
              disabled={isRunning}
              aria-busy={isRunning}
              title={`${PRACTICE_COPY.workspace.runLabel} (Shift+Enter / Ctrl+Enter)`}
              aria-label={
                isRunning
                  ? PRACTICE_COPY.workspace.runningLabel
                  : PRACTICE_COPY.workspace.runLabel
              }
              className={cn(
                "inline-flex h-8 min-w-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-primary-border bg-primary px-2 text-xs font-bold text-primary-foreground shadow-[1.5px_1.5px_0_0_var(--primary-border)] transition-[color,background-color,transform,box-shadow] duration-150 hover:bg-primary-hover active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-80",
                !compactRunButton && "sm:px-3"
              )}
            >
              {isRunning ? (
                <Loader2
                  aria-hidden="true"
                  strokeWidth={2.2}
                  className="size-3.5 shrink-0 animate-spin"
                />
              ) : (
                <Play
                  aria-hidden="true"
                  strokeWidth={2.2}
                  className="size-3.5 shrink-0"
                />
              )}
              {!compactRunButton ? (
                <span className="hidden font-sans sm:inline">
                  {isRunning
                    ? PRACTICE_COPY.workspace.runningLabel
                    : PRACTICE_COPY.workspace.runLabel}
                </span>
              ) : null}
            </button>
          ) : null}
        </div>
      </div>

      <div dir="ltr" className="relative flex min-h-0 flex-1 overflow-hidden text-left">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-7 shrink-0 select-none overflow-hidden border-e border-border/70 bg-card/50 py-3.5 text-right font-mono text-[13px] leading-6 tabular-nums text-muted-foreground"
        >
          {rawLines.map((_, idx) => {
            const lineNum = idx + 1;
            const isErr = errorLine === lineNum;
            return (
              <div
                key={lineNum}
                className={cn(
                  "ps-1 pe-1.5",
                  isErr && "bg-destructive-surface font-bold text-destructive"
                )}
              >
                {lineNum}
              </div>
            );
          })}
        </div>

        <div ref={editorBoxRef} className="relative min-w-0 flex-1 overflow-hidden">
          <pre
            ref={preRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden p-3.5 font-mono text-[13px] leading-6 font-normal whitespace-pre"
          >
            {highlightedLines.map((line) => (
              <div
                key={line.lineNumber}
                className={cn(
                  "min-w-max rounded-xs",
                  errorLine === line.lineNumber && "bg-destructive-surface/65"
                )}
              >
                {line.tokens.map((tok, i) => (
                  <span
                    key={`${line.lineNumber}-${i}`}
                    className={TOKEN_CLASSES[tok.kind ?? "plain"]}
                  >
                    {tok.text}
                  </span>
                ))}
              </div>
            ))}
          </pre>

          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleChange}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            onBlur={() => setCompletion(null)}
            onClick={() => setCompletion(null)}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            role="combobox"
            aria-label="ویرایشگر کد Lean 4"
            aria-autocomplete="list"
            aria-expanded={isAutocompleteOpen}
            aria-controls={isAutocompleteOpen ? listboxId : undefined}
            aria-activedescendant={activeOptionId}
            className="absolute inset-0 size-full resize-none overflow-auto bg-transparent p-3.5 font-mono text-[13px] leading-6 font-normal whitespace-pre text-transparent caret-foreground outline-none selection:bg-primary/25"
          />

          {completion ? (
            <EditorAutocomplete
              id={listboxId}
              items={completion.items}
              selectedIndex={selectedIndex}
              top={popupPos.top}
              left={popupPos.left}
              onHover={setSelectedIndex}
              onSelect={acceptCompletion}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
