import type { Expr, Goal, Hypothesis, ProofError, TacticLine } from "@/engine/lean-checker/ast";
import { defEqual, formatExpr, substitute } from "@/engine/lean-checker/expr";
import { resolveRewriteRule, SIMP_RULES } from "@/engine/lean-checker/lemmas";
import { parseExpr, ParseError } from "@/engine/lean-checker/parser";
import { rewriteFirst, simplifyExpr } from "@/engine/lean-checker/rewrite";
import { inferTermType } from "@/engine/lean-checker/terms";

class TacticError extends Error {
  readonly line: number;
  readonly detailEn?: string;
  constructor(line: number, messageFa: string, detailEn?: string) {
    super(messageFa);
    this.line = line;
    this.detailEn = detailEn;
  }
}

function addOrReplaceHyp(hyps: readonly Hypothesis[], next: Hypothesis): Hypothesis[] {
  const filtered = hyps.filter((h) => h.name !== next.name);
  return [...filtered, next];
}

function handleIntro(goal: Goal, rawArgs: string, line: number, all: boolean): Goal {
  let hyps = [...goal.hypotheses];
  let target = goal.target;

  if (all) {
    let idx = 1;
    while (target.kind === "forall" || (target.kind === "binop" && target.op === "→")) {
      if (target.kind === "forall") {
        hyps = addOrReplaceHyp(hyps, { name: target.binder, type: target.binderType });
        target = target.body;
      } else {
        const name = `h${idx++}`;
        hyps = addOrReplaceHyp(hyps, { name, type: target.left });
        target = target.right;
      }
    }
    return { hypotheses: hyps, target };
  }

  const names = rawArgs.trim() ? rawArgs.trim().split(/\s+/) : ["h"];
  for (const name of names) {
    if (target.kind === "forall") {
      hyps = addOrReplaceHyp(hyps, { name, type: target.binderType });
      target = substitute(target.body, target.binder, { kind: "var", name });
    } else if (target.kind === "binop" && target.op === "→") {
      hyps = addOrReplaceHyp(hyps, { name, type: target.left });
      target = target.right;
    } else {
      throw new TacticError(
        line,
        `نمی‌توان «${name}» را وارد کرد؛ هدف فعلی از نوع استلزام یا سور عمومی نیست.`,
        `intro failed on goal ${formatExpr(target)}`
      );
    }
  }
  return { hypotheses: hyps, target };
}

