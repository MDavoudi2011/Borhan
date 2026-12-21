import * as React from "react";
import katex from "katex";
import { renderBidiRuns } from "@/components/ui/bidi-text";
import { InlineCode } from "@/components/ui/proof-block";
import { cn } from "@/lib/utils";

export interface MathTextProps {
  text: string;
  className?: string;
}

type InlineSegment =
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "display"; readonly value: string }
  | { readonly kind: "inline"; readonly value: string }
  | { readonly kind: "code"; readonly value: string };

type Segment =
  | InlineSegment
  | { readonly kind: "bold"; readonly children: readonly InlineSegment[] };

const OUTER_TOKEN_REGEX =
  /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|`[^`\n]+?`|\*\*[^*\n]+?(?:\*(?!\*)[^*\n]+?)*\*\*)/g;

const INNER_TOKEN_REGEX = /(\$[^$\n]+?\$|`[^`\n]+?`)/g;

function tokenizeInner(input: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(INNER_TOKEN_REGEX)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      segments.push({ kind: "text", value: input.slice(lastIndex, start) });
    }

    const token = match[0];
    if (token.startsWith("$") && token.endsWith("$") && token.length > 2) {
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

function tokenizeMathText(input: string): Segment[] {
  const segments: Segment[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(OUTER_TOKEN_REGEX)) {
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
    } else if (
      token.startsWith("**") &&
      token.endsWith("**") &&
      token.length > 4
    ) {
      segments.push({
        kind: "bold",
        children: tokenizeInner(token.slice(2, -2)),
      });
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

function renderInlineSegment(seg: InlineSegment, key: React.Key) {
  if (seg.kind === "display") {
    const html = renderKatex(seg.value, true);
    return (
      <span
        key={key}
        dir="ltr"
        className="my-2 block overflow-x-auto rounded-xl border border-border bg-secondary/30 px-3 py-2.5 text-center sm:my-2.5 sm:px-4 sm:py-3"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  if (seg.kind === "inline") {
    const html = renderKatex(seg.value, false);
    return (
      <span
        key={key}
        dir="ltr"
        className="mx-0.5 inline-block align-baseline [unicode-bidi:isolate]"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  if (seg.kind === "code") {
    return <InlineCode key={key}>{seg.value}</InlineCode>;
  }
  return (
    <React.Fragment key={key}>
      {renderBidiRuns(seg.value, String(key))}
    </React.Fragment>
  );
}

function renderRichInline(text: string): React.ReactNode {
  const segments = tokenizeMathText(text);
  return segments.map((seg, sIdx) => {
    if (seg.kind === "bold") {
      return (
        <strong key={sIdx} className="font-bold text-foreground">
          {seg.children.map((child, cIdx) =>
            renderInlineSegment(child, `${sIdx}-${cIdx}`)
          )}
        </strong>
      );
    }
    return renderInlineSegment(seg, sIdx);
  });
}

function renderLinesWithBreaks(text: string): React.ReactNode {
  const lines = text.split("\n");
  return lines.map((line, idx) => (
    <React.Fragment key={idx}>
      {idx > 0 ? <br /> : null}
      {renderRichInline(line)}
    </React.Fragment>
  ));
}

export function MathText({ text, className }: MathTextProps) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);

  return (
    <div
      className={cn(
        "flex flex-col gap-2 text-start [text-wrap:pretty] sm:gap-3",
        className
      )}
    >
      {blocks.map((block, bIdx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        if (
          trimmed.startsWith("$$") &&
          trimmed.endsWith("$$") &&
          trimmed.indexOf("$$", 2) === trimmed.length - 2
        ) {
          const html = renderKatex(trimmed.slice(2, -2).trim(), true);
          return (
            <div
              key={bIdx}
              dir="ltr"
              className="overflow-x-auto rounded-xl border border-border bg-secondary/30 px-3 py-2.5 text-center sm:px-4 sm:py-3"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        const lines = trimmed.split("\n");
        const firstLine = lines[0]?.trim() ?? "";
        const headingMatch = /^(#{1,3})\s+([\s\S]+)$/.exec(firstLine);
        if (headingMatch && lines.length === 1) {
          const level = headingMatch[1].length;
          const headingText = headingMatch[2].trim();
          if (level === 1) {
            return (
              <h2
                key={bIdx}
                className="pt-1 text-base font-bold text-foreground sm:text-lg"
              >
                {renderRichInline(headingText)}
              </h2>
            );
          }
          if (level === 2) {
            return (
              <h3
                key={bIdx}
                className="pt-1 text-sm font-bold text-foreground sm:text-base"
              >
                {renderRichInline(headingText)}
              </h3>
            );
          }
          return (
            <h4
              key={bIdx}
              className="pt-0.5 text-xs font-bold text-foreground sm:text-sm"
            >
              {renderRichInline(headingText)}
            </h4>
          );
        }

        const isBulletList =
          lines.length > 0 &&
          lines.every((line) => /^[-*]\s+/.test(line.trim()));
        if (isBulletList) {
          return (
            <ul
              key={bIdx}
              className="flex list-disc flex-col gap-1.5 ps-5 marker:text-primary/70"
            >
              {lines.map((line, lIdx) => (
                <li key={lIdx} className="[text-wrap:pretty]">
                  {renderRichInline(line.trim().replace(/^[-*]\s+/, ""))}
                </li>
              ))}
            </ul>
          );
        }

        if (headingMatch && lines.length > 1) {
          const level = headingMatch[1].length;
          const headingText = headingMatch[2].trim();
          const restLines = lines.slice(1);
          const restIsList = restLines.every((l) => /^[-*]\s+/.test(l.trim()));
          return (
            <div key={bIdx} className="flex flex-col gap-2">
              {level === 1 ? (
                <h2 className="pt-1 text-base font-bold text-foreground sm:text-lg">
                  {renderRichInline(headingText)}
                </h2>
              ) : level === 2 ? (
                <h3 className="pt-1 text-sm font-bold text-foreground sm:text-base">
                  {renderRichInline(headingText)}
                </h3>
              ) : (
                <h4 className="pt-0.5 text-xs font-bold text-foreground sm:text-sm">
                  {renderRichInline(headingText)}
                </h4>
              )}
              {restIsList ? (
                <ul className="flex list-disc flex-col gap-1.5 ps-5 marker:text-primary/70">
                  {restLines.map((line, lIdx) => (
                    <li key={lIdx} className="[text-wrap:pretty]">
                      {renderRichInline(line.trim().replace(/^[-*]\s+/, ""))}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="[text-wrap:pretty]">
                  {renderLinesWithBreaks(restLines.join("\n"))}
                </p>
              )}
            </div>
          );
        }

        return (
          <p key={bIdx} className="[text-wrap:pretty]">
            {renderLinesWithBreaks(trimmed)}
          </p>
        );
      })}
    </div>
  );
}
