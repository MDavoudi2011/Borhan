import type { Expr, Hypothesis } from "@/engine/lean-checker/ast";
import {
  freeVars,
  freshName,
  substituteMany,
} from "@/engine/lean-checker/expr";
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
const MUL_COMM = defLemma(["a", "b"], "a * b = b * a");
const MUL_ASSOC = defLemma(["a", "b", "c"], "(a * b) * c = a * (b * c)");

const SUCC_ADD = defLemma(["a", "b"], "Nat.succ a + b = Nat.succ (a + b)");
const SUCC_ADD_ONE = defLemma(["a", "b"], "(a + 1) + b = (a + b) + 1");
const ADD_SUCC = defLemma(["a", "b"], "a + Nat.succ b = Nat.succ (a + b)");
const ADD_SUCC_ONE = defLemma(["a", "b"], "a + (b + 1) = (a + b) + 1");

const MUL_SUCC = defLemma(["a", "b"], "a * Nat.succ b = a * b + a");
const MUL_SUCC_ONE = defLemma(["a", "b"], "a * (b + 1) = a * b + a");
const SUCC_MUL = defLemma(["a", "b"], "Nat.succ a * b = a * b + b");
const SUCC_MUL_ONE = defLemma(["a", "b"], "(a + 1) * b = a * b + b");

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
  "Nat.mul_comm": MUL_COMM,
  mul_comm: MUL_COMM,
  "Nat.mul_assoc": MUL_ASSOC,
  mul_assoc: MUL_ASSOC,
  "Nat.succ_add": SUCC_ADD,
  succ_add: SUCC_ADD,
  "Nat.add_succ": ADD_SUCC,
  add_succ: ADD_SUCC,
  "Nat.mul_succ": MUL_SUCC,
  mul_succ: MUL_SUCC,
  "Nat.succ_mul": SUCC_MUL,
  succ_mul: SUCC_MUL,
};

const BUILTIN_LEMMA_VARIANTS: Readonly<Record<string, readonly RewriteRule[]>> = {
  "Nat.succ_add": [SUCC_ADD, SUCC_ADD_ONE],
  succ_add: [SUCC_ADD, SUCC_ADD_ONE],
  "Nat.add_succ": [ADD_SUCC, ADD_SUCC_ONE],
  add_succ: [ADD_SUCC, ADD_SUCC_ONE],
  "Nat.mul_succ": [MUL_SUCC, MUL_SUCC_ONE],
  mul_succ: [MUL_SUCC, MUL_SUCC_ONE],
  "Nat.succ_mul": [SUCC_MUL, SUCC_MUL_ONE],
  succ_mul: [SUCC_MUL, SUCC_MUL_ONE],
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
  const rawRemaining: string[] = [];

  rule.vars.forEach((v, idx) => {
    if (idx < args.length) {
      replacements.set(v, args[idx]);
    } else {
      rawRemaining.push(v);
    }
  });

  const argFreeVars = new Set<string>();
  for (const arg of args) {
    for (const v of freeVars(arg)) argFreeVars.add(v);
  }

  const avoid = new Set<string>([
    ...argFreeVars,
    ...freeVars(rule.lhs),
    ...freeVars(rule.rhs),
    ...rawRemaining,
  ]);

  const remainingVars: string[] = [];
  for (const v of rawRemaining) {
    if (argFreeVars.has(v)) {
      const safe = freshName(v, avoid);
      avoid.add(safe);
      replacements.set(v, { kind: "var", name: safe });
      remainingVars.push(safe);
    } else {
      remainingVars.push(v);
    }
  }

  return {
    vars: remainingVars,
    lhs: substituteMany(rule.lhs, replacements),
    rhs: substituteMany(rule.rhs, replacements),
  };
}

function flipRule(rule: RewriteRule): RewriteRule {
  return { vars: rule.vars, lhs: rule.rhs, rhs: rule.lhs };
}

export function resolveRewriteRules(
  ruleExpr: Expr,
  hypotheses: readonly Hypothesis[],
  reverse: boolean
): RewriteRule[] {
  const { head, args } = flattenApp(ruleExpr);
  if (head.kind !== "var") return [];

  let name = head.name;
  let extraFlip = false;
  if (name.endsWith(".symm")) {
    name = name.slice(0, -5);
    extraFlip = true;
  }

  let baseRules: RewriteRule[] = [];

  const hyp = hypotheses.find((h) => h.name === name);
  if (hyp) {
    let type = hyp.type;
    const boundVars: string[] = [];
    while (type.kind === "forall") {
      boundVars.push(type.binder);
      type = type.body;
    }
    if (type.kind === "binop" && (type.op === "=" || type.op === "↔")) {
      baseRules = [
        instantiateRule(
          { vars: boundVars, lhs: type.left, rhs: type.right },
          args
        ),
      ];
    }
  } else if (Object.prototype.hasOwnProperty.call(BUILTIN_LEMMA_VARIANTS, name)) {
    baseRules = BUILTIN_LEMMA_VARIANTS[name].map((r) => instantiateRule(r, args));
  } else if (Object.prototype.hasOwnProperty.call(BUILTIN_LEMMAS, name)) {
    baseRules = [instantiateRule(BUILTIN_LEMMAS[name], args)];
  }

  if (baseRules.length === 0) return [];
  const shouldFlip = reverse !== extraFlip;
  return shouldFlip ? baseRules.map(flipRule) : baseRules;
}

export function resolveRewriteRule(
  ruleExpr: Expr,
  hypotheses: readonly Hypothesis[],
  reverse: boolean
): RewriteRule | null {
  return resolveRewriteRules(ruleExpr, hypotheses, reverse)[0] ?? null;
}
