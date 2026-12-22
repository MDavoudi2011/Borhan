import type { FormattedGoal } from "@/engine/lean-checker/ast";
import { PLACEHOLDER_FORBIDDEN_MESSAGE_FA } from "@/lib/lean/signature-guard";
import type {
  HybridLeanCheckResult,
  LeanDiagnostic,
  RemoteRunnerResponse,
} from "@/lib/lean/types";

interface MutableGoal {
  caseLabel?: string;
  hypotheses: { name: string; type: string }[];
  targetLines: string[];
  readingTarget: boolean;
}

function finalizeGoal(current: MutableGoal | null): FormattedGoal | null {
  if (!current) return null;
  const target = current.targetLines.join("\n").trim();
  if (!target) return null;
  return current.caseLabel
    ? {
        caseLabel: current.caseLabel,
        hypotheses: current.hypotheses,
        target,
      }
    : {
        hypotheses: current.hypotheses,
        target,
      };
}

function isHypothesisName(token: string): boolean {
  if (!token || token === "case") return false;
  return !/[:=(){}⟨⟩\[\],;→←↔∀∃∧∨¬≤≥≠⊢]/.test(token);
}

function pushHypothesisLine(
  target: MutableGoal,
  trimmedLine: string
): boolean {
  const colonIdx = trimmedLine.indexOf(":");
  if (colonIdx <= 0) return false;
  if (trimmedLine.slice(0, colonIdx).includes(":=")) return false;

  const lhsRaw = trimmedLine.slice(0, colonIdx).trim();
  const rhsRaw = trimmedLine.slice(colonIdx + 1).trim();
  if (!lhsRaw || !rhsRaw) return false;

  const names = lhsRaw.split(/\s+/).filter(Boolean);
  if (names.length === 0 || !names.every(isHypothesisName)) {
    return false;
  }

  for (const name of names) {
    target.hypotheses.push({ name, type: rhsRaw });
  }
  return true;
}

export function parseUnsolvedGoals(
  raw: string | null | undefined
): FormattedGoal[] {
  if (!raw || !raw.trim()) return [];

  const cleaned = raw.replace(/\r\n/g, "\n").trim();
  const lines = cleaned.split("\n");
  const goals: FormattedGoal[] = [];
  let current: MutableGoal | null = null;

  const createGoal = (): MutableGoal => ({
    hypotheses: [],
    targetLines: [],
    readingTarget: false,
  });

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (!trimmed) {
      if (current?.readingTarget) {
        const finalized = finalizeGoal(current);
        if (finalized) goals.push(finalized);
        current = null;
      }
      continue;
    }

    if (/^unsolved goals$/i.test(trimmed)) {
      continue;
    }

    if (/^case\s+.+/.test(trimmed)) {
      if (current?.readingTarget) {
        const finalized = finalizeGoal(current);
        if (finalized) goals.push(finalized);
        current = null;
      }
      if (!current) current = createGoal();
      current.caseLabel = trimmed;
      continue;
    }

    if (trimmed.startsWith("⊢")) {
      if (current?.readingTarget && current.targetLines.length > 0) {
        const finalized = finalizeGoal(current);
        if (finalized) goals.push(finalized);
        current = null;
      }
      if (!current) current = createGoal();
      current.readingTarget = true;
      const expr = trimmed.slice(1).trim();
      if (expr) current.targetLines.push(expr);
      continue;
    }

    if (!current) current = createGoal();
    if (current.readingTarget) {
      current.targetLines.push(trimmed);
      continue;
    }

    const addedHyp = pushHypothesisLine(current, trimmed);
    if (!addedHyp && current.hypotheses.length > 0) {
      const last = current.hypotheses[current.hypotheses.length - 1];
      current.hypotheses[current.hypotheses.length - 1] = {
        name: last.name,
        type: `${last.type} ${trimmed}`,
      };
    }
  }

  const last = finalizeGoal(current);
  if (last) goals.push(last);

  return goals;
}

function summarizeTechnicalMessage(rawMessage: string): string {
  const lines = rawMessage
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 2);

  const joined = lines.join(" | ");
  if (joined.length <= 220) return joined;
  return `${joined.slice(0, 217)}...`;
}

