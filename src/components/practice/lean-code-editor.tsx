"use client";

import { useRef } from "react";
import type { ProofTokenKind } from "@/components/ui/proof-block";
import { toProofLines } from "@/engine/lean-tokenizer";
import { cn } from "@/lib/utils";

const LEAN_SYMBOLS = ["←", "→", "∀", "∧", "∨", "¬", "⟨", "⟩"] as const;

const TOKEN_CLASSES: Record<ProofTokenKind, string> = {
  plain: "text-foreground",
  keyword: "text-code-keyword",
  symbol: "text-code-symbol",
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
    window.requestAnimationFrame(() => {
      ta.focus();
      const pos = start + snippet.length;
      ta.setSelectionRange(pos, pos);
    });
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>): void {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      onRun();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      insertAtCursor("  ");
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface-code">
      <div
        dir="ltr"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-1.5"
      >
        <span className="font-mono text-[11px] font-semibold text-muted-foreground">
          Lean 4
        </span>

        <div
          role="toolbar"
          aria-label="درج سریع نمادهای منطقی"
          className="flex flex-wrap items-center gap-1"
        >
          {LEAN_SYMBOLS.map((sym) => (
            <button
              key={sym}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertAtCursor(sym)}
              aria-label={`درج ${sym}`}
              className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md border border-border bg-background px-1.5 font-mono text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
          className="w-10 shrink-0 select-none overflow-hidden border-e border-border/70 bg-card/50 py-4 text-right font-mono text-[13px] leading-7 tabular-nums text-muted-foreground"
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
            className="pointer-events-none absolute inset-0 overflow-hidden p-4 font-mono text-[13px] leading-7 font-normal whitespace-pre"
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
            onChange={(e) => onChange(e.target.value)}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            aria-label="ویرایشگر کد Lean 4"
            className="absolute inset-0 size-full resize-none overflow-auto bg-transparent p-4 font-mono text-[13px] leading-7 font-normal whitespace-pre text-transparent caret-foreground outline-none selection:bg-primary/25"
          />
        </div>
      </div>
    </div>
  );
}
