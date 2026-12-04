export interface EditTransform {
  readonly value: string;
  readonly cursor: number;
}

const OPEN_TO_CLOSE: Readonly<Record<string, string>> = {
  "[": "]",
  "(": ")",
  "⟨": "⟩",
};

const CLOSING_CHARS = new Set(["]", ")", "⟩"]);

/**
 * Computes smart auto-indentation when pressing Enter in Lean 4 code:
 * inherits current line indent and adds 2 spaces after `:= by`, `by`, `·`, `|`, or `=>`.
 */
export function applySmartEnter(
  value: string,
  start: number,
  end: number
): EditTransform {
  const before = value.slice(0, start);
  const after = value.slice(end);
  const lineStart = before.lastIndexOf("\n") + 1;
  const currentLine = before.slice(lineStart);
  const baseIndent = /^[\t ]*/.exec(currentLine)?.[0] ?? "";
  const trimmed = currentLine.trimEnd();
  const shouldIncrease = /(?::=\s*by|\bby|·|\||=>)$/.test(trimmed);
  const nextIndent = shouldIncrease ? `${baseIndent}  ` : baseIndent;
  const inserted = `\n${nextIndent}`;
  return {
    value: before + inserted + after,
    cursor: start + inserted.length,
  };
}

/** Outdents the current line by up to 2 spaces on Shift+Tab. */
export function applyOutdent(value: string, cursor: number): EditTransform | null {
  const lineStart = value.lastIndexOf("\n", cursor - 1) + 1;
  const linePrefix = value.slice(lineStart, lineStart + 2);
  let removeCount = 0;
  if (linePrefix === "  ") removeCount = 2;
  else if (linePrefix.startsWith(" ") || linePrefix.startsWith("\t")) removeCount = 1;
  if (removeCount === 0) return null;

  const nextValue = value.slice(0, lineStart) + value.slice(lineStart + removeCount);
  const nextCursor = Math.max(lineStart, cursor - removeCount);
  return { value: nextValue, cursor: nextCursor };
}

/** Auto-closes `[`, `(`, `⟨` or skips over an already-present closing bracket. */
export function applyAutoPairKey(
  key: string,
  value: string,
  start: number,
  end: number
): EditTransform | null {
  const close = OPEN_TO_CLOSE[key];
  if (close) {
    const selected = value.slice(start, end);
    const nextValue =
      value.slice(0, start) + key + selected + close + value.slice(end);
    return {
      value: nextValue,
      cursor: start + 1 + selected.length,
    };
  }

  if (start === end && CLOSING_CHARS.has(key) && value[start] === key) {
    return { value, cursor: start + 1 };
  }

  return null;
}

/** Deletes both characters of an empty bracket pair `[]`, `()`, `⟨⟩` on Backspace. */
export function applyPairBackspace(
  value: string,
  start: number,
  end: number
): EditTransform | null {
  if (start !== end || start === 0) return null;
  const prev = value[start - 1];
  const next = value[start];
  if (OPEN_TO_CLOSE[prev] === next) {
    return {
      value: value.slice(0, start - 1) + value.slice(start + 1),
      cursor: start - 1,
    };
  }
  return null;
}

