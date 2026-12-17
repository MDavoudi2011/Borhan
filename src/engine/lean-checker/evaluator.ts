import type {
  Expr,
  Goal,
  Hypothesis,
  ProofError,
  TacticNode,
} from "@/engine/lean-checker/ast";
import {
  defEqual,
  formatExpr,
  freshName,
  normalizeDef,
  substitute,
  substituteMany,
} from "@/engine/lean-checker/expr";
import {
  resolveRewriteRules,
  SIMP_RULES,
} from "@/engine/lean-checker/lemmas";
import { parseExpr, ParseError } from "@/engine/lean-checker/parser";
import {
  matchPattern,
  rewriteFirst,
  simplifyExpr,
  type RewriteRule,
} from "@/engine/lean-checker/rewrite";
import { inferTermType } from "@/engine/lean-checker/terms";

const FALSE_EXPR: Expr = { kind: "var", name: "False" };
const TRUE_EXPR: Expr = { kind: "var", name: "True" };
const NAT_EXPR: Expr = { kind: "var", name: "Nat" };

class TacticError extends Error {
  readonly line: number;
  readonly detailEn?: string;
  constructor(line: number, messageFa: string, detailEn?: string) {
    super(messageFa);
    this.line = line;
    this.detailEn = detailEn;
  }
}

function addOrReplaceHyp(
  hyps: readonly Hypothesis[],
  next: Hypothesis
): Hypothesis[] {
  const filtered = hyps.filter((h) => h.name !== next.name);
  return [...filtered, next];
}

function unfoldNegation(expr: Expr): Expr {
  if (expr.kind === "not") {
    return { kind: "binop", op: "→", left: expr.body, right: FALSE_EXPR };
  }
  return expr;
}

function isAbsurdEquality(expr: Expr): boolean {
  if (expr.kind !== "binop" || expr.op !== "=") return false;
  const left = normalizeDef(expr.left);
  const right = normalizeDef(expr.right);
  if (left.kind === "nat" && right.kind === "nat" && left.value !== right.value) {
    return true;
  }
  const isZero = (e: Expr) => e.kind === "nat" && e.value === 0;
  const isSucc = (e: Expr) =>
    e.kind === "app" && e.fn.kind === "var" && e.fn.name === "Nat.succ";
  if ((isZero(left) && isSucc(right)) || (isSucc(left) && isZero(right))) {
    return true;
  }
  return false;
}

function hasContradiction(hyps: readonly Hypothesis[]): boolean {
  for (const h of hyps) {
    if (defEqual(h.type, FALSE_EXPR)) return true;
    if (isAbsurdEquality(h.type)) return true;
  }
  for (const h of hyps) {
    const unfolded = unfoldNegation(h.type);
    if (
      unfolded.kind === "binop" &&
      unfolded.op === "→" &&
      defEqual(unfolded.right, FALSE_EXPR)
    ) {
      if (hyps.some((other) => defEqual(other.type, unfolded.left))) {
        return true;
      }
    }
  }
  return false;
}

function handleIntro(
  goal: Goal,
  rawArgs: string,
  line: number,
  all: boolean
): Goal {
  let hyps = [...goal.hypotheses];
  let target = goal.target;

  if (all) {
    let idx = 1;
    while (
      target.kind === "forall" ||
      target.kind === "not" ||
      (target.kind === "binop" && target.op === "→")
    ) {
      if (target.kind === "forall") {
        const avoid = new Set(hyps.map((h) => h.name));
        const safeName = freshName(target.binder, avoid);
        hyps = addOrReplaceHyp(hyps, {
          name: safeName,
          type: target.binderType,
        });
        target =
          safeName === target.binder
            ? target.body
            : substitute(target.body, target.binder, {
                kind: "var",
                name: safeName,
              });
      } else {
        const unfolded = unfoldNegation(target);
        if (unfolded.kind === "binop" && unfolded.op === "→") {
          const avoid = new Set(hyps.map((h) => h.name));
          while (avoid.has(`h${idx}`)) idx++;
          const name = `h${idx++}`;
          hyps = addOrReplaceHyp(hyps, { name, type: unfolded.left });
          target = unfolded.right;
        }
      }
    }
    return { hypotheses: hyps, target };
  }

  const names = rawArgs.trim() ? rawArgs.trim().split(/\s+/) : ["h"];
  for (const name of names) {
    if (target.kind === "forall") {
      hyps = addOrReplaceHyp(hyps, { name, type: target.binderType });
      target = substitute(target.body, target.binder, { kind: "var", name });
    } else if (target.kind === "not") {
      hyps = addOrReplaceHyp(hyps, { name, type: target.body });
      target = FALSE_EXPR;
    } else if (target.kind === "binop" && target.op === "→") {
      hyps = addOrReplaceHyp(hyps, { name, type: target.left });
      target = target.right;
    } else {
      throw new TacticError(
        line,
        `نمی‌توان «${name}» را وارد کرد؛ هدف فعلی از نوع استلزام، نقیض یا سور عمومی نیست.`,
        `intro failed on goal ${formatExpr(target)}`
      );
    }
  }
  return { hypotheses: hyps, target };
}

