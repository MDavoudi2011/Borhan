import type { Expr, Hypothesis } from "@/engine/lean-checker/ast";
import { defEqual, substitute } from "@/engine/lean-checker/expr";
import { BUILTIN_LEMMAS, flattenApp } from "@/engine/lean-checker/lemmas";

const FALSE_EXPR: Expr = { kind: "var", name: "False" };
const TRUE_EXPR: Expr = { kind: "var", name: "True" };

export function inferTermType(
  term: Expr,
  hypotheses: readonly Hypothesis[],
  expectedTarget?: Expr
): Expr | null {
  if (term.kind === "var") {
    if (term.name === "rfl") {
      if (
        expectedTarget?.kind === "binop" &&
        expectedTarget.op === "=" &&
        defEqual(expectedTarget.left, expectedTarget.right)
      ) {
        return expectedTarget;
      }
      return null;
    }

    if (term.name === "True.intro" || term.name === "trivial") {
      return TRUE_EXPR;
    }

    if (term.name.endsWith(".symm")) {
      const base = term.name.slice(0, -5);
      const hyp = hypotheses.find((h) => h.name === base);
      if (hyp?.type.kind === "binop" && hyp.type.op === "=") {
        return {
          kind: "binop",
          op: "=",
          left: hyp.type.right,
          right: hyp.type.left,
        };
      }
      return null;
    }

    if (term.name.endsWith(".mp")) {
      const base = term.name.slice(0, -3);
      const hyp = hypotheses.find((h) => h.name === base);
      if (hyp?.type.kind === "binop" && hyp.type.op === "↔") {
        return {
          kind: "binop",
          op: "→",
          left: hyp.type.left,
          right: hyp.type.right,
        };
      }
      return null;
    }

    if (term.name.endsWith(".mpr")) {
      const base = term.name.slice(0, -4);
      const hyp = hypotheses.find((h) => h.name === base);
      if (hyp?.type.kind === "binop" && hyp.type.op === "↔") {
        return {
          kind: "binop",
          op: "→",
          left: hyp.type.right,
          right: hyp.type.left,
        };
      }
      return null;
    }

    if (term.name.endsWith(".1") || term.name.endsWith(".left")) {
      const base = term.name.replace(/\.(1|left)$/, "");
      const hyp = hypotheses.find((h) => h.name === base);
      if (hyp?.type.kind === "binop" && hyp.type.op === "∧") {
        return hyp.type.left;
      }
      if (hyp?.type.kind === "binop" && hyp.type.op === "↔") {
        return {
          kind: "binop",
          op: "→",
          left: hyp.type.left,
          right: hyp.type.right,
        };
      }
      return null;
    }

    if (term.name.endsWith(".2") || term.name.endsWith(".right")) {
      const base = term.name.replace(/\.(2|right)$/, "");
      const hyp = hypotheses.find((h) => h.name === base);
      if (hyp?.type.kind === "binop" && hyp.type.op === "∧") {
        return hyp.type.right;
      }
      if (hyp?.type.kind === "binop" && hyp.type.op === "↔") {
        return {
          kind: "binop",
          op: "→",
          left: hyp.type.right,
          right: hyp.type.left,
        };
      }
      return null;
    }

    const hyp = hypotheses.find((h) => h.name === term.name);
    if (hyp) return hyp.type;

    if (Object.prototype.hasOwnProperty.call(BUILTIN_LEMMAS, term.name)) {
      const lemma = BUILTIN_LEMMAS[term.name];
      let eq: Expr = { kind: "binop", op: "=", left: lemma.lhs, right: lemma.rhs };
      for (let i = lemma.vars.length - 1; i >= 0; i--) {
        eq = {
          kind: "forall",
          binder: lemma.vars[i],
          binderType: { kind: "var", name: "Nat" },
          body: eq,
        };
      }
      return eq;
    }

    return null;
  }

  if (term.kind === "app") {
    const { head, args } = flattenApp(term);

    if (head.kind === "var" && head.name === "And.intro" && args.length === 2) {
      if (expectedTarget?.kind === "exists") {
        const expectedBody = substitute(
          expectedTarget.body,
          expectedTarget.binder,
          args[0]
        );
        const witnessProof = inferTermType(args[1], hypotheses, expectedBody);
        if (witnessProof && defEqual(witnessProof, expectedBody)) {
          return expectedTarget;
        }
        return null;
      }

      if (expectedTarget?.kind === "binop" && expectedTarget.op === "↔") {
        const forward: Expr = {
          kind: "binop",
          op: "→",
          left: expectedTarget.left,
          right: expectedTarget.right,
        };
        const backward: Expr = {
          kind: "binop",
          op: "→",
          left: expectedTarget.right,
          right: expectedTarget.left,
        };
        const t1 = inferTermType(args[0], hypotheses, forward);
        const t2 = inferTermType(args[1], hypotheses, backward);
        if (t1 && t2 && defEqual(t1, forward) && defEqual(t2, backward)) {
          return expectedTarget;
        }
        return null;
      }

      const t1 = inferTermType(
        args[0],
        hypotheses,
        expectedTarget?.kind === "binop" && expectedTarget.op === "∧"
          ? expectedTarget.left
          : undefined
      );
      const t2 = inferTermType(
        args[1],
        hypotheses,
        expectedTarget?.kind === "binop" && expectedTarget.op === "∧"
          ? expectedTarget.right
          : undefined
      );
      if (t1 && t2) return { kind: "binop", op: "∧", left: t1, right: t2 };
      return null;
    }

    if (head.kind === "var" && head.name === "Iff.intro" && args.length === 2) {
      const t1 = inferTermType(args[0], hypotheses);
      const t2 = inferTermType(args[1], hypotheses);
      if (
        t1?.kind === "binop" &&
        t1.op === "→" &&
        t2?.kind === "binop" &&
        t2.op === "→" &&
        defEqual(t1.left, t2.right) &&
        defEqual(t1.right, t2.left)
      ) {
        return { kind: "binop", op: "↔", left: t1.left, right: t1.right };
      }
      return null;
    }

    if (
      head.kind === "var" &&
      head.name === "Exists.intro" &&
      args.length === 2 &&
      expectedTarget?.kind === "exists"
    ) {
      const expectedBody = substitute(
        expectedTarget.body,
        expectedTarget.binder,
        args[0]
      );
      const witnessProof = inferTermType(args[1], hypotheses, expectedBody);
      if (witnessProof && defEqual(witnessProof, expectedBody)) {
        return expectedTarget;
      }
      return null;
    }

    if (
      head.kind === "var" &&
      head.name === "False.elim" &&
      args.length === 1 &&
      expectedTarget
    ) {
      const argType = inferTermType(args[0], hypotheses, FALSE_EXPR);
      if (argType && defEqual(argType, FALSE_EXPR)) {
        return expectedTarget;
      }
      return null;
    }

    if (
      head.kind === "var" &&
      (head.name === "Or.inl" || head.name === "Or.inr") &&
      args.length === 1 &&
      expectedTarget?.kind === "binop" &&
      expectedTarget.op === "∨"
    ) {
      const innerExpected =
        head.name === "Or.inl" ? expectedTarget.left : expectedTarget.right;
      const argType = inferTermType(args[0], hypotheses, innerExpected);
      if (argType && defEqual(argType, innerExpected)) {
        return expectedTarget;
      }
      return null;
    }

    if (head.kind === "var" && head.name === "Eq.symm" && args.length === 1) {
      const inner = inferTermType(args[0], hypotheses);
      if (inner?.kind === "binop" && inner.op === "=") {
        return { kind: "binop", op: "=", left: inner.right, right: inner.left };
      }
      return null;
    }

    let fnType = inferTermType(head, hypotheses);
    if (!fnType) return null;

    for (const arg of args) {
      if (fnType.kind === "not") {
        const argType = inferTermType(arg, hypotheses, fnType.body);
        if (!argType || !defEqual(argType, fnType.body)) return null;
        fnType = FALSE_EXPR;
      } else if (fnType.kind === "binop" && fnType.op === "→") {
        const argType = inferTermType(arg, hypotheses, fnType.left);
        if (!argType || !defEqual(argType, fnType.left)) return null;
        fnType = fnType.right;
      } else if (fnType.kind === "forall") {
        fnType = substitute(fnType.body, fnType.binder, arg);
      } else {
        return null;
      }
    }

    return fnType;
  }

  return null;
}