export function translateLeanErrorToPersian(rawMessage: string): {
  readonly messageFa: string;
  readonly detailEn?: string;
} {
  const lower = rawMessage.toLowerCase();
  const detailEn = summarizeTechnicalMessage(rawMessage) || undefined;

  if (lower.includes("unsolved goals")) {
    return {
      messageFa:
        "اثبات هنوز کامل نشده است؛ هدف‌های باقی‌مانده را در بخش Tactic state بررسی کنید.",
      detailEn,
    };
  }

  if (lower.includes("unknown tactic")) {
    return {
      messageFa:
        "تاکتیک نوشته‌شده در Lean 4 شناخته‌شده نیست؛ املای دستور را بررسی کنید.",
      detailEn,
    };
  }

  if (lower.includes("application type mismatch")) {
    return {
      messageFa:
        "ورودی داده‌شده به تابع یا فرض با نوع مورد انتظار سازگار نیست.",
      detailEn,
    };
  }

  if (lower.includes("type mismatch")) {
    return {
      messageFa:
        "عدم تطابق نوع (Type Mismatch)؛ عبارت ارائه‌شده با هدف مورد انتظار همخوانی ندارد.",
      detailEn,
    };
  }

  if (
    lower.includes("tactic 'rfl' failed") ||
    lower.includes("not definitionally equal")
  ) {
    return {
      messageFa:
        "دو طرف تساوی به‌طور بدیهی یکسان نیستند؛ ابتدا بازنویسی یا ساده‌سازی انجام دهید.",
      detailEn,
    };
  }

  if (
    lower.includes("tactic 'rewrite' failed") ||
    lower.includes("did not find instance")
  ) {
    return {
      messageFa:
        "الگوی مورد نظر برای بازنویسی در هدف (یا فرض انتخاب‌شده) پیدا نشد.",
      detailEn,
    };
  }

  if (
    lower.includes("unknown identifier") ||
    lower.includes("unknown constant")
  ) {
    return {
      messageFa:
        "شناسه، متغیر یا لم مورد نظر در این محدوده تعریف نشده است.",
      detailEn,
    };
  }

  if (
    lower.includes("expected token") ||
    lower.includes("unexpected token") ||
    lower.includes("unexpected end of input")
  ) {
    return {
      messageFa:
        "خطای نگارشی در دستور Lean 4؛ پرانتزها، براکت‌ها و تورفتگی را بررسی کنید.",
      detailEn,
    };
  }

  if (
    lower.includes("declaration uses 'sorry'") ||
    /\bsorry\b/.test(lower)
  ) {
    return {
      messageFa: PLACEHOLDER_FORBIDDEN_MESSAGE_FA,
      detailEn,
    };
  }

  const concise = detailEn ?? rawMessage.trim();
  return {
    messageFa: `خطای هستهٔ Lean 4: ${concise}`,
    detailEn,
  };
}

function extractGoalsFromDiagnostics(
  errors: readonly LeanDiagnostic[]
): FormattedGoal[] {
  for (const err of errors) {
    if (
      err.message.toLowerCase().includes("unsolved goals") &&
      err.message.includes("⊢")
    ) {
      const parsed = parseUnsolvedGoals(err.message);
      if (parsed.length > 0) return parsed;
    }
  }
  return [];
}

function hasSorryWarning(warnings: readonly LeanDiagnostic[]): boolean {
  return warnings.some((w) => /\bsorry\b/i.test(w.message));
}

export function adaptRemoteRunnerResponse(
  remote: RemoteRunnerResponse
): HybridLeanCheckResult {
  const goals =
    parseUnsolvedGoals(remote.unsolvedGoals).length > 0
      ? parseUnsolvedGoals(remote.unsolvedGoals)
      : extractGoalsFromDiagnostics(remote.errors);

  if (hasSorryWarning(remote.warnings)) {
    const firstSorry = remote.warnings.find((w) => /\bsorry\b/i.test(w.message));
    const line = Math.max(1, firstSorry?.line ?? 1);
    return {
      ok: false,
      accomplished: false,
      goals,
      error: {
        line,
        messageFa: PLACEHOLDER_FORBIDDEN_MESSAGE_FA,
        detailEn: firstSorry?.message,
      },
      errors: [
        {
          line,
          col: Math.max(1, firstSorry?.col ?? 1),
          message: PLACEHOLDER_FORBIDDEN_MESSAGE_FA,
        },
      ],
      warnings: remote.warnings,
      engine: "lean4-kernel",
    };
  }

  if (remote.errors.length > 0) {
    const translatedErrors: LeanDiagnostic[] = remote.errors.map((err) => {
      const t = translateLeanErrorToPersian(err.message);
      return {
        line: Math.max(1, err.line),
        col: Math.max(1, err.col),
        message: t.messageFa,
      };
    });

    const primaryRaw =
      remote.errors.find(
        (err) => !err.message.toLowerCase().includes("unsolved goals")
      ) ?? remote.errors[0];
    const primaryTranslated = translateLeanErrorToPersian(primaryRaw.message);

    return {
      ok: false,
      accomplished: false,
      goals,
      error: {
        line: Math.max(1, primaryRaw.line),
        messageFa: primaryTranslated.messageFa,
        detailEn: primaryTranslated.detailEn,
      },
      errors: translatedErrors,
      warnings: remote.warnings,
      engine: "lean4-kernel",
    };
  }

  if (remote.ok && remote.accomplished && goals.length === 0) {
    return {
      ok: true,
      accomplished: true,
      goals: [],
      errors: [],
      warnings: remote.warnings,
      engine: "lean4-kernel",
    };
  }

  const incomplete = translateLeanErrorToPersian("unsolved goals");
  return {
    ok: false,
    accomplished: false,
    goals,
    error: {
      line: 1,
      messageFa: incomplete.messageFa,
      detailEn: incomplete.detailEn,
    },
    errors: [
      {
        line: 1,
        col: 1,
        message: incomplete.messageFa,
      },
    ],
    warnings: remote.warnings,
    engine: "lean4-kernel",
  };
}
