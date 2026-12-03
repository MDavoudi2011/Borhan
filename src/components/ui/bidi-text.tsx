import * as React from "react";

const LTR_TOKEN_PATTERN =
  /([A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+)*(?:\s*\[[^\]]+\]|\s+[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)*|\s*[+=→←↔]\s*[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)*)*)/g;

export interface BidiTextProps {
  text: string;
}

export function BidiText({ text }: BidiTextProps) {
  const parts = text.split(LTR_TOKEN_PATTERN);

  return (
    <span className="inline">
      {parts.map((part, index) => {
        if (index % 2 === 1) {
          return (
            <span
              key={index}
              dir="ltr"
              className="whitespace-nowrap font-mono text-[0.92em] font-medium [unicode-bidi:isolate]"
            >
              {part}
            </span>
          );
        }
        return <React.Fragment key={index}>{part}</React.Fragment>;
      })}
    </span>
  );
}