function handleRewrite(goal: Goal, rest: string, line: number): Goal[] {
  const match = /^\[([\s\S]+)\](?:\s+at\s+([A-Za-z_][A-Za-z0-9_']*))?$/.exec(rest.trim());
  if (!match) {
    throw new TacticError(line, "ساختار دستور rw باید به‌شکل rw [rule] باشد.");
  }

  const rawRules = match[1].split(",").map((s) => s.trim()).filter(Boolean);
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
    const rule = resolveRewriteRule(ruleExpr, hyps, reverse);
    if (!rule) {
      throw new TacticError(
        line,
        `قانون یا فرض تساوی «${ruleText}» شناخته نشد.`,
        `unknown rewrite rule ${ruleText}`
      );
    }

    if (atHypName) {
      const idx = hyps.findIndex((h) => h.name === atHypName);
      if (idx === -1) {
        throw new TacticError(line, `فرض «${atHypName}» در محیط اثبات یافت نشد.`);
      }
      const res = rewriteFirst(hyps[idx].type, rule);
      if (!res.changed) {
        throw new TacticError(line, `الگوی بازنویسی «${rawRule}» در فرض «${atHypName}» پیدا نشد.`);
      }
      hyps = hyps.map((h, i) => (i === idx ? { ...h, type: res.result } : h));
    } else {
      const res = rewriteFirst(target, rule);
      if (!res.changed) {
        throw new TacticError(
          line,
          `الگوی بازنویسی «${rawRule}» در هدف فعلی یافت نشد.`,
          `pattern ${formatExpr(rule.lhs)} not found in ${formatExpr(target)}`
        );
      }
      target = res.result;
    }
  }

  // Real Lean 4 rw automatically closes a reflexive equality goal.
  if (!atHypName && target.kind === "binop" && target.op === "=" && defEqual(target.left, target.right)) {
    return [];
  }

  return [{ hypotheses: hyps, target }];
}

function handleApply(goal: Goal, termStr: string, line: number): Goal[] {
  const term = parseExpr(termStr, line);
  const type = inferTermType(term, goal.hypotheses);
  if (!type) {
    throw new TacticError(line, `شناسه یا عبارت «${termStr}» در محیط اثبات یافت نشد.`);
  }

  const premises: Expr[] = [];
  let cur: Expr = type;
  while (cur.kind === "binop" && cur.op === "→") {
    if (defEqual(cur, goal.target)) break;
    premises.push(cur.left);
    cur = cur.right;
  }

  if (!defEqual(cur, goal.target)) {
    throw new TacticError(
      line,
      `نتیجهٔ «${termStr}» با هدف فعلی تطابق ندارد.`,
      `apply mismatch: expected ${formatExpr(goal.target)}`
    );
  }

  return premises.map((p) => ({ hypotheses: goal.hypotheses, target: p }));
}

function handleCases(goal: Goal, rest: string, line: number): Goal[] {
  const orMatch = /^([A-Za-z_][A-Za-z0-9_']*)\s+with\s+([A-Za-z_][A-Za-z0-9_']*)\s*\|\s*([A-Za-z_][A-Za-z0-9_']*)$/.exec(rest.trim());
  if (orMatch) {
    const hyp = goal.hypotheses.find((h) => h.name === orMatch[1]);
    if (!hyp) throw new TacticError(line, `فرض «${orMatch[1]}» در محیط اثبات یافت نشد.`);
    if (hyp.type.kind !== "binop" || hyp.type.op !== "∨") {
      throw new TacticError(line, `فرض «${orMatch[1]}» از نوع فصل (∨) نیست.`);
    }
    const withoutOld = goal.hypotheses.filter((h) => h.name !== orMatch[1]);
    return [
      { hypotheses: addOrReplaceHyp(withoutOld, { name: orMatch[2], type: hyp.type.left }), target: goal.target },
      { hypotheses: addOrReplaceHyp(withoutOld, { name: orMatch[3], type: hyp.type.right }), target: goal.target },
    ];
  }

  const rcasesMatch = /^([A-Za-z_][A-Za-z0-9_']*)\s+with\s+[⟨<]\s*([A-Za-z_][A-Za-z0-9_']*)\s*,\s*([A-Za-z_][A-Za-z0-9_']*)\s*[⟩>]$/.exec(rest.trim());
  const hypName = rcasesMatch ? rcasesMatch[1] : rest.trim();
  const hyp = goal.hypotheses.find((h) => h.name === hypName);

  if (!hyp) {
    throw new TacticError(line, `فرض «${hypName}» در محیط اثبات یافت نشد.`);
  }
  if (hyp.type.kind !== "binop" || hyp.type.op !== "∧") {
    throw new TacticError(line, `فرض «${hypName}» از نوع عطف (∧) نیست.`);
  }

  const leftName = rcasesMatch ? rcasesMatch[2] : `${hypName}_left`;
  const rightName = rcasesMatch ? rcasesMatch[3] : `${hypName}_right`;
  const withoutOld = goal.hypotheses.filter((h) => h.name !== hypName);
  const nextHyps = addOrReplaceHyp(
    addOrReplaceHyp(withoutOld, { name: leftName, type: hyp.type.left }),
    { name: rightName, type: hyp.type.right }
  );

  return [{ hypotheses: nextHyps, target: goal.target }];
}

function applySingleTactic(goal: Goal, tactic: TacticLine): Goal[] {
  const text = tactic.text.trim();
  const { line } = tactic;

  if (/^(sorry|admit)\b/.test(text)) {
    throw new TacticError(
      line,
      "استفاده از sorry یا admit مجاز نیست؛ باید اثبات را به‌طور کامل بنویسید."
    );
  }

  if (text === "rfl") {
    if (goal.target.kind === "binop" && goal.target.op === "=" && defEqual(goal.target.left, goal.target.right)) {
      return [];
    }
    throw new TacticError(
      line,
      "دو طرف تساوی از نظر تعریفی برابر نیستند؛ rfl نتوانست هدف را ببندد.",
      `rfl failed on ${formatExpr(goal.target)}`
    );
  }

  if (text === "assumption") {
    const matched = goal.hypotheses.some((h) => defEqual(h.type, goal.target));
    if (matched) return [];
    throw new TacticError(line, "هیچ فرضی در محیط اثبات دقیقاً با هدف فعلی یکسان نیست.");
  }

  if (text === "symm") {
    if (goal.target.kind === "binop" && goal.target.op === "=") {
      return [{
        hypotheses: goal.hypotheses,
        target: { kind: "binop", op: "=", left: goal.target.right, right: goal.target.left },
      }];
    }
    throw new TacticError(line, "دستور symm فقط روی هدف‌های تساوی (=) قابل اجراست.");
  }

  if (text === "constructor") {
    if (goal.target.kind === "binop" && goal.target.op === "∧") {
      return [
        { hypotheses: goal.hypotheses, target: goal.target.left },
        { hypotheses: goal.hypotheses, target: goal.target.right },
      ];
    }
    throw new TacticError(line, "دستور constructor فقط روی هدف‌های عطف (∧) قابل اجراست.");
  }

  if (text === "left" || text === "right") {
    if (goal.target.kind === "binop" && goal.target.op === "∨") {
      return [{
        hypotheses: goal.hypotheses,
        target: text === "left" ? goal.target.left : goal.target.right,
      }];
    }
    throw new TacticError(line, `دستور ${text} فقط روی هدف‌های فصل (∨) قابل اجراست.`);
  }

  if (text === "simp") {
    const simplified = simplifyExpr(goal.target, SIMP_RULES);
    if (simplified.kind === "binop" && simplified.op === "=" && defEqual(simplified.left, simplified.right)) {
      return [];
    }
    if (goal.hypotheses.some((h) => defEqual(h.type, simplified))) {
      return [];
    }
    return [{ hypotheses: goal.hypotheses, target: simplified }];
  }

  if (text === "intros") {
    return [handleIntro(goal, "", line, true)];
  }
  if (/^intro\b/.test(text)) {
    return [handleIntro(goal, text.slice(5), line, false)];
  }
  if (/^exact\b/.test(text)) {
    const termStr = text.slice(5).trim();
    if (!termStr) throw new TacticError(line, "پس از exact باید یک عبارت معتبر بنویسید.");
    const term = parseExpr(termStr, line);
    const inferred = inferTermType(term, goal.hypotheses, goal.target);
    if (!inferred) {
      throw new TacticError(line, `شناسه یا عبارت «${termStr}» نامعتبر یا تعریف‌نشده است.`);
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
  if (/^apply\b/.test(text)) {
    const termStr = text.slice(5).trim();
    if (!termStr) throw new TacticError(line, "پس از apply باید نام فرض یا گزاره را بنویسید.");
    return handleApply(goal, termStr, line);
  }
  if (/^rw\b/.test(text)) {
    return handleRewrite(goal, text.slice(2), line);
  }
  if (/^(rcases|cases)\b/.test(text)) {
    const rest = text.replace(/^(rcases|cases)\s+/, "");
    return handleCases(goal, rest, line);
  }

  throw new TacticError(line, `تاکتیک «${text.split(/\s+/)[0]}» شناخته نشد یا پشتیبانی نمی‌شود.`);
}

export function evaluateTactics(
  initialGoal: Goal,
  tactics: readonly TacticLine[]
): { readonly goals: Goal[]; readonly error?: ProofError } {
  let goals: Goal[] = [initialGoal];

  for (const tactic of tactics) {
    if (goals.length === 0) {
      return {
        goals,
        error: {
          line: tactic.line,
          messageFa: "اثبات پیش از این خط کامل شده است؛ دستور اضافی را حذف کنید.",
        },
      };
    }

    const [current, ...rest] = goals;
    try {
      const replacement = applySingleTactic(current, tactic);
      goals = [...replacement, ...rest];
    } catch (err) {
      if (err instanceof TacticError) {
        return {
          goals,
          error: { line: err.line, messageFa: err.message, detailEn: err.detailEn },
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