function rewriteWithCandidates(
  expr: Expr,
  candidates: readonly RewriteRule[]
): { readonly changed: boolean; readonly result: Expr } {
  for (const rule of candidates) {
    const res = rewriteFirst(expr, rule);
    if (res.changed) return res;
  }
  return { changed: false, result: expr };
}

function handleRewrite(goal: Goal, rest: string, line: number): Goal[] {
  const match =
    /^\[([\s\S]+)\](?:\s+at\s+([A-Za-z_][A-Za-z0-9_']*))?$/.exec(rest.trim());
  if (!match) {
    throw new TacticError(line, "ساختار دستور rw باید به‌شکل rw [rule] باشد.");
  }

  const rawRules = splitTopLevelCommas(match[1]);
  const atHypName = match[2];

  if (rawRules.length === 0) {
    throw new TacticError(line, "فهرست قوانین داخل rw [...] خالی است.");
  }

  let target = goal.target;
  let hyps = [...goal.hypotheses];

  for (const rawRule of rawRules) {
    let reverse = false;
    let ruleText = rawRule;
    if (ruleText.startsWith("←")) {
      reverse = true;
      ruleText = ruleText.slice(1).trim();
    } else if (ruleText.startsWith("<-")) {
      reverse = true;
      ruleText = ruleText.slice(2).trim();
    }

    const ruleExpr = parseExpr(ruleText, line);
    const rules = resolveRewriteRules(ruleExpr, hyps, reverse);
    if (rules.length === 0) {
      throw new TacticError(
        line,
        `قانون یا فرض تساوی «${ruleText}» شناخته نشد.`,
        `unknown rewrite rule ${ruleText}`
      );
    }

    if (atHypName) {
      const idx = hyps.findIndex((h) => h.name === atHypName);
      if (idx === -1) {
        throw new TacticError(
          line,
          `فرض «${atHypName}» در محیط اثبات یافت نشد.`
        );
      }
      const res = rewriteWithCandidates(hyps[idx].type, rules);
      if (!res.changed) {
        throw new TacticError(
          line,
          `الگوی بازنویسی «${rawRule}» در فرض «${atHypName}» پیدا نشد.`
        );
      }
      hyps = hyps.map((h, i) => (i === idx ? { ...h, type: res.result } : h));
    } else {
      const res = rewriteWithCandidates(target, rules);
      if (!res.changed) {
        throw new TacticError(
          line,
          `الگوی بازنویسی «${rawRule}» در هدف فعلی یافت نشد.`,
          `pattern ${formatExpr(rules[0].lhs)} not found in ${formatExpr(target)}`
        );
      }
      target = res.result;
    }
  }

  if (
    !atHypName &&
    target.kind === "binop" &&
    target.op === "=" &&
    defEqual(target.left, target.right)
  ) {
    return [];
  }

  return [{ hypotheses: hyps, target }];
}

function handleApply(goal: Goal, termStr: string, line: number): Goal[] {
  if (termStr === "False.elim") {
    return [{ hypotheses: goal.hypotheses, target: FALSE_EXPR }];
  }

  const term = parseExpr(termStr, line);
  const type = inferTermType(term, goal.hypotheses);
  if (!type) {
    throw new TacticError(
      line,
      `شناسه یا عبارت «${termStr}» در محیط اثبات یافت نشد.`
    );
  }

  const forallVars: string[] = [];
  const premises: Expr[] = [];
  let cur: Expr = unfoldNegation(type);

  while (
    cur.kind === "forall" ||
    (cur.kind === "binop" && cur.op === "→")
  ) {
    if (cur.kind === "forall") {
      forallVars.push(cur.binder);
      cur = unfoldNegation(cur.body);
      continue;
    }
    if (forallVars.length === 0 && defEqual(cur, goal.target)) {
      break;
    }
    premises.push(cur.left);
    cur = unfoldNegation(cur.right);
  }

  if (forallVars.length === 0) {
    if (!defEqual(cur, goal.target)) {
      throw new TacticError(
        line,
        `نتیجهٔ «${termStr}» با هدف فعلی تطابق ندارد.`,
        `apply mismatch: expected ${formatExpr(goal.target)}`
      );
    }
    return premises.map((p) => ({ hypotheses: goal.hypotheses, target: p }));
  }

  const varSet = new Set(forallVars);
  const bindings = new Map<string, Expr>();
  const matched = matchPattern(
    normalizeDef(cur),
    normalizeDef(goal.target),
    varSet,
    bindings
  );
  if (!matched || forallVars.some((v) => !bindings.has(v))) {
    throw new TacticError(
      line,
      `نتیجهٔ «${termStr}» با هدف فعلی تطابق ندارد.`,
      `apply mismatch: expected ${formatExpr(goal.target)}`
    );
  }

  return premises.map((p) => ({
    hypotheses: goal.hypotheses,
    target: substituteMany(p, bindings),
  }));
}

function handleCases(goal: Goal, rest: string, line: number): Goal[] {
  const trimmed = rest.trim();

  // Disjunction: `rcases h with hp | hq` or `rcases h with (hp | hq)`
  const orMatch =
    /^([A-Za-z_][A-Za-z0-9_']*)\s+with\s+\(?\s*([A-Za-z_][A-Za-z0-9_']*)\s*\|\s*([A-Za-z_][A-Za-z0-9_']*)\s*\)?$/.exec(
      trimmed
    );
  if (orMatch) {
    const hyp = goal.hypotheses.find((h) => h.name === orMatch[1]);
    if (!hyp) {
      throw new TacticError(
        line,
        `فرض «${orMatch[1]}» در محیط اثبات یافت نشد.`
      );
    }
    if (hyp.type.kind !== "binop" || hyp.type.op !== "∨") {
      throw new TacticError(line, `فرض «${orMatch[1]}» از نوع فصل (∨) نیست.`);
    }
    const withoutOld = goal.hypotheses.filter((h) => h.name !== orMatch[1]);
    return [
      {
        hypotheses: addOrReplaceHyp(withoutOld, {
          name: orMatch[2],
          type: hyp.type.left,
        }),
        target: goal.target,
      },
      {
        hypotheses: addOrReplaceHyp(withoutOld, {
          name: orMatch[3],
          type: hyp.type.right,
        }),
        target: goal.target,
      },
    ];
  }

  // Pair destructuring: `rcases h with ⟨a, b⟩` for ∧, ↔, or ∃
  const rcasesMatch =
    /^([A-Za-z_][A-Za-z0-9_']*)\s+with\s+[⟨<]\s*([A-Za-z_][A-Za-z0-9_']*)\s*,\s*([A-Za-z_][A-Za-z0-9_']*)\s*[⟩>]$/.exec(
      trimmed
    );
  const hypName = rcasesMatch ? rcasesMatch[1] : trimmed;
  const hyp = goal.hypotheses.find((h) => h.name === hypName);

  if (!hyp) {
    throw new TacticError(line, `فرض «${hypName}» در محیط اثبات یافت نشد.`);
  }

  const withoutOld = goal.hypotheses.filter((h) => h.name !== hypName);

  if (hyp.type.kind === "binop" && hyp.type.op === "∧") {
    const leftName = rcasesMatch ? rcasesMatch[2] : `${hypName}_left`;
    const rightName = rcasesMatch ? rcasesMatch[3] : `${hypName}_right`;
    const nextHyps = addOrReplaceHyp(
      addOrReplaceHyp(withoutOld, { name: leftName, type: hyp.type.left }),
      { name: rightName, type: hyp.type.right }
    );
    return [{ hypotheses: nextHyps, target: goal.target }];
  }

  if (hyp.type.kind === "binop" && hyp.type.op === "↔") {
    const mpName = rcasesMatch ? rcasesMatch[2] : `${hypName}_mp`;
    const mprName = rcasesMatch ? rcasesMatch[3] : `${hypName}_mpr`;
    const nextHyps = addOrReplaceHyp(
      addOrReplaceHyp(withoutOld, {
        name: mpName,
        type: {
          kind: "binop",
          op: "→",
          left: hyp.type.left,
          right: hyp.type.right,
        },
      }),
      {
        name: mprName,
        type: {
          kind: "binop",
          op: "→",
          left: hyp.type.right,
          right: hyp.type.left,
        },
      }
    );
    return [{ hypotheses: nextHyps, target: goal.target }];
  }

  if (hyp.type.kind === "exists") {
    const varName = rcasesMatch ? rcasesMatch[2] : hyp.type.binder;
    const proofName = rcasesMatch ? rcasesMatch[3] : `h${varName}`;
    const bodyInstantiated = substitute(hyp.type.body, hyp.type.binder, {
      kind: "var",
      name: varName,
    });
    const nextHyps = addOrReplaceHyp(
      addOrReplaceHyp(withoutOld, {
        name: varName,
        type: hyp.type.binderType,
      }),
      { name: proofName, type: bodyInstantiated }
    );
    return [{ hypotheses: nextHyps, target: goal.target }];
  }

  throw new TacticError(
    line,
    `فرض «${hypName}» از نوع عطف (∧)، دوجهتی (↔) یا سور وجودی (∃) نیست.`
  );
}

function splitTopLevelCommas(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(" || ch === "[" || ch === "⟨") depth++;
    else if (ch === ")" || ch === "]" || ch === "⟩") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function handleUse(goal: Goal, rawArgs: string, line: number): Goal[] {
  const witnesses = splitTopLevelCommas(rawArgs.trim());
  if (witnesses.length === 0) {
    throw new TacticError(line, "پس از دستور use باید یک شاهد معتبر بنویسید.");
  }

  let target = goal.target;
  for (const wText of witnesses) {
    if (target.kind !== "exists") {
      throw new TacticError(
        line,
        "دستور use فقط روی هدف‌های سور وجودی (∃) قابل اجراست."
      );
    }
    const witnessExpr = parseExpr(wText, line);
    target = substitute(target.body, target.binder, witnessExpr);
  }

  return [{ hypotheses: goal.hypotheses, target }];
}

function handleSimp(goal: Goal, rest: string, line: number): Goal[] {
  const trimmed = rest.trim();
  const match =
    /^(?:\[([\s\S]*)\])?(?:\s*at\s+([A-Za-z_][A-Za-z0-9_']*))?$/.exec(trimmed);
  if (!match) {
    throw new TacticError(line, "ساختار دستور simp نامعتبر است.");
  }

  const extraRules: RewriteRule[] = [];
  if (match[1]?.trim()) {
    for (const rawRule of splitTopLevelCommas(match[1])) {
      let reverse = false;
      let ruleText = rawRule;
      if (ruleText.startsWith("←")) {
        reverse = true;
        ruleText = ruleText.slice(1).trim();
      } else if (ruleText.startsWith("<-")) {
        reverse = true;
        ruleText = ruleText.slice(2).trim();
      }
      const ruleExpr = parseExpr(ruleText, line);
      const resolved = resolveRewriteRules(ruleExpr, goal.hypotheses, reverse);
      if (resolved.length === 0) {
        throw new TacticError(
          line,
          `قانون یا فرض «${ruleText}» در simp شناخته نشد.`
        );
      }
      extraRules.push(...resolved);
    }
  }

  const allRules = [...extraRules, ...SIMP_RULES];
  const atHypName = match[2];

  if (atHypName) {
    const idx = goal.hypotheses.findIndex((h) => h.name === atHypName);
    if (idx === -1) {
      throw new TacticError(line, `فرض «${atHypName}» در محیط اثبات یافت نشد.`);
    }
    const simplified = simplifyExpr(goal.hypotheses[idx].type, allRules);
    const nextHyps = goal.hypotheses.map((h, i) =>
      i === idx ? { ...h, type: simplified } : h
    );
    return [{ hypotheses: nextHyps, target: goal.target }];
  }

  const simplified = simplifyExpr(goal.target, allRules);
  if (
    defEqual(simplified, TRUE_EXPR) ||
    (simplified.kind === "binop" &&
      simplified.op === "=" &&
      defEqual(simplified.left, simplified.right))
  ) {
    return [];
  }
  if (goal.hypotheses.some((h) => defEqual(h.type, simplified))) {
    return [];
  }
  return [{ hypotheses: goal.hypotheses, target: simplified }];
}

function handleHaveInline(goal: Goal, text: string, line: number): Goal[] {
  const match =
    /^have\s+([A-Za-z_][A-Za-z0-9_']*)\s*:\s*([\s\S]+?)\s*:=\s*([\s\S]+)$/.exec(
      text
    );
  if (!match) {
    throw new TacticError(
      line,
      "ساختار دستور have باید به‌شکل «have h : T := ...» باشد."
    );
  }

  const name = match[1];
  const claimType = parseExpr(match[2].trim(), line);
  const termExpr = parseExpr(match[3].trim(), line);
  const inferred = inferTermType(termExpr, goal.hypotheses, claimType);

  if (!inferred) {
    throw new TacticError(
      line,
      `عبارت «${match[3].trim()}» برای لم میانی «${name}» نامعتبر یا تعریف‌نشده است.`
    );
  }
  if (!defEqual(inferred, claimType)) {
    throw new TacticError(
      line,
      `نوع عبارت نوشته‌شده با ادعای «${name} : ${formatExpr(claimType)}» مطابقت ندارد.`
    );
  }

  return [
    {
      hypotheses: addOrReplaceHyp(goal.hypotheses, { name, type: claimType }),
      target: goal.target,
    },
  ];
}

function applySimpleTactic(goal: Goal, text: string, line: number): Goal[] {
  const trimmed = text.trim();

  if (/^(sorry|admit)\b/.test(trimmed)) {
    throw new TacticError(
      line,
      "استفاده از sorry یا admit مجاز نیست؛ باید اثبات را به‌طور کامل بنویسید."
    );
  }

  if (trimmed === "rfl") {
    if (
      goal.target.kind === "binop" &&
      goal.target.op === "=" &&
      defEqual(goal.target.left, goal.target.right)
    ) {
      return [];
    }
    throw new TacticError(
      line,
      "دو طرف تساوی از نظر تعریفی برابر نیستند؛ rfl نتوانست هدف را ببندد.",
      `rfl failed on ${formatExpr(goal.target)}`
    );
  }

  if (trimmed === "trivial") {
    if (
      defEqual(goal.target, TRUE_EXPR) ||
      (goal.target.kind === "binop" &&
        goal.target.op === "=" &&
        defEqual(goal.target.left, goal.target.right)) ||
      goal.hypotheses.some((h) => defEqual(h.type, goal.target))
    ) {
      return [];
    }
    throw new TacticError(line, "دستور trivial نتوانست هدف فعلی را ببندد.");
  }

  if (trimmed === "assumption") {
    const matched = goal.hypotheses.some((h) => defEqual(h.type, goal.target));
    if (matched) return [];
    throw new TacticError(
      line,
      "هیچ فرضی در محیط اثبات دقیقاً با هدف فعلی یکسان نیست."
    );
  }

  if (trimmed === "exfalso") {
    return [{ hypotheses: goal.hypotheses, target: FALSE_EXPR }];
  }

  if (trimmed === "contradiction") {
    if (hasContradiction(goal.hypotheses)) {
      return [];
    }
    throw new TacticError(
      line,
      "تناقضی در فرضیات فعلی یافت نشد؛ contradiction نتوانست هدف را ببندد."
    );
  }

  if (trimmed === "symm") {
    if (goal.target.kind === "binop" && goal.target.op === "=") {
      return [
        {
          hypotheses: goal.hypotheses,
          target: {
            kind: "binop",
            op: "=",
            left: goal.target.right,
            right: goal.target.left,
          },
        },
      ];
    }
    throw new TacticError(
      line,
      "دستور symm فقط روی هدف‌های تساوی (=) قابل اجراست."
    );
  }

  if (trimmed === "constructor") {
    if (goal.target.kind === "binop" && goal.target.op === "∧") {
      return [
        { hypotheses: goal.hypotheses, target: goal.target.left },
        { hypotheses: goal.hypotheses, target: goal.target.right },
      ];
    }
    if (goal.target.kind === "binop" && goal.target.op === "↔") {
      return [
        {
          hypotheses: goal.hypotheses,
          target: {
            kind: "binop",
            op: "→",
            left: goal.target.left,
            right: goal.target.right,
          },
        },
        {
          hypotheses: goal.hypotheses,
          target: {
            kind: "binop",
            op: "→",
            left: goal.target.right,
            right: goal.target.left,
          },
        },
      ];
    }
    throw new TacticError(
      line,
      "دستور constructor فقط روی هدف‌های عطف (∧) یا دوجهتی (↔) قابل اجراست."
    );
  }

  if (trimmed === "left" || trimmed === "right") {
    if (goal.target.kind === "binop" && goal.target.op === "∨") {
      return [
        {
          hypotheses: goal.hypotheses,
          target: trimmed === "left" ? goal.target.left : goal.target.right,
        },
      ];
    }
    throw new TacticError(
      line,
      `دستور ${trimmed} فقط روی هدف‌های فصل (∨) قابل اجراست.`
    );
  }

  if (trimmed === "simp" || /^simp\b/.test(trimmed)) {
    return handleSimp(goal, trimmed.slice(4), line);
  }

  if (trimmed === "intros") {
    return [handleIntro(goal, "", line, true)];
  }
  if (/^intros\s+/.test(trimmed)) {
    return [handleIntro(goal, trimmed.slice(6), line, false)];
  }
  if (/^intro\b/.test(trimmed)) {
    return [handleIntro(goal, trimmed.slice(5), line, false)];
  }
  if (/^use\b/.test(trimmed)) {
    return handleUse(goal, trimmed.slice(3), line);
  }
  if (/^have\b/.test(trimmed)) {
    return handleHaveInline(goal, trimmed, line);
  }
  if (/^exact\b/.test(trimmed)) {
    const termStr = trimmed.slice(5).trim();
    if (!termStr) {
      throw new TacticError(line, "پس از exact باید یک عبارت معتبر بنویسید.");
    }
    const term = parseExpr(termStr, line);
    const inferred = inferTermType(term, goal.hypotheses, goal.target);
    if (!inferred) {
      throw new TacticError(
        line,
        `شناسه یا عبارت «${termStr}» نامعتبر یا تعریف‌نشده است.`
      );
    }
    if (!defEqual(inferred, goal.target)) {
      throw new TacticError(
        line,
        `نوع عبارت «${termStr}» با هدف فعلی مطابقت ندارد.`,
        `expected ${formatExpr(goal.target)}, got ${formatExpr(inferred)}`
      );
    }
    return [];
  }
  if (/^apply\b/.test(trimmed)) {
    const termStr = trimmed.slice(5).trim();
    if (!termStr) {
      throw new TacticError(
        line,
        "پس از apply باید نام فرض یا گزاره را بنویسید."
      );
    }
    return handleApply(goal, termStr, line);
  }
  if (/^rw\b/.test(trimmed)) {
    return handleRewrite(goal, trimmed.slice(2), line);
  }
  if (/^(rcases|cases)\b/.test(trimmed)) {
    const rest = trimmed.replace(/^(rcases|cases)\s+/, "");
    return handleCases(goal, rest, line);
  }

  throw new TacticError(
    line,
    `تاکتیک «${trimmed.split(/\s+/)[0]}» شناخته نشد یا پشتیبانی نمی‌شود.`
  );
}

function evaluateNode(
  goal: Goal,
  node: TacticNode,
  hasMoreTactics: boolean
): { readonly goals: Goal[]; readonly error?: ProofError } {
  if (node.kind === "simple") {
    return { goals: applySimpleTactic(goal, node.text, node.line) };
  }

  if (node.kind === "focus") {
    const subRes = evaluateTacticList([goal], node.body);
    if (subRes.error) {
      return { goals: subRes.goals, error: subRes.error };
    }
    if (subRes.goals.length > 0 && hasMoreTactics) {
      return {
        goals: subRes.goals,
        error: {
          line: node.line,
          messageFa: "هدف متمرکزشده با «·» هنوز کامل بسته نشده است.",
        },
      };
    }
    return { goals: subRes.goals };
  }

  if (node.kind === "have-by") {
    const claimType = parseExpr(node.typeText, node.line);
    const subGoal: Goal = { hypotheses: goal.hypotheses, target: claimType };
    const subRes = evaluateTacticList([subGoal], node.body);
    if (subRes.error) {
      return { goals: subRes.goals, error: subRes.error };
    }
    if (subRes.goals.length > 0) {
      if (hasMoreTactics) {
        return {
          goals: subRes.goals,
          error: {
            line: node.line,
            messageFa: `اثبات لم میانی «${node.name}» هنوز کامل نشده است.`,
          },
        };
      }
      return { goals: subRes.goals };
    }
    return {
      goals: [
        {
          hypotheses: addOrReplaceHyp(goal.hypotheses, {
            name: node.name,
            type: claimType,
          }),
          target: goal.target,
        },
      ],
    };
  }

  // `induction` on Nat
  const targetHyp = goal.hypotheses.find((h) => h.name === node.targetVar);
  if (!targetHyp) {
    throw new TacticError(
      node.line,
      `متغیر «${node.targetVar}» برای استقرا در محیط اثبات یافت نشد.`
    );
  }
  if (!defEqual(targetHyp.type, NAT_EXPR)) {
    throw new TacticError(
      node.line,
      `متغیر «${node.targetVar}» از نوع Nat نیست و نمی‌توان روی آن استقرا زد.`
    );
  }

  const remainingHyps = goal.hypotheses.filter(
    (h) => h.name !== node.targetVar
  );
  const zeroExpr: Expr = { kind: "nat", value: 0 };
  const baseGoal: Goal = {
    hypotheses: remainingHyps.map((h) => ({
      name: h.name,
      type: substitute(h.type, node.targetVar, zeroExpr),
    })),
    target: substitute(goal.target, node.targetVar, zeroExpr),
  };

  const varName = node.succBranch?.varName ?? node.targetVar;
  const ihName = node.succBranch?.ihName ?? "ih";
  const kVar: Expr = { kind: "var", name: varName };
  const succExpr: Expr = {
    kind: "app",
    fn: { kind: "var", name: "Nat.succ" },
    arg: kVar,
  };
  const ihType = substitute(goal.target, node.targetVar, kVar);
  const succHyps = addOrReplaceHyp(
    addOrReplaceHyp(
      remainingHyps.map((h) => ({
        name: h.name,
        type: substitute(h.type, node.targetVar, succExpr),
      })),
      { name: varName, type: NAT_EXPR }
    ),
    { name: ihName, type: ihType }
  );
  const succGoal: Goal = {
    hypotheses: succHyps,
    target: substitute(goal.target, node.targetVar, succExpr),
  };

  const openGoals: Goal[] = [];

  if (node.zeroBranch) {
    const baseRes = evaluateTacticList([baseGoal], node.zeroBranch.body);
    if (baseRes.error) {
      return { goals: [...baseRes.goals, succGoal], error: baseRes.error };
    }
    openGoals.push(...baseRes.goals);
  } else {
    openGoals.push(baseGoal);
  }

  if (node.succBranch) {
    const succRes = evaluateTacticList([succGoal], node.succBranch.body);
    if (succRes.error) {
      return { goals: [...openGoals, ...succRes.goals], error: succRes.error };
    }
    openGoals.push(...succRes.goals);
  } else {
    openGoals.push(succGoal);
  }

  return { goals: openGoals };
}

function evaluateTacticList(
  initialGoals: readonly Goal[],
  tactics: readonly TacticNode[]
): { readonly goals: Goal[]; readonly error?: ProofError } {
  let goals: Goal[] = [...initialGoals];

  for (let idx = 0; idx < tactics.length; idx++) {
    const tactic = tactics[idx];
    if (goals.length === 0) {
      return {
        goals,
        error: {
          line: tactic.line,
          messageFa:
            "اثبات پیش از این خط کامل شده است؛ دستور اضافی را حذف کنید.",
        },
      };
    }

    const [current, ...rest] = goals;
    try {
      const res = evaluateNode(current, tactic, idx + 1 < tactics.length);
      if (res.error) {
        return { goals: [...res.goals, ...rest], error: res.error };
      }
      goals = [...res.goals, ...rest];
    } catch (err) {
      if (err instanceof TacticError) {
        return {
          goals,
          error: {
            line: err.line,
            messageFa: err.message,
            detailEn: err.detailEn,
          },
        };
      }
      if (err instanceof ParseError) {
        return {
          goals,
          error: { line: err.line, messageFa: err.message },
        };
      }
      return {
        goals,
        error: { line: tactic.line, messageFa: "خطا در اجرای دستور این خط." },
      };
    }
  }

  return { goals };
}

export function evaluateTactics(
  initialGoal: Goal,
  tactics: readonly TacticNode[]
): { readonly goals: Goal[]; readonly error?: ProofError } {
  return evaluateTacticList([initialGoal], tactics);
}
