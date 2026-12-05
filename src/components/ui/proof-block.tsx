import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { cn } from "@/lib/utils";

export type ProofTokenKind = "plain" | "keyword" | "symbol" | "type" | "comment";

export interface ProofToken {
  readonly text: string;
  readonly kind?: ProofTokenKind;
}

export interface ProofLine {
  readonly lineNumber: number;
  readonly tokens: readonly ProofToken[];
  readonly highlighted?: boolean;
}

export interface ProofHypothesis {
  readonly name: string;
  readonly expression: string;
}

export interface ProofStatePreview {
  readonly hypotheses: readonly ProofHypothesis[];
  readonly goal: string;
  readonly accomplished?: boolean;
}

export interface ProofBlockProps extends React.ComponentProps<"div"> {
  title?: string;
  languageLabel?: string;
  lines: readonly ProofLine[];
  proofState?: ProofStatePreview;
}

const TOKEN_KIND_CLASSES: Record<ProofTokenKind, string> = {
  plain: "text-foreground",
  keyword: "font-semibold text-code-keyword",
  symbol: "font-normal text-code-symbol",
  type: "font-medium text-code-type",
  comment: "text-code-comment",
};

function InlineCode({
  className,
  children,
  ...props
}: React.ComponentProps<"code">) {
  const isShortToken =
    typeof children === "string" && children.trim().length <= 14;
  return (
    <code
      dir="ltr"
      data-slot="inline-code"
      className={cn(
        "mx-0.5 inline max-w-full rounded-md bg-muted/70 px-1.5 py-0.5 align-baseline font-mono text-[0.83em] leading-snug text-foreground [unicode-bidi:isolate]",
        isShortToken ? "whitespace-nowrap" : "break-words",
        className
      )}
      {...props}
    >
      {children}
    </code>
  );
}

function ProofBlock({
  title,
  languageLabel = "Lean 4",
  lines,
  proofState,
  className,
  ...props
}: ProofBlockProps) {
  const isAccomplished = Boolean(proofState?.accomplished);

  return (
    <div
      data-slot="proof-block"
      className={cn(
        "overflow-hidden rounded-xl border bg-surface-code transition-colors duration-200",
        isAccomplished ? "border-success-border" : "border-border",
        className
      )}
      {...props}
    >
      {title ? (
        <div className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-2.5">
          <span className="text-xs font-semibold text-foreground">
            <BidiText text={title} />
          </span>
          <span
            dir="ltr"
            className="font-mono text-xs text-muted-foreground"
          >
            {languageLabel}
          </span>
        </div>
      ) : null}

      <div dir="ltr" className="overflow-x-auto px-4 py-3.5 text-left">
        <pre className="font-mono text-sm leading-7 tabular-nums">
          <code className="flex flex-col">
            {lines.map((line) => (
              <span
                key={line.lineNumber}
                className={cn(
                  "flex min-w-max items-baseline gap-4 rounded-sm px-2 transition-colors duration-150",
                  line.highlighted &&
                    (isAccomplished ? "bg-success-surface" : "bg-accent")
                )}
              >
                <span
                  aria-hidden="true"
                  className="w-5 shrink-0 select-none text-right text-xs text-muted-foreground"
                >
                  {line.lineNumber}
                </span>
                <span className="whitespace-pre">
                  {line.tokens.map((token, idx) => (
                    <span
                      key={`${line.lineNumber}-${idx}`}
                      className={TOKEN_KIND_CLASSES[token.kind ?? "plain"]}
                    >
                      {token.text}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </code>
        </pre>
      </div>

      {proofState ? (
        <div
          dir="ltr"
          className={cn(
            "overflow-x-auto border-t px-4 py-3.5 text-left font-mono text-sm leading-7 transition-colors duration-200",
            isAccomplished
              ? "border-success-border bg-success-surface"
              : "border-border bg-card"
          )}
        >
          <div className="mb-1.5 text-xs font-medium text-muted-foreground">
            Tactic state
          </div>
          {isAccomplished ? (
            <p className="flex items-center gap-2 font-semibold text-success-foreground">
              <CheckCircle2
                aria-hidden="true"
                strokeWidth={2}
                className="size-4 shrink-0 text-success"
              />
              <span>No goals remaining</span>
            </p>
          ) : (
            <div className="flex min-w-max flex-col gap-0.5">
              {proofState.hypotheses.map((hyp) => (
                <div key={hyp.name} className="whitespace-pre">
                  <span className="text-foreground">{hyp.name}</span>
                  <span className="text-code-comment"> : </span>
                  <span className="font-medium text-code-type">
                    {hyp.expression}
                  </span>
                </div>
              ))}
              <div className="mt-1 whitespace-pre border-t border-border pt-1.5">
                <span className="font-normal text-code-symbol">⊢ </span>
                <span className="font-medium text-foreground">
                  {proofState.goal}
                </span>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export { ProofBlock, InlineCode };
