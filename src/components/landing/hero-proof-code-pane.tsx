import type { ProofTokenKind } from "@/components/ui/proof-block";
import { toProofLines } from "@/engine/lean-tokenizer";
import { cn } from "@/lib/utils";

const TOKEN_CLASSES: Record<ProofTokenKind, string> = {
  plain: "text-foreground",
  keyword: "font-semibold text-code-keyword",
  symbol: "font-semibold text-code-symbol",
  type: "font-medium text-code-type",
  comment: "text-code-comment",
};

export interface HeroProofCodePaneProps {
  codeLines: readonly string[];
  activeLine: number;
  verified: boolean;
}

export function HeroProofCodePane({
  codeLines,
  activeLine,
  verified,
}: HeroProofCodePaneProps) {
  const lines = toProofLines(codeLines, activeLine);

  return (
    <div
      dir="ltr"
      className="min-h-[104px] w-full min-w-0 max-w-full overflow-x-auto bg-surface-code px-4 py-3.5 text-left"
    >
      <pre className="font-mono text-xs leading-7 tabular-nums sm:text-[13px]">
        <code className="flex flex-col">
          {lines.map((line) => (
            <span
              key={line.lineNumber}
              className={cn(
                "flex min-w-max items-baseline gap-3 rounded-sm px-2 transition-colors duration-200",
                line.highlighted &&
                  (verified ? "bg-success-surface" : "bg-accent")
              )}
            >
              <span
                aria-hidden="true"
                className="w-3.5 shrink-0 select-none text-right text-xs text-muted-foreground"
              >
                {line.lineNumber}
              </span>
              <span className="whitespace-pre">
                {line.tokens.map((token, tIdx) => (
                  <span
                    key={`${line.lineNumber}-${tIdx}`}
                    className={TOKEN_CLASSES[token.kind ?? "plain"]}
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
  );
}

