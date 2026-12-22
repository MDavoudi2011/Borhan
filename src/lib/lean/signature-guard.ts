import { normalizeLeanUnicode } from "@/engine/lean-unicode";
import type { LeanVerificationMode } from "@/lib/lean/types";

export const SIGNATURE_TAMPERED_MESSAGE_FA =
  "صورت قضیه تغییر کرده است؛ فقط بخش اثبات (پس از := by) را ویرایش کنید.";

export const PLACEHOLDER_FORBIDDEN_MESSAGE_FA =
  "استفاده از sorry یا admit مجاز نیست؛ باید اثبات را به‌طور کامل بنویسید.";

export const EMPTY_CODE_MESSAGE_FA = "کد اثبات خالی است.";

export interface ForbiddenDirectiveMatch {
  readonly directive: string;
  readonly line: number;
  readonly isPlaceholder: boolean;
}

export type SubmissionGuardResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly line: number;
      readonly messageFa: string;
      readonly blocked: boolean;
      readonly isPlaceholder: boolean;
    };

const SECURITY_DIRECTIVE_PATTERNS: readonly {
  readonly directive: string;
  readonly pattern: RegExp;
}[] = [
  { directive: "import", pattern: /\bimport\b/ },
  { directive: "#eval", pattern: /#eval\b/ },
  { directive: "#print", pattern: /#print\b/ },
  { directive: "axiom", pattern: /\baxiom\b/ },
  { directive: "unsafe", pattern: /\bunsafe\b/ },
  { directive: "extern", pattern: /\bextern\b/ },
  { directive: "implemented_by", pattern: /\bimplemented_by\b/ },
  { directive: "IO.", pattern: /\bIO\s*\.|\bopen\s+IO\b/ },
  { directive: "System.", pattern: /\bSystem\s*\.|\bopen\s+System\b/ },
];

const PLACEHOLDER_PATTERNS: readonly {
  readonly directive: string;
  readonly pattern: RegExp;
}[] = [
  { directive: "admit", pattern: /\badmit\b/ },
  { directive: "sorry", pattern: /\bsorry\b/ },
];

const EXTRA_TOP_LEVEL_DECL_RE = new RegExp(
  "(?:^|[\\s;])(?:(?:private|protected|noncomputable|partial|unsafe|local|scoped|nonrec|public)\\s+)*" +
    "(?:theorem|lemma|example|def|abbrev|structure|inductive|class|instance|macro_rules|macro|syntax|elab_rules|elab|notation|attribute|axiom|opaque|mutual|namespace|section|open|variable|set_option|#eval)\\b"
);

function isLeanIdentChar(ch: string | undefined): boolean {
  if (!ch) return false;
  return /[A-Za-z0-9_']/.test(ch) || ch.charCodeAt(0) > 127;
}

function getRawStringHashes(input: string, index: number): number | null {
  if (input[index] !== "r") return null;
  if (isLeanIdentChar(input[index - 1])) return null;
  let j = index + 1;
  while (input[j] === "#") j++;
  if (input[j] !== '"') return null;
  return j - (index + 1);
}

function findLeanCharLiteralEnd(input: string, start: number): number {
  let j = start + 1;
  if (j >= input.length || input[j] === "\n") return -1;
  while (j < input.length && input[j] !== "\n") {
    if (input[j] === "\\" && j + 1 < input.length && input[j + 1] !== "\n") {
      j += 2;
      continue;
    }
    if (input[j] === "'") return j;
    if (j - start > 16) return -1;
    j++;
  }
  return -1;
}

export function stripLeanCommentsPreservingLines(source: string): string {
  const input = source.replace(/\r\n/g, "\n");
  let out = "";
  let i = 0;
  let blockDepth = 0;
  let inString = false;

  while (i < input.length) {
    const ch = input[i];
    const next = input[i + 1];

    if (blockDepth > 0) {
      if (ch === "/" && next === "-") {
        blockDepth++;
        i += 2;
      } else if (ch === "-" && next === "/") {
        blockDepth--;
        i += 2;
      } else {
        if (ch === "\n") out += "\n";
        i++;
      }
      continue;
    }

    if (inString) {
      if (ch === "\\" && i + 1 < input.length) {
        out += "  ";
        if (next === "\n") out += "\n";
        i += 2;
        continue;
      }
      if (ch === '"') {
        inString = false;
        out += " ";
        i++;
        continue;
      }
      out += ch === "\n" ? "\n" : " ";
      i++;
      continue;
    }

    if (ch === "r") {
      const hashes = getRawStringHashes(input, i);
      if (hashes !== null) {
        out += " ".repeat(2 + hashes);
        i += 2 + hashes;
        while (i < input.length) {
          if (input[i] === '"') {
            let h = 0;
            while (h < hashes && input[i + 1 + h] === "#") h++;
            if (h === hashes) {
              out += " ".repeat(1 + hashes);
              i += 1 + hashes;
              break;
            }
          }
          out += input[i] === "\n" ? "\n" : " ";
          i++;
        }
        continue;
      }
    }

    if (ch === "'" && !isLeanIdentChar(input[i - 1])) {
      const end = findLeanCharLiteralEnd(input, i);
      if (end >= 0) {
        out += " ".repeat(end - i + 1);
        i = end + 1;
        continue;
      }
    }

    if (ch === '"') {
      inString = true;
      out += " ";
      i++;
      continue;
    }

    if (ch === "/" && next === "-") {
      blockDepth = 1;
      i += 2;
      continue;
    }

    if (ch === "-" && next === "-") {
      while (i < input.length && input[i] !== "\n") i++;
      continue;
    }

    out += ch;
    i++;
  }

  return out;
}

function getLineNumberAt(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) {
    if (text[i] === "\n") line++;
  }
  return line;
}

export function findForbiddenDirective(
  code: string
): ForbiddenDirectiveMatch | null {
  const stripped = stripLeanCommentsPreservingLines(code);

  for (const { directive, pattern } of SECURITY_DIRECTIVE_PATTERNS) {
    const match = pattern.exec(stripped);
    if (match && match.index !== undefined) {
      return {
        directive,
        line: getLineNumberAt(stripped, match.index),
        isPlaceholder: false,
      };
    }
  }

  for (const { directive, pattern } of PLACEHOLDER_PATTERNS) {
    const match = pattern.exec(stripped);
    if (match && match.index !== undefined) {
      return {
        directive,
        line: getLineNumberAt(stripped, match.index),
        isPlaceholder: true,
      };
    }
  }

  return null;
}

function canonicalizeOperators(text: string): string {
  return text
    .replace(/<->/g, "↔")
    .replace(/->/g, "→")
    .replace(/<-/g, "←")
    .replace(/\/\\/g, "∧")
    .replace(/\\\//g, "∨")
    .replace(/\/=/g, "≠")
    .replace(/<=/g, "≤")
    .replace(/>=/g, "≥")
    .replace(/\bforall\b/g, "∀")
    .replace(/\bexists\b/g, "∃")
    .replace(/~/g, "¬");
}

export function normalizeDeclarationHeader(code: string): string | null {
  const normalizedUnicode = normalizeLeanUnicode(code.replace(/\r\n/g, "\n"));
  const stripped = stripLeanCommentsPreservingLines(normalizedUnicode).trim();
  const byMatch = /^([\s\S]*?:=\s*\bby\b)/.exec(stripped);
  if (!byMatch) return null;

  let header = canonicalizeOperators(byMatch[1]);
  header = header.replace(/\s+/g, " ").trim();
  header = header
    .replace(/\s*\(\s*/g, " (")
    .replace(/\s*\)\s*/g, ") ")
    .replace(/\s*\{\s*/g, " {")
    .replace(/\s*\}\s*/g, "} ")
    .replace(/\s*\[\s*/g, " [")
    .replace(/\s*\]\s*/g, "] ")
    .replace(/\s*,\s*/g, ", ")
    .replace(/\s*:=\s*/g, " := ")
    .replace(/(?<!:)\s*:\s*(?!=)/g, " : ")
    .replace(/\s+/g, " ")
    .trim();

  return header;
}

export function hasExtraTopLevelDeclarationAfterBy(code: string): boolean {
  const stripped = stripLeanCommentsPreservingLines(code);
  const byMatch = /:=[ \t\n]*\bby\b/.exec(stripped);
  if (!byMatch || byMatch.index === undefined) return false;
  const afterBy = stripped.slice(byMatch.index + byMatch[0].length);
  return EXTRA_TOP_LEVEL_DECL_RE.test(afterBy);
}

export function validateLeanSubmission(
  code: string,
  mode: LeanVerificationMode,
  expectedStarterCode?: string
): SubmissionGuardResult {
  if (!code.trim()) {
    return {
      ok: false,
      line: 1,
      messageFa: EMPTY_CODE_MESSAGE_FA,
      blocked: false,
      isPlaceholder: false,
    };
  }

  const forbidden = findForbiddenDirective(code);
  if (forbidden && !forbidden.isPlaceholder) {
    return {
      ok: false,
      line: forbidden.line,
      messageFa: `استفاده از دستور «${forbidden.directive}» در محیط امن برهان مجاز نیست.`,
      blocked: true,
      isPlaceholder: false,
    };
  }

  if (
    (mode === "lesson" || mode === "practice") &&
    expectedStarterCode &&
    expectedStarterCode.trim().length > 0
  ) {
    const expectedHeader = normalizeDeclarationHeader(expectedStarterCode);
    const submittedHeader = normalizeDeclarationHeader(code);
    if (
      !expectedHeader ||
      !submittedHeader ||
      submittedHeader !== expectedHeader ||
      hasExtraTopLevelDeclarationAfterBy(code)
    ) {
      return {
        ok: false,
        line: 1,
        messageFa: SIGNATURE_TAMPERED_MESSAGE_FA,
        blocked: true,
        isPlaceholder: false,
      };
    }
  }

  if (forbidden && forbidden.isPlaceholder) {
    return {
      ok: false,
      line: forbidden.line,
      messageFa: PLACEHOLDER_FORBIDDEN_MESSAGE_FA,
      blocked: false,
      isPlaceholder: true,
    };
  }

  return { ok: true };
}
