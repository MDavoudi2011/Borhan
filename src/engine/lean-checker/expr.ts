import type { BinOp, Expr } from "@/engine/lean-checker/ast";

export function freeVars(expr: Expr): Set<string> {
  const out = new Set<string>();
  function visit(node: Expr, bound: Set<string>): void {
    switch (node.kind) {
      case "var":
        if (!bound.has(node.name)) out.add(node.name);
        return;
      case "nat":
        return;
      case "not":
        visit(node.body, bound);
        return;
      case "app":
        visit(node.fn, bound);
        visit(node.arg, bound);
        return;
      case "binop":
        visit(node.left, bound);
        visit(node.right, bound);
        return;
      case "forall":
      case "exists": {
        visit(node.binderType, bound);
        const nextBound = new Set(bound);
        nextBound.add(node.binder);
        visit(node.body, nextBound);
      }
    }
  }
  visit(expr, new Set());
  return out;
}

export function freshName(base: string, avoid: ReadonlySet<string>): string {
  if (!avoid.has(base)) return base;
  let i = 1;
  while (avoid.has(`${base}${i}`)) i++;
  return `${base}${i}`;
}

export function substituteMany(
  expr: Expr,
  replacements: ReadonlyMap<string, Expr>
): Expr {
  if (replacements.size === 0) return expr;

  switch (expr.kind) {
    case "var":
      return replacements.get(expr.name) ?? expr;
    case "nat":
      return expr;
    case "not":
      return { kind: "not", body: substituteMany(expr.body, replacements) };
    case "app":
      return {
        kind: "app",
        fn: substituteMany(expr.fn, replacements),
        arg: substituteMany(expr.arg, replacements),
      };
    case "binop":
      return {
        kind: "binop",
        op: expr.op,
        left: substituteMany(expr.left, replacements),
        right: substituteMany(expr.right, replacements),
      };
    case "forall":
    case "exists": {
      const nextType = substituteMany(expr.binderType, replacements);
      const filtered = new Map(replacements);
      filtered.delete(expr.binder);
      if (filtered.size === 0) {
        return { ...expr, binderType: nextType };
      }

      const incomingFree = new Set<string>();
      for (const rep of filtered.values()) {
        for (const v of freeVars(rep)) incomingFree.add(v);
      }

      if (incomingFree.has(expr.binder)) {
        const avoid = new Set([
          ...incomingFree,
          ...freeVars(expr.body),
          ...filtered.keys(),
        ]);
        const renamed = freshName(expr.binder, avoid);
        const renamedBody = substitute(expr.body, expr.binder, {
          kind: "var",
          name: renamed,
        });
        return {
          kind: expr.kind,
          binder: renamed,
          binderType: nextType,
          body: substituteMany(renamedBody, filtered),
        };
      }

      return {
        kind: expr.kind,
        binder: expr.binder,
        binderType: nextType,
        body: substituteMany(expr.body, filtered),
      };
    }
  }
}

export function substitute(expr: Expr, targetVar: string, replacement: Expr): Expr {
  switch (expr.kind) {
    case "var":
      return expr.name === targetVar ? replacement : expr;
    case "nat":
      return expr;
    case "not":
      return { kind: "not", body: substitute(expr.body, targetVar, replacement) };
    case "app":
      return {
        kind: "app",
        fn: substitute(expr.fn, targetVar, replacement),
        arg: substitute(expr.arg, targetVar, replacement),
      };
    case "binop":
      return {
        kind: "binop",
        op: expr.op,
        left: substitute(expr.left, targetVar, replacement),
        right: substitute(expr.right, targetVar, replacement),
      };
    case "forall":
    case "exists": {
      const nextType = substitute(expr.binderType, targetVar, replacement);
      if (expr.binder === targetVar) {
        return { ...expr, binderType: nextType };
      }
      const repFree = freeVars(replacement);
      if (repFree.has(expr.binder)) {
        const avoid = new Set([...repFree, ...freeVars(expr.body), targetVar]);
        const renamed = freshName(expr.binder, avoid);
        const renamedBody = substitute(expr.body, expr.binder, {
          kind: "var",
          name: renamed,
        });
        return {
          kind: expr.kind,
          binder: renamed,
          binderType: nextType,
          body: substitute(renamedBody, targetVar, replacement),
        };
      }
      return {
        kind: expr.kind,
        binder: expr.binder,
        binderType: nextType,
        body: substitute(expr.body, targetVar, replacement),
      };
    }
  }
}

const FALSE_EXPR: Expr = { kind: "var", name: "False" };

function asForallView(
  expr: Expr
): { binder: string; binderType: Expr; body: Expr } | null {
  if (expr.kind === "forall") {
    return { binder: expr.binder, binderType: expr.binderType, body: expr.body };
  }
  if (expr.kind === "binop" && expr.op === "→") {
    return { binder: "_", binderType: expr.left, body: expr.right };
  }
  if (expr.kind === "not") {
    return { binder: "_", binderType: expr.body, body: FALSE_EXPR };
  }
  return null;
}

