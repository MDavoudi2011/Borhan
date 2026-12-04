import type { ProofLine, ProofStatePreview, ProofToken, ProofTokenKind } from "@/components/ui/proof-block";
import type { ProofState } from "@/engine/schema";

const LEAN_KEYWORDS = new Set([
  "theorem",
  "lemma",
  "example",
  "def",
  "by",
  "intro",
  "intros",
  "rfl",
  "rw",
  "exact",
  "apply",
  "simp",
  "have",
  "show",
  "sorry",
  "induction",
  "cases",
  "rcases",
  "constructor",
  "symm",
  "assumption",
  "left",
  "right",
  "trivial",
  "omega",
  "decide",
  "change",
  "refine",
  "with",
  "at",
  "use",
  "exfalso",
  "contradiction",
]);

const LEAN_TYPES = new Set(["Nat", "Int", "Bool", "Prop", "Type", "Eq", "True", "False"]);

const TOKEN_PATTERN =
  /(--.*$|\b[A-Za-z_][A-Za-z0-9_']*\b|:=|=>|⊢|∀|∃|→|←|↔|∧|∨|¬|⟨|⟩|≤|≥|≠|[=+*\-|])/;

function classifyToken(text: string): ProofTokenKind {
  if (text.startsWith("--")) return "comment";
  if (LEAN_KEYWORDS.has(text)) return "keyword";
  if (LEAN_TYPES.has(text)) return "type";
  if (/^(:=|=>|⊢|∀|∃|→|←|↔|∧|∨|¬|⟨|⟩|≤|≥|≠|[=+*\-|])$/.test(text)) return "symbol";
  return "plain";
}

function tokenizeLine(line: string): ProofToken[] {
  if (line.length === 0) {
    return [{ text: " ", kind: "plain" }];
  }

  const tokens: ProofToken[] = [];
  let remaining = line;

  while (remaining.length > 0) {
    const match = TOKEN_PATTERN.exec(remaining);
    if (!match || match.index === undefined) {
      tokens.push({ text: remaining, kind: "plain" });
      break;
    }

    if (match.index > 0) {
      tokens.push({ text: remaining.slice(0, match.index), kind: "plain" });
    }

    const matchedText = match[0];
    tokens.push({ text: matchedText, kind: classifyToken(matchedText) });
    remaining = remaining.slice(match.index + matchedText.length);
  }

  return tokens;
}

export function toProofLines(
  codeLines: readonly string[],
  activeLine?: number
): ProofLine[] {
  return codeLines.map((line, index) => {
    const lineNumber = index + 1;
    return {
      lineNumber,
      tokens: tokenizeLine(line),
      highlighted: activeLine === lineNumber,
    };
  });
}

export function toProofStatePreview(state: ProofState): ProofStatePreview {
  return {
    hypotheses: state.hypotheses.map((hyp) => ({
      name: hyp.name,
      expression: hyp.type,
    })),
    goal: state.goal,
    accomplished: state.accomplished,
  };
}

