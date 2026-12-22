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
        <div className="flex items-center justify-between gap-2.5 border-b border-border bg-card px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5">
          <span className="min-w-0 truncate text-[11px] font-semibold text-foreground sm:text-xs">
            <BidiText text={title} />
          </span>
          <span
            dir="ltr"
            className="shrink-0 font-mono text-[11px] text-muted-foreground sm:text-xs"
          >
            {languageLabel}
          </span>
        </div>
      ) : null}

      <div dir="ltr" tabIndex={0} className="overflow-x-auto px-2.5 py-2.5 text-left sm:px-4 sm:py-3.5">
        <pre className="font-mono text-xs leading-6 tabular-nums sm:text-sm sm:leading-7">
          <code className="flex flex-col">
            {lines.map((line) => (
              <span
                key={line.lineNumber}
                className={cn(
                  "flex min-w-max items-baseline gap-2.5 rounded-sm px-1.5 transition-colors duration-150 sm:gap-4 sm:px-2",
                  line.highlighted &&
                    (isAccomplished ? "bg-success-surface" : "bg-accent")
                )}
              >
                <span
                  aria-hidden="true"
                  className="w-4 shrink-0 select-none text-right text-[11px] text-muted-foreground sm:w-5 sm:text-xs"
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
          tabIndex={0}
          className={cn(
            "overflow-x-auto border-t px-3 py-2.5 text-left font-mono text-xs leading-6 transition-colors duration-200 sm:px-4 sm:py-3.5 sm:text-sm sm:leading-7",
            isAccomplished
              ? "border-success-border bg-success-surface"
              : "border-border bg-card"
          )}
        >
          <div className="mb-1 text-[11px] font-medium text-muted-foreground sm:mb-1.5 sm:text-xs">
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