export function alphaEqual(
  a: Expr,
  b: Expr,
  envA: Map<string, number> = new Map(),
  envB: Map<string, number> = new Map(),
  depth = 0
): boolean {
  const fa = asForallView(a);
  const fb = asForallView(b);
  if (fa && fb) {
    if (!alphaEqual(fa.binderType, fb.binderType, envA, envB, depth)) {
      return false;
    }
    const nextA = new Map(envA);
    const nextB = new Map(envB);
    if (fa.binder !== "_") nextA.set(fa.binder, depth);
    if (fb.binder !== "_") nextB.set(fb.binder, depth);
    return alphaEqual(fa.body, fb.body, nextA, nextB, depth + 1);
  }
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case "nat":
      return b.kind === "nat" && a.value === b.value;
    case "var": {
      if (b.kind !== "var") return false;
      const idxA = envA.get(a.name);
      const idxB = envB.get(b.name);
      if (idxA !== undefined || idxB !== undefined) return idxA === idxB;
      return a.name === b.name;
    }
    case "not":
      return false;
    case "app":
      return (
        b.kind === "app" &&
        alphaEqual(a.fn, b.fn, envA, envB, depth) &&
        alphaEqual(a.arg, b.arg, envA, envB, depth)
      );
    case "binop":
      return (
        b.kind === "binop" &&
        a.op === b.op &&
        alphaEqual(a.left, b.left, envA, envB, depth) &&
        alphaEqual(a.right, b.right, envA, envB, depth)
      );
    case "forall":
      return false;
    case "exists": {
      if (b.kind !== "exists") return false;
      if (!alphaEqual(a.binderType, b.binderType, envA, envB, depth)) {
        return false;
      }
      const nextA = new Map(envA);
      const nextB = new Map(envB);
      nextA.set(a.binder, depth);
      nextB.set(b.binder, depth);
      return alphaEqual(a.body, b.body, nextA, nextB, depth + 1);
    }
  }
}

/** Definitional normalization for rfl (basic Nat arithmetic & definitional identities). */
export function normalizeDef(expr: Expr): Expr {
  switch (expr.kind) {
    case "var":
    case "nat":
      return expr;
    case "not":
      return { kind: "not", body: normalizeDef(expr.body) };
    case "forall":
    case "exists":
      return {
        ...expr,
        binderType: normalizeDef(expr.binderType),
        body: normalizeDef(expr.body),
      };
    case "app": {
      const fn = normalizeDef(expr.fn);
      const arg = normalizeDef(expr.arg);
      if (fn.kind === "var" && fn.name === "Nat.succ" && arg.kind === "nat") {
        return { kind: "nat", value: arg.value + 1 };
      }
      return { kind: "app", fn, arg };
    }
    case "binop": {
      const left = normalizeDef(expr.left);
      const right = normalizeDef(expr.right);
      if (expr.op === "+") {
        if (left.kind === "nat" && right.kind === "nat") {
          return { kind: "nat", value: left.value + right.value };
        }
        if (right.kind === "nat" && right.value === 0) return left;
        if (right.kind === "nat" && right.value === 1) {
          return {
            kind: "app",
            fn: { kind: "var", name: "Nat.succ" },
            arg: left,
          };
        }
        if (
          right.kind === "app" &&
          right.fn.kind === "var" &&
          right.fn.name === "Nat.succ"
        ) {
          return normalizeDef({
            kind: "app",
            fn: { kind: "var", name: "Nat.succ" },
            arg: { kind: "binop", op: "+", left, right: right.arg },
          });
        }
      }
      if (expr.op === "*") {
        if (left.kind === "nat" && right.kind === "nat") {
          return { kind: "nat", value: left.value * right.value };
        }
        if (right.kind === "nat" && right.value === 0) {
          return { kind: "nat", value: 0 };
        }
      }
      return { kind: "binop", op: expr.op, left, right };
    }
  }
}

export function defEqual(a: Expr, b: Expr): boolean {
  return alphaEqual(normalizeDef(a), normalizeDef(b));
}

const OP_PREC: Record<BinOp, number> = {
  "↔": 1,
  "→": 2,
  "∨": 3,
  "∧": 4,
  "=": 5,
  "≠": 5,
  "≤": 5,
  "≥": 5,
  "<": 5,
  ">": 5,
  "+": 6,
  "-": 6,
  "*": 7,
};

export function formatExpr(expr: Expr, parentPrec = 0): string {
  switch (expr.kind) {
    case "var":
      return expr.name;
    case "nat":
      return String(expr.value);
    case "not": {
      const inner = formatExpr(expr.body, 8);
      const text = `¬${inner}`;
      return parentPrec > 8 ? `(${text})` : text;
    }
    case "app": {
      const fnText = formatExpr(expr.fn, 9);
      const argNeedsParen =
        expr.arg.kind === "binop" ||
        expr.arg.kind === "app" ||
        expr.arg.kind === "forall" ||
        expr.arg.kind === "exists";
      const argText = formatExpr(expr.arg, argNeedsParen ? 10 : 9);
      const text = `${fnText} ${argNeedsParen ? `(${argText})` : argText}`;
      return parentPrec > 9 ? `(${text})` : text;
    }
    case "binop": {
      const prec = OP_PREC[expr.op];
      const isRightAssoc =
        expr.op === "→" || expr.op === "↔" || expr.op === "∧" || expr.op === "∨";
      const leftText = formatExpr(expr.left, isRightAssoc ? prec + 1 : prec);
      const rightText = formatExpr(expr.right, isRightAssoc ? prec : prec + 1);
      const text = `${leftText} ${expr.op} ${rightText}`;
      return prec < parentPrec ? `(${text})` : text;
    }
    case "forall":
    case "exists": {
      const sym = expr.kind === "forall" ? "∀" : "∃";
      const typeText = formatExpr(expr.binderType, 0);
      const bodyText = formatExpr(expr.body, 0);
      const text = `${sym} ${expr.binder} : ${typeText}, ${bodyText}`;
      return parentPrec > 0 ? `(${text})` : text;
    }
  }
}
