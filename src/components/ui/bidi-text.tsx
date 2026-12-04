import * as React from "react";

const BOLD_PATTERN = /(\*\*[^*\n]+?(?:\*(?!\*)[^*\n]+?)*\*\*)/g;

const LTR_TOKEN_PATTERN =
  /([A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+)*(?:\s*\[[^\]]+\]|\s+[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)*|\s*[+=→←↔]\s*[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)*)*)/g;

export interface BidiTextProps {
  text: string;
}

function renderBidiRuns(input: string, keyPrefix: string): React.ReactNode[] {
  const parts = input.split(LTR_TOKEN_PATTERN);
  return parts.map((part, index) => {
    if (index % 2 === 1) {
      const isShort = part.trim().length <= 14;
      return (
        <span
          key={`${keyPrefix}-${index}`}
          dir="ltr"
          className={
            isShort
              ? "whitespace-nowrap font-mono text-[0.86em] font-medium [unicode-bidi:isolate]"
              : "font-mono text-[0.86em] font-medium [unicode-bidi:isolate]"
          }
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={`${keyPrefix}-${index}`}>{part}</React.Fragment>;
  });
}

export function BidiText({ text }: BidiTextProps) {
  const segments = text.split(BOLD_PATTERN);

  return (
    <span className="inline">
      {segments.map((segment, index) => {
        if (
          index % 2 === 1 &&
          segment.startsWith("**") &&
          segment.endsWith("**") &&
          segment.length > 4
        ) {
          return (
            <strong key={index} className="font-bold text-foreground">
              {renderBidiRuns(segment.slice(2, -2), `b-${index}`)}
            </strong>
          );
        }
        return (
          <React.Fragment key={index}>
            {renderBidiRuns(segment, `p-${index}`)}
          </React.Fragment>
        );
      })}
    </span>
  );
}
