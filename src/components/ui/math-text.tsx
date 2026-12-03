import * as React from "react";
import katex from "katex";
import { InlineCode } from "@/components/ui/proof-block";
import { cn } from "@/lib/utils";

export interface MathTextProps {
  text: string;
  className?: string;
}

type Segment =
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "display"; readonly value: string }
  | { readonly kind: "inline"; readonly value: string }
  | { readonly kind: "code"; readonly value: string };

const TOKEN_REGEX = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|`[^`\n]+?`)/g;

function tokenizeMathText(input: string): Segment[] {
  const segments: Segment[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(TOKEN_REGEX)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      segments.push({ kind: "text", value: input.slice(lastIndex, start) });
    }

    const token = match[0];
    if (token.startsWith("$$") && token.endsWith("$$") && token.length > 4) {
      segments.push({ kind: "display", value: token.slice(2, -2).trim() });
    } else if (token.startsWith("$") && token.endsWith("$") && token.length > 2) {
      segments.push({ kind: "inline", value: token.slice(1, -1).trim() });
    } else if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      segments.push({ kind: "code", value: token.slice(1, -1) });
    } else {
      segments.push({ kind: "text", value: token });
    }

    lastIndex = start + token.length;
  }

  if (lastIndex < input.length) {
    segments.push({ kind: "text", value: input.slice(lastIndex) });
  }

  return segments;
}

function renderKatex(latex: string, displayMode: boolean): string {
  return katex.renderToString(latex, {
    displayMode,
    throwOnError: false,
    strict: "ignore",
    trust: false,
  });
}

export function MathText({ text, className }: MathTextProps) {
  const paragraphs = text.split(/\n{2,}/);

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {paragraphs.map((para, pIdx) => {
        const trimmed = para.trim();
        if (!trimmed) return null;

        if (
          trimmed.startsWith("$$") &&
          trimmed.endsWith("$$") &&
          trimmed.indexOf("$$", 2) === trimmed.length - 2
        ) {
          const html = renderKatex(trimmed.slice(2, -2).trim(), true);
          return (
            <div
              key={pIdx}
              dir="ltr"
              className="overflow-x-auto rounded-xl border border-border bg-card px-4 py-3 text-center"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        const segments = tokenizeMathText(trimmed);

        return (
          <p key={pIdx} className="leading-[2.05]">
            {segments.map((seg, sIdx) => {
              if (seg.kind === "display") {
                const html = renderKatex(seg.value, true);
                return (
                  <span
                    key={sIdx}
                    dir="ltr"
                    className="my-2.5 block overflow-x-auto rounded-xl border border-border bg-card px-4 py-3 text-center"
                    dangerouslySetInnerHTML={{ __html: html }}
                  />
                );
              }
              if (seg.kind === "inline") {
                const html = renderKatex(seg.value, false);
                return (
                  <span
                    key={sIdx}
                    dir="ltr"
                    className="mx-0.5 inline-block align-baseline [unicode-bidi:isolate]"
                    dangerouslySetInnerHTML={{ __html: html }}
                  />
                );
              }
              if (seg.kind === "code") {
                return <InlineCode key={sIdx}>{seg.value}</InlineCode>;
              }
              return <React.Fragment key={sIdx}>{seg.value}</React.Fragment>;
            })}
          </p>
        );
      })}
    </div>
  );
}

