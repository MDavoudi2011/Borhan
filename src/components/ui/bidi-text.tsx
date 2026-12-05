import * as React from "react";

const BOLD_PATTERN = /(\*\*[^*\n]+?(?:\*(?!\*)[^*\n]+?)*\*\*)/g;

const FORMAL_ATOM =
  "(?:\\[[^\\u0600-\\u06FF\\]]+\\]|⟨[^\\u0600-\\u06FF⟩]+⟩|\\([^\\u0600-\\u06FF()]*[A-Za-z0-9⊢∀∃→←↔∧∨¬⟨⟩:=][^\\u0600-\\u06FF()]*\\)|[A-Za-z][A-Za-z0-9_']*(?:\\.[A-Za-z0-9_']+)*|\\d+|:=|[⊢∀∃→←↔∧∨¬⟨⟩])";

const FORMAL_JOIN = "(?:\\s*(?:\\+|-|\\*|=|:=|→|←|↔|∧|∨|\\||/|::|:|,)\\s*|\\s+)";

const FORMAL_EXPR_REGEX = new RegExp(
  `(?:[¬←⊢]+\\s*)?${FORMAL_ATOM}(?:${FORMAL_JOIN}(?:[¬←⊢]+\\s*)?${FORMAL_ATOM})*`,
  "g"
);

const STANDALONE_COLON_IN_PARENS = /\(:\)/g;

export interface BidiSegment {
  readonly ltr: boolean;
  readonly text: string;
}

function hasOuterMatchingParens(text: string): boolean {
  if (!text.startsWith("(") || !text.endsWith(")")) return false;
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")") {
      depth--;
      if (depth === 0 && i < text.length - 1) return false;
    }
  }
  return depth === 0;
}

export function tokenizeBidiRuns(input: string): BidiSegment[] {
  const segments: BidiSegment[] = [];
  let lastIndex = 0;

  const matches: Array<{ start: number; end: number; text: string }> = [];

  for (const m of input.matchAll(FORMAL_EXPR_REGEX)) {
    const start = m.index ?? 0;
    let text = m[0];
    let end = start + text.length;

    // Trim trailing sentence punctuation or stray connectors that belong to Persian prose
    while (text.length > 0 && /[\s.,:;/]$/.test(text)) {
      text = text.slice(0, -1);
      end--;
    }

    if (!text) continue;
    matches.push({ start, end, text });
  }

  // Also capture standalone `(:)` colon notation
  for (const m of input.matchAll(STANDALONE_COLON_IN_PARENS)) {
    const start = (m.index ?? 0) + 1;
    const end = start + 1;
    const overlaps = matches.some((ex) => start >= ex.start && end <= ex.end);
    if (!overlaps) {
      matches.push({ start, end, text: ":" });
    }
  }

  matches.sort((a, b) => a.start - b.start);

  for (const match of matches) {
    if (match.start < lastIndex) continue;

    let { start, end, text } = match;

    // If outer parentheses wrap the entire matched expression (e.g. `(⊢)` or `(P ∨ Q → Q ∨ P)`),
    // peel them out so Persian prose parentheses mirror cleanly while the inner formula stays LTR.
    while (hasOuterMatchingParens(text) && text.length > 2) {
      start += 1;
      end -= 1;
      text = text.slice(1, -1);
    }

    if (start > lastIndex) {
      segments.push({ ltr: false, text: input.slice(lastIndex, start) });
    }

    segments.push({ ltr: true, text });
    lastIndex = end;
  }

  if (lastIndex < input.length) {
    segments.push({ ltr: false, text: input.slice(lastIndex) });
  }

  return segments;
}

export function renderBidiRuns(
  input: string,
  keyPrefix: string
): React.ReactNode[] {
  const segments = tokenizeBidiRuns(input);

  return segments.map((seg, index) => {
    if (seg.ltr) {
      const isShort = seg.text.trim().length <= 16;
      return (
        <span
          key={`${keyPrefix}-${index}`}
          dir="ltr"
          className={
            isShort
              ? "inline-block whitespace-nowrap font-mono text-[0.9em] font-medium [unicode-bidi:isolate]"
              : "font-mono text-[0.9em] font-medium [unicode-bidi:isolate]"
          }
        >
          {seg.text}
        </span>
      );
    }
    return (
      <React.Fragment key={`${keyPrefix}-${index}`}>{seg.text}</React.Fragment>
    );
  });
}

export interface BidiTextProps {
  text: string;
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
            <strong key={index} className="font-bold">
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
