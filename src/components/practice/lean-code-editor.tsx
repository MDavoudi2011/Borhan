"use client";

import { useRef } from "react";
import type { ProofTokenKind } from "@/components/ui/proof-block";
import { toProofLines } from "@/engine/lean-tokenizer";
import {
  applyLeanUnicodeAtCursor,
  applyLeanUnicodeOnTab,
  normalizeLeanUnicode,
} from "@/engine/lean-unicode";
import { cn } from "@/lib/utils";

const LEAN_SYMBOLS = ["←", "→", "∀", "∃", "∧", "∨", "¬", "⟨", "⟩"] as const;

const TOKEN_CLASSES: Record<ProofTokenKind, string> = {
  plain: "text-foreground",
  keyword: "text-code-keyword",
  symbol: "font-normal text-code-symbol",
  type: "text-code-type",
  comment: "text-code-comment",
};

export interface LeanCodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  onRun: () => void;
  errorLine?: number;
}

export function LeanCodeEditor({
  value,
  onChange,
  onRun,
  errorLine,
}: LeanCodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const rawLines = value.replace(/\r\n/g, "\n").split("\n");
  const highlightedLines = toProofLines(rawLines);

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
  }

  function restoreCursor(pos: number): void {
    window.requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(pos, pos);
    });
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
    restoreCursor(start + snippet.length);
  }

  function handleChange(event: React.ChangeEvent<HTMLTextAreaElement>): void {
    const rawNext = event.target.value;
    const cursor = event.target.selectionStart ?? rawNext.length;

    // Handle multi-character paste containing \forall, \exists, etc.
    if (rawNext.length - value.length > 1) {
      const before = normalizeLeanUnicode(rawNext.slice(0, cursor));
      const after = normalizeLeanUnicode(rawNext.slice(cursor));
      const normalized = before + after;
      onChange(normalized);
      if (normalized !== rawNext) {
        restoreCursor(before.length);
      }
      return;
    }

    const result = applyLeanUnicodeAtCursor(rawNext, cursor);
    onChange(result.value);
    if (result.replaced) {
      restoreCursor(result.cursor);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>): void {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      onRun();
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      const ta = textareaRef.current;
      const cursor = ta?.selectionStart ?? value.length;
      const tabResult = applyLeanUnicodeOnTab(value, cursor);
      if (tabResult.replaced) {
        onChange(tabResult.value);
        restoreCursor(tabResult.cursor);
      } else {
        insertAtCursor("  ");
      }
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface-code">
      <div
        dir="ltr"
        className="flex h-9 shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-border bg-card px-3 whitespace-nowrap"
      >
        <span className="shrink-0 font-mono text-[11px] font-semibold text-muted-foreground">
          Lean 4
        </span>

        <div
          role="toolbar"
          aria-label="درج سریع نمادهای منطقی"
          className="flex shrink-0 items-center gap-1"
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
      </div>

      <div dir="ltr" className="relative flex min-h-0 flex-1 overflow-hidden text-left">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-10 shrink-0 select-none overflow-hidden border-e border-border/70 bg-card/50 py-3.5 text-right font-mono text-[13px] leading-6 tabular-nums text-muted-foreground"
        >
          {rawLines.map((_, idx) => {
            const lineNum = idx + 1;
            const isErr = errorLine === lineNum;
            return (
              <div
                key={lineNum}
                className={cn(
                  "pe-2.5",
                  isErr && "bg-destructive-surface font-bold text-destructive"
                )}
              >
                {lineNum}
              </div>
            );
          })}
        </div>

        <div className="relative min-w-0 flex-1 overflow-hidden">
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
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            aria-label="ویرایشگر کد Lean 4"
            className="absolute inset-0 size-full resize-none overflow-auto bg-transparent p-3.5 font-mono text-[13px] leading-6 font-normal whitespace-pre text-transparent caret-foreground outline-none selection:bg-primary/25"
          />
        </div>
      </div>
    </div>
  );
}
