import type { Expr } from "@/engine/lean-checker/ast";
import {
  alphaEqual,
  normalizeDef,
  substituteMany,
} from "@/engine/lean-checker/expr";

export interface RewriteRule {
  readonly vars: readonly string[];
  readonly lhs: Expr;
  readonly rhs: Expr;
}

export function matchPattern(
  pattern: Expr,
  target: Expr,
  patternVars: ReadonlySet<string>,
  bindings: Map<string, Expr>
): boolean {
  if (pattern.kind === "var" && patternVars.has(pattern.name)) {
    const existing = bindings.get(pattern.name);
    if (existing) return alphaEqual(existing, target);
    bindings.set(pattern.name, target);
    return true;
  }

  if (pattern.kind !== target.kind) return false;

  switch (pattern.kind) {
    case "var":
      return target.kind === "var" && pattern.name === target.name;
    case "nat":
      return target.kind === "nat" && pattern.value === target.value;
    case "not":
      return (
        target.kind === "not" &&
        matchPattern(pattern.body, target.body, patternVars, bindings)
      );
    case "app":
      return (
        target.kind === "app" &&
        matchPattern(pattern.fn, target.fn, patternVars, bindings) &&
        matchPattern(pattern.arg, target.arg, patternVars, bindings)
      );
    case "binop":
      return (
        target.kind === "binop" &&
        pattern.op === target.op &&
        matchPattern(pattern.left, target.left, patternVars, bindings) &&
        matchPattern(pattern.right, target.right, patternVars, bindings)
      );
    case "forall":
      return target.kind === "forall" && alphaEqual(pattern, target);
    case "exists":
      return target.kind === "exists" && alphaEqual(pattern, target);
  }
}

function applyBindings(expr: Expr, bindings: Map<string, Expr>): Expr {
  return substituteMany(expr, bindings);
}

/** Rewrites the first matching subterm (left-to-right, top-down) in expr. */
export function rewriteFirst(
  expr: Expr,
  rule: RewriteRule
): { readonly changed: boolean; readonly result: Expr } {
  const varSet = new Set(rule.vars);
  const bindings = new Map<string, Expr>();

  if (matchPattern(rule.lhs, expr, varSet, bindings)) {
    return { changed: true, result: applyBindings(rule.rhs, bindings) };
  }

  switch (expr.kind) {
    case "var":
    case "nat":
      return { changed: false, result: expr };
    case "not": {
      const inner = rewriteFirst(expr.body, rule);
      return inner.changed
        ? { changed: true, result: { kind: "not", body: inner.result } }
        : { changed: false, result: expr };
    }
    case "app": {
      const fn = rewriteFirst(expr.fn, rule);
      if (fn.changed) {
        return {
          changed: true,
          result: { kind: "app", fn: fn.result, arg: expr.arg },
        };
      }
      const arg = rewriteFirst(expr.arg, rule);
      if (arg.changed) {
        return {
          changed: true,
          result: { kind: "app", fn: expr.fn, arg: arg.result },
        };
      }
      return { changed: false, result: expr };
    }
    case "binop": {
      const left = rewriteFirst(expr.left, rule);
      if (left.changed) {
        return {
          changed: true,
          result: {
            kind: "binop",
            op: expr.op,
            left: left.result,
            right: expr.right,
          },
        };
      }
      const right = rewriteFirst(expr.right, rule);
      if (right.changed) {
        return {
          changed: true,
          result: {
            kind: "binop",
            op: expr.op,
            left: expr.left,
            right: right.result,
          },
        };
      }
      return { changed: false, result: expr };
    }
    case "forall":
    case "exists": {
      const bt = rewriteFirst(expr.binderType, rule);
      if (bt.changed) {
        return { changed: true, result: { ...expr, binderType: bt.result } };
      }
      if (varSet.has(expr.binder)) return { changed: false, result: expr };
      const body = rewriteFirst(expr.body, rule);
      return body.changed
        ? { changed: true, result: { ...expr, body: body.result } }
        : { changed: false, result: expr };
    }
  }
}

/** Simplifies elementary Nat arithmetic & supplied rules for the `simp` tactic. */
export function simplifyExpr(expr: Expr, rules: readonly RewriteRule[]): Expr {
  let current = normalizeDef(expr);
  for (let pass = 0; pass < 16; pass++) {
    let anyChanged = false;
    for (const rule of rules) {
      const res = rewriteFirst(current, rule);
      if (res.changed) {
        current = normalizeDef(res.result);
        anyChanged = true;
      }
    }
    if (!anyChanged) break;
  }
  return current;
}
