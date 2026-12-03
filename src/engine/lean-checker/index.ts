import type { CheckResult, FormattedGoal, Goal } from "@/engine/lean-checker/ast";
import { alphaEqual, formatExpr } from "@/engine/lean-checker/expr";
import { evaluateTactics } from "@/engine/lean-checker/evaluator";
import { ParseError, parseLeanProof } from "@/engine/lean-checker/parser";

function formatGoals(goals: readonly Goal[]): FormattedGoal[] {
  return goals.map((goal) => ({
    hypotheses: goal.hypotheses.map((h) => ({
      name: h.name,
      type: formatExpr(h.type),
    })),
    target: formatExpr(goal.target),
  }));
}

export function checkLeanProof(
  userCode: string,
  expectedStarterCode?: string
): CheckResult {
  if (!userCode.trim()) {
    return {
      ok: false,
      accomplished: false,
      goals: [],
      error: { line: 1, messageFa: "کد اثبات خالی است." },
    };
  }

  let parsedUser;
  try {
    parsedUser = parseLeanProof(userCode);
  } catch (err) {
    const parseErr = err instanceof ParseError ? err : new ParseError("خطای نحوی در کد.", 1);
    return {
      ok: false,
      accomplished: false,
      goals: [],
      error: { line: parseErr.line, messageFa: parseErr.message },
    };
  }

  if (expectedStarterCode) {
    try {
      const parsedExpected = parseLeanProof(expectedStarterCode);
      if (
        !alphaEqual(
          parsedUser.header.statementType,
          parsedExpected.header.statementType
        )
      ) {
        return {
          ok: false,
          accomplished: false,
          goals: formatGoals([
            {
              hypotheses: parsedExpected.header.params,
              target: parsedExpected.header.target,
            },
          ]),
          error: {
            line: 1,
            messageFa:
              "صورت قضیه تغییر داده شده است؛ فقط بخش اثبات پس از «:= by» را تغییر دهید.",
          },
        };
      }
    } catch {
      // Ignore malformed reference starter safely.
    }
  }

  const initialGoal: Goal = {
    hypotheses: parsedUser.header.params,
    target: parsedUser.header.target,
  };

  const { goals, error } = evaluateTactics(initialGoal, parsedUser.tactics);
  const formatted = formatGoals(goals);

  if (error) {
    return {
      ok: false,
      accomplished: false,
      goals: formatted,
      error,
    };
  }

  return {
    ok: true,
    accomplished: goals.length === 0,
    goals: formatted,
  };
}

export type { CheckResult, FormattedGoal, ProofError } from "@/engine/lean-checker/ast";
