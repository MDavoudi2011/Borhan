/**
 * Real-time Lean 4 backslash abbreviation converter (modeled on vscode-lean4).
 * Converts sequences like `\forall`, `\exists`, `\to`, `\<-`, `\and`, `\<`, `\>`
 * into their standard Unicode mathematical symbols while preserving cursor offset.
 */

const IMMEDIATE_ABBREVIATIONS: readonly (readonly [string, string])[] = [
  ["\\leftrightarrow", "↔"],
  ["\\rightarrow", "→"],
  ["\\leftarrow", "←"],
  ["\\forall", "∀"],
  ["\\exists", "∃"],
  ["\\langle", "⟨"],
  ["\\rangle", "⟩"],
  ["\\vdash", "⊢"],
  ["\\lnot", "¬"],
  ["\\land", "∧"],
  ["\\lor", "∨"],
  ["\\and", "∧"],
  ["\\neg", "¬"],
  ["\\not", "¬"],
  ["\\iff", "↔"],
  ["\\neq", "≠"],
  ["\\Nat", "ℕ"],
  ["\\nat", "ℕ"],
  ["\\<->", "↔"],
  ["\\->", "→"],
  ["\\<-", "←"],
  ["\\<=", "≤"],
  ["\\>=", "≥"],
  ["\\ge", "≥"],
  ["\\to", "→"],
  ["\\or", "∨"],
];

const DELIMITED_ABBREVIATIONS: readonly (readonly [string, string])[] = [
  ["\\all", "∀"],
  ["\\ex", "∃"],
  ["\\le", "≤"],
  ["\\ne", "≠"],
  ["\\<", "⟨"],
  ["\\>", "⟩"],
  ["\\r", "→"],
  ["\\l", "←"],
  ["\\a", "∀"],
  ["\\N", "ℕ"],
  ["/\\", "∧"],
  ["\\/", "∨"],
];

const DELIMITER_CHARS = new Set([" ", "\t", "\n", "(", ")", "[", "]", ",", ":", ";"]);

export interface ReplaceResult {
  readonly value: string;
  readonly cursor: number;
  readonly replaced: boolean;
}

/**
 * Checks the text ending at `cursor` and replaces any completed Lean 4
 * backslash abbreviation with its standard Unicode character.
 */
export function applyLeanUnicodeAtCursor(
  value: string,
  cursor: number
): ReplaceResult {
  const before = value.slice(0, cursor);
  const after = value.slice(cursor);

  for (const [abbr, sym] of IMMEDIATE_ABBREVIATIONS) {
    if (before.endsWith(abbr)) {
      const nextBefore = before.slice(0, before.length - abbr.length) + sym;
      return {
        value: nextBefore + after,
        cursor: nextBefore.length,
        replaced: true,
      };
    }
  }

  if (before.length >= 2) {
    const lastChar = before[before.length - 1];
    if (DELIMITER_CHARS.has(lastChar)) {
      const prefix = before.slice(0, -1);
      for (const [abbr, sym] of DELIMITED_ABBREVIATIONS) {
        if (prefix.endsWith(abbr)) {
          // For bracket openers like `\< `, consume the triggering space so the user
          // lands directly inside `⟨|`; for other symbols keep the delimiter.
          const consumeSpace =
            lastChar === " " && (sym === "⟨" || sym === "⟩");
          const suffix = consumeSpace ? "" : lastChar;
          const nextBefore =
            prefix.slice(0, prefix.length - abbr.length) + sym + suffix;
          return {
            value: nextBefore + after,
            cursor: nextBefore.length,
            replaced: true,
          };
        }
      }
    }
  }

  return { value, cursor, replaced: false };
}

/**
 * Forces replacement of a short/delimited abbreviation right before `cursor`
 * (used when the user presses Tab after e.g. `\<`, `\>`, `\r`, `\l`, `\le`).
 */
export function applyLeanUnicodeOnTab(
  value: string,
  cursor: number
): ReplaceResult {
  const before = value.slice(0, cursor);
  const after = value.slice(cursor);

  for (const [abbr, sym] of [...IMMEDIATE_ABBREVIATIONS, ...DELIMITED_ABBREVIATIONS]) {
    if (before.endsWith(abbr)) {
      const nextBefore = before.slice(0, before.length - abbr.length) + sym;
      return {
        value: nextBefore + after,
        cursor: nextBefore.length,
        replaced: true,
      };
    }
  }

  return { value, cursor, replaced: false };
}

/**
 * Normalizes any pasted or submitted code containing standard Lean backslash
 * commands (such as `\forall`, `\exists`, `\to`, `\land`) into Unicode symbols.
 */
export function normalizeLeanUnicode(source: string): string {
  let out = source;
  for (const [abbr, sym] of IMMEDIATE_ABBREVIATIONS) {
    if (out.includes(abbr)) {
      out = out.split(abbr).join(sym);
    }
  }
  return out
    .replace(/\\N(?![A-Za-z0-9_'])/g, "Nat")
    .replace(/ℕ/g, "Nat")
    .replace(/ℤ/g, "Int");
}
