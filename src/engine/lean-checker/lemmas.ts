import type { Expr, Hypothesis } from "@/engine/lean-checker/ast";
import { substituteMany } from "@/engine/lean-checker/expr";
import { parseExpr } from "@/engine/lean-checker/parser";
import type { RewriteRule } from "@/engine/lean-checker/rewrite";

function defLemma(vars: string[], eqStr: string): RewriteRule {
  const parsed = parseExpr(eqStr);
  if (parsed.kind !== "binop" || parsed.op !== "=") {
    throw new Error(`Invalid built-in lemma: ${eqStr}`);
  }
  return { vars, lhs: parsed.left, rhs: parsed.right };
}

const ADD_ZERO = defLemma(["a"], "a + 0 = a");
const ZERO_ADD = defLemma(["a"], "0 + a = a");
const ADD_COMM = defLemma(["a", "b"], "a + b = b + a");
const ADD_ASSOC = defLemma(["a", "b", "c"], "(a + b) + c = a + (b + c)");
const MUL_ZERO = defLemma(["a"], "a * 0 = 0");
const ZERO_MUL = defLemma(["a"], "0 * a = 0");
const MUL_ONE = defLemma(["a"], "a * 1 = a");
const ONE_MUL = defLemma(["a"], "1 * a = a");
const SUCC_ADD = defLemma(["a", "b"], "Nat.succ a + b = Nat.succ (a + b)");
const ADD_SUCC = defLemma(["a", "b"], "a + Nat.succ b = Nat.succ (a + b)");

export const BUILTIN_LEMMAS: Readonly<Record<string, RewriteRule>> = {
  "Nat.add_zero": ADD_ZERO,
  add_zero: ADD_ZERO,
  "Nat.zero_add": ZERO_ADD,
  zero_add: ZERO_ADD,
  "Nat.add_comm": ADD_COMM,
  add_comm: ADD_COMM,
  "Nat.add_assoc": ADD_ASSOC,
  add_assoc: ADD_ASSOC,
  "Nat.mul_zero": MUL_ZERO,
  mul_zero: MUL_ZERO,
  "Nat.zero_mul": ZERO_MUL,
  zero_mul: ZERO_MUL,
  "Nat.mul_one": MUL_ONE,
  mul_one: MUL_ONE,
  "Nat.one_mul": ONE_MUL,
  one_mul: ONE_MUL,
  "Nat.succ_add": SUCC_ADD,
  succ_add: SUCC_ADD,
  "Nat.add_succ": ADD_SUCC,
  add_succ: ADD_SUCC,
};

export const SIMP_RULES: readonly RewriteRule[] = [
  ADD_ZERO,
  ZERO_ADD,
  MUL_ZERO,
  ZERO_MUL,
  MUL_ONE,
  ONE_MUL,
];

export function flattenApp(expr: Expr): { head: Expr; args: Expr[] } {
  const args: Expr[] = [];
  let cur = expr;
  while (cur.kind === "app") {
    args.unshift(cur.arg);
    cur = cur.fn;
  }
  return { head: cur, args };
}

function instantiateRule(rule: RewriteRule, args: readonly Expr[]): RewriteRule {
  const replacements = new Map<string, Expr>();
  const remainingVars: string[] = [];

  rule.vars.forEach((v, idx) => {
    if (idx < args.length) {
      replacements.set(v, args[idx]);
    } else {
      remainingVars.push(v);
    }
  });

  return {
    vars: remainingVars,
    lhs: substituteMany(rule.lhs, replacements),
    rhs: substituteMany(rule.rhs, replacements),
  };
}

function flipRule(rule: RewriteRule): RewriteRule {
  return { vars: rule.vars, lhs: rule.rhs, rhs: rule.lhs };
}

export function resolveRewriteRule(
  ruleExpr: Expr,
  hypotheses: readonly Hypothesis[],
  reverse: boolean
): RewriteRule | null {
  const { head, args } = flattenApp(ruleExpr);
  if (head.kind !== "var") return null;

  let name = head.name;
  let extraFlip = false;
  if (name.endsWith(".symm")) {
    name = name.slice(0, -5);
    extraFlip = true;
  }

  let baseRule: RewriteRule | null = null;

  const hyp = hypotheses.find((h) => h.name === name);
  if (hyp) {
    let type = hyp.type;
    const boundVars: string[] = [];
    while (type.kind === "forall") {
      boundVars.push(type.binder);
      type = type.body;
    }
    if (type.kind === "binop" && type.op === "=") {
      baseRule = instantiateRule(
        { vars: boundVars, lhs: type.left, rhs: type.right },
        args
      );
    }
  } else if (Object.prototype.hasOwnProperty.call(BUILTIN_LEMMAS, name)) {
    baseRule = instantiateRule(BUILTIN_LEMMAS[name], args);
  }

  if (!baseRule) return null;
  const shouldFlip = reverse !== extraFlip;
  return shouldFlip ? flipRule(baseRule) : baseRule;
}
