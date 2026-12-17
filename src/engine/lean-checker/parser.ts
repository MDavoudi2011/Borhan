import type {
  Expr,
  Hypothesis,
  InductionSuccBranch,
  InductionZeroBranch,
  ParsedProof,
  TacticNode,
  TheoremHeader,
} from "@/engine/lean-checker/ast";
import { freeVars } from "@/engine/lean-checker/expr";
import { normalizeLeanUnicode } from "@/engine/lean-unicode";

type TokenKind = "ident" | "nat" | "sym" | "eof";

interface Token {
  readonly kind: TokenKind;
  readonly value: string;
}

export class ParseError extends Error {
  readonly line: number;
  constructor(message: string, line = 1) {
    super(message);
    this.line = line;
  }
}

const THREE_CHAR_SYMS = ["<->"] as const;
const MULTI_CHAR_SYMS = [":=", "->", "<-", "/\\", "\\/", "/=", "<=", ">="] as const;
const SINGLE_CHAR_SYMS = new Set([
  "→",
  "←",
  "↔",
  "∀",
  "∃",
  "∧",
  "∨",
  "¬",
  "~",
  "=",
  "≠",
  "≤",
  "≥",
  "<",
  ">",
  "+",
  "-",
  "*",
  ":",
  ",",
  "(",
  ")",
  "{",
  "}",
  "[",
  "]",
  "⟨",
  "⟩",
]);

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === "-" && input[i + 1] === "-") {
      while (i < input.length && input[i] !== "\n") i++;
      continue;
    }
    const three = input.slice(i, i + 3);
    if ((THREE_CHAR_SYMS as readonly string[]).includes(three)) {
      tokens.push({ kind: "sym", value: three });
      i += 3;
      continue;
    }
    const two = input.slice(i, i + 2);
    if ((MULTI_CHAR_SYMS as readonly string[]).includes(two)) {
      tokens.push({ kind: "sym", value: two });
      i += 2;
      continue;
    }
    if (SINGLE_CHAR_SYMS.has(ch)) {
      tokens.push({ kind: "sym", value: ch });
      i++;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < input.length && /[0-9]/.test(input[j])) j++;
      tokens.push({ kind: "nat", value: input.slice(i, j) });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < input.length && /[A-Za-z0-9_'.]/.test(input[j])) j++;
      const word = input.slice(i, j);
      if (word === "forall") tokens.push({ kind: "sym", value: "∀" });
      else if (word === "exists") tokens.push({ kind: "sym", value: "∃" });
      else tokens.push({ kind: "ident", value: word });
      i = j;
      continue;
    }
    throw new ParseError(`کاراکتر نامعتبر «${ch}» در عبارت`);
  }
  tokens.push({ kind: "eof", value: "" });
  return tokens;
}

class ExprParser {
  private pos = 0;
  constructor(private readonly tokens: readonly Token[]) {}

  peek(): Token {
    return this.tokens[this.pos] ?? { kind: "eof", value: "" };
  }

  consume(): Token {
    const t = this.peek();
    if (this.pos < this.tokens.length - 1) this.pos++;
    return t;
  }

  matchSym(...syms: string[]): boolean {
    const t = this.peek();
    if (t.kind === "sym" && syms.includes(t.value)) {
      this.consume();
      return true;
    }
    return false;
  }

  expectSym(sym: string): void {
    if (!this.matchSym(sym)) {
      throw new ParseError(`انتظار نماد «${sym}» وجود داشت.`);
    }
  }

  parseExpr(): Expr {
    return this.parseQuantifier();
  }

  private parseQuantifier(): Expr {
    const isForall = this.matchSym("∀");
    const isExists = !isForall && this.matchSym("∃");
    if (!isForall && !isExists) return this.parseIff();

    const kind = isForall ? "forall" : "exists";
    const groups: { names: string[]; type: Expr }[] = [];
    while (
      this.peek().kind !== "eof" &&
      !(this.peek().kind === "sym" && this.peek().value === ",")
    ) {
      if (this.matchSym("(")) {
        const names: string[] = [];
        while (this.peek().kind === "ident") names.push(this.consume().value);
        this.expectSym(":");
        const type = this.parseIff();
        this.expectSym(")");
        groups.push({ names, type });
      } else {
        const names: string[] = [];
        while (this.peek().kind === "ident") names.push(this.consume().value);
        if (names.length === 0) break;
        const type: Expr = this.matchSym(":")
          ? this.parseIff()
          : { kind: "var", name: "Nat" };
        groups.push({ names, type });
      }
    }
    this.expectSym(",");
    let body = this.parseQuantifier();
    for (let g = groups.length - 1; g >= 0; g--) {
      for (let n = groups[g].names.length - 1; n >= 0; n--) {
        body = {
          kind,
          binder: groups[g].names[n],
          binderType: groups[g].type,
          body,
        };
      }
    }
    return body;
  }

  private parseIff(): Expr {
    const left = this.parseImp();
    if (this.matchSym("↔", "<->")) {
      return { kind: "binop", op: "↔", left, right: this.parseIff() };
    }
    return left;
  }

  private parseImp(): Expr {
    const left = this.parseOr();
    if (this.matchSym("→", "->")) {
      return { kind: "binop", op: "→", left, right: this.parseImp() };
    }
    return left;
  }

  private parseOr(): Expr {
    const left = this.parseAnd();
    if (this.matchSym("∨", "\\/")) {
      return { kind: "binop", op: "∨", left, right: this.parseOr() };
    }
    return left;
  }

  private parseAnd(): Expr {
    const left = this.parseEq();
    if (this.matchSym("∧", "/\\")) {
      return { kind: "binop", op: "∧", left, right: this.parseAnd() };
    }
    return left;
  }

  private parseEq(): Expr {
    const left = this.parseAdd();
    if (this.matchSym("=")) {
      return { kind: "binop", op: "=", left, right: this.parseAdd() };
    }
    if (this.matchSym("≠", "/=")) {
      return { kind: "binop", op: "≠", left, right: this.parseAdd() };
    }
    if (this.matchSym("≤", "<=")) {
      return { kind: "binop", op: "≤", left, right: this.parseAdd() };
    }
    if (this.matchSym("≥", ">=")) {
      return { kind: "binop", op: "≥", left, right: this.parseAdd() };
    }
    if (this.matchSym("<")) {
      return { kind: "binop", op: "<", left, right: this.parseAdd() };
    }
    if (this.matchSym(">")) {
      return { kind: "binop", op: ">", left, right: this.parseAdd() };
    }
    return left;
  }

  private parseAdd(): Expr {
    let left = this.parseMul();
    while (true) {
      if (this.matchSym("+")) {
        left = { kind: "binop", op: "+", left, right: this.parseMul() };
      } else if (this.matchSym("-")) {
        left = { kind: "binop", op: "-", left, right: this.parseMul() };
      } else {
        break;
      }
    }
    return left;
  }

  private parseMul(): Expr {
    let left = this.parseUnary();
    while (this.matchSym("*")) {
      left = { kind: "binop", op: "*", left, right: this.parseUnary() };
    }
    return left;
  }

  private parseUnary(): Expr {
    if (this.matchSym("¬", "~")) {
      return { kind: "not", body: this.parseUnary() };
    }
    return this.parseApp();
  }

  private canStartAtom(): boolean {
    const t = this.peek();
    return (
      t.kind === "ident" ||
      t.kind === "nat" ||
      (t.kind === "sym" && (t.value === "(" || t.value === "⟨"))
    );
  }

  private parseApp(): Expr {
    let expr = this.parseAtom();
    while (this.canStartAtom()) {
      expr = { kind: "app", fn: expr, arg: this.parseAtom() };
    }
    return expr;
  }

  private parseAtom(): Expr {
    const t = this.peek();
    if (t.kind === "nat") {
      this.consume();
      return { kind: "nat", value: Number(t.value) };
    }
    if (t.kind === "ident") {
      this.consume();
      return { kind: "var", name: t.value };
    }
    if (this.matchSym("(")) {
      const inner = this.parseExpr();
      this.expectSym(")");
      return inner;
    }
    if (this.matchSym("⟨")) {
      const elements: Expr[] = [this.parseExpr()];
      while (this.matchSym(",")) {
        elements.push(this.parseExpr());
      }
      this.expectSym("⟩");
      if (elements.length < 2) {
        throw new ParseError("ساختار ⟨...⟩ دست‌کم به دو عضو نیاز دارد.");
      }
      let acc = elements[elements.length - 1];
      for (let i = elements.length - 2; i >= 0; i--) {
        acc = {
          kind: "app",
          fn: {
            kind: "app",
            fn: { kind: "var", name: "And.intro" },
            arg: elements[i],
          },
          arg: acc,
        };
      }
      return acc;
    }
    throw new ParseError("عبارت ناقص یا نامعتبر است.");
  }

  expectEof(): void {
    if (this.peek().kind !== "eof") {
      throw new ParseError(`بخش اضافه «${this.peek().value}» در عبارت.`);
    }
  }
}

export function parseExpr(input: string, line = 1): Expr {
  try {
    const parser = new ExprParser(tokenize(input));
    const expr = parser.parseExpr();
    parser.expectEof();
    return expr;
  } catch (err) {
    if (err instanceof ParseError) throw new ParseError(err.message, line);
    throw new ParseError("ساختار عبارت نامعتبر است.", line);
  }
}

function stripCommentsPreservingLines(source: string): string {
  let out = "";
  let i = 0;
  let blockDepth = 0;
  while (i < source.length) {
    if (blockDepth > 0) {
      if (source[i] === "/" && source[i + 1] === "-") {
        blockDepth++;
        i += 2;
      } else if (source[i] === "-" && source[i + 1] === "/") {
        blockDepth--;
        i += 2;
      } else {
        if (source[i] === "\n") out += "\n";
        i++;
      }
      continue;
    }

    if (source[i] === "/" && source[i + 1] === "-") {
      blockDepth = 1;
      i += 2;
      continue;
    }

    if (source[i] === "-" && source[i + 1] === "-") {
      while (i < source.length && source[i] !== "\n") i++;
      continue;
    }

    out += source[i];
    i++;
  }
  return out;
}

function buildStatementType(params: readonly Hypothesis[], target: Expr): Expr {
  let acc = target;
  for (let i = params.length - 1; i >= 0; i--) {
    const p = params[i];
    if (freeVars(acc).has(p.name)) {
      acc = { kind: "forall", binder: p.name, binderType: p.type, body: acc };
    } else {
      acc = { kind: "binop", op: "→", left: p.type, right: acc };
    }
  }
  return acc;
}

function parseHeaderText(headerText: string): TheoremHeader {
  const tokens = tokenize(headerText);
  let pos = 0;
  const peek = () => tokens[pos] ?? { kind: "eof" as const, value: "" };
  const consume = () => {
    const t = peek();
    if (pos < tokens.length - 1) pos++;
    return t;
  };

  const kw = consume();
  if (
    kw.kind !== "ident" ||
    !["theorem", "lemma", "example"].includes(kw.value)
  ) {
    throw new ParseError("کد باید با theorem یا example آغاز شود.", 1);
  }
  const kind = kw.value as TheoremHeader["kind"];
  let name = "example";
  if (kind !== "example") {
    const nameTok = consume();
    if (nameTok.kind !== "ident") {
      throw new ParseError("نام قضیه پس از theorem مشخص نشده است.", 1);
    }
    name = nameTok.value;
  }

  const params: Hypothesis[] = [];
  const binderClose: Record<string, string> = {
    "(": ")",
    "{": "}",
    "[": "]",
  };
  while (
    peek().kind === "sym" &&
    (peek().value === "(" || peek().value === "{" || peek().value === "[")
  ) {
    const openSym = consume().value;
    const closeSym = binderClose[openSym];
    const names: string[] = [];
    while (peek().kind === "ident") names.push(consume().value);
    if (openSym === "[" && names.length === 0) {
      // Skip anonymous instance binder `[Type]` cleanly
      let depth = 0;
      while (peek().kind !== "eof") {
        if (peek().kind === "sym" && peek().value === "[") depth++;
        if (peek().kind === "sym" && peek().value === "]") {
          if (depth === 0) break;
          depth--;
        }
        consume();
      }
      if (!(peek().kind === "sym" && peek().value === "]")) {
        throw new ParseError("کروشهٔ تعریف پارامتر بسته نشده است.", 1);
      }
      consume();
      continue;
    }
    if (names.length === 0) {
      throw new ParseError("نام متغیر در پرانتز خالی است.", 1);
    }
    if (!(peek().kind === "sym" && peek().value === ":")) {
      throw new ParseError("علامت «:» در تعریف پارامتر یافت نشد.", 1);
    }
    consume();
    let depth = 0;
    const typeTokens: Token[] = [];
    while (peek().kind !== "eof") {
      if (peek().kind === "sym" && peek().value === openSym) depth++;
      if (peek().kind === "sym" && peek().value === closeSym) {
        if (depth === 0) break;
        depth--;
      }
      typeTokens.push(consume());
    }
    if (!(peek().kind === "sym" && peek().value === closeSym)) {
      throw new ParseError("پرانتز تعریف پارامتر بسته نشده است.", 1);
    }
    consume();
    typeTokens.push({ kind: "eof", value: "" });
    const typeParser = new ExprParser(typeTokens);
    const typeExpr = typeParser.parseExpr();
    typeParser.expectEof();
    for (const paramName of names) params.push({ name: paramName, type: typeExpr });
  }

  if (!(peek().kind === "sym" && peek().value === ":")) {
    throw new ParseError("علامت «:» پیش از گزارهٔ قضیه یافت نشد.", 1);
  }
  consume();

  const targetTokens = tokens.slice(pos);
  const targetParser = new ExprParser(targetTokens);
  const target = targetParser.parseExpr();
  targetParser.expectEof();

  return {
    kind,
    name,
    params,
    target,
    statementType: buildStatementType(params, target),
  };
}

interface RawTacticLine {
  readonly line: number;
  readonly indent: number;
  readonly bulletIndent: number | null;
  readonly text: string;
}

function splitTopLevelSemicolons(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(" || ch === "[" || ch === "⟨") depth++;
    else if (ch === ")" || ch === "]" || ch === "⟩") depth = Math.max(0, depth - 1);
    if (ch === ";" && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function parseSimpleLine(line: number, text: string): TacticNode[] {
  return splitTopLevelSemicolons(text).map((part) => ({
    kind: "simple" as const,
    line,
    text: part,
  }));
}

function parseInlineInductionBranches(
  inlineText: string,
  line: number
): {
  zeroBranch: InductionZeroBranch | null;
  succBranch: InductionSuccBranch | null;
} {
  let zeroBranch: InductionZeroBranch | null = null;
  let succBranch: InductionSuccBranch | null = null;

  const chunks = inlineText
    .split(/\|/)
    .map((c) => c.trim())
    .filter(Boolean);

  for (const chunk of chunks) {
    const zeroMatch = /^zero\s*=>\s*([\s\S]*)$/.exec(chunk);
    if (zeroMatch) {
      zeroBranch = {
        line,
        body: zeroMatch[1].trim() ? parseSimpleLine(line, zeroMatch[1].trim()) : [],
      };
      continue;
    }
    const succMatch =
      /^succ\s+([A-Za-z_][A-Za-z0-9_']*)(?:\s+([A-Za-z_][A-Za-z0-9_']*))?\s*=>\s*([\s\S]*)$/.exec(
        chunk
      );
    if (succMatch) {
      succBranch = {
        line,
        varName: succMatch[1],
        ihName: succMatch[2] ?? "ih",
        body: succMatch[3].trim() ? parseSimpleLine(line, succMatch[3].trim()) : [],
      };
      continue;
    }
    throw new ParseError(
      "شاخه‌های induction باید به‌شکل «| zero => ...» و «| succ k ih => ...» باشند.",
      line
    );
  }

  return { zeroBranch, succBranch };
}

function parseTacticNodes(lines: readonly RawTacticLine[]): TacticNode[] {
  const nodes: TacticNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const cur = lines[i];

    // 0. Focus bullet `· <tactic>`
    if (cur.bulletIndent !== null) {
      const bulletCol = cur.bulletIndent;
      const inlineBody = cur.text.trim();
      i++;

      const subLines: RawTacticLine[] = [];
      while (i < lines.length) {
        const next = lines[i];
        if (next.bulletIndent !== null && next.bulletIndent <= bulletCol) break;
        if (next.indent <= bulletCol) break;
        subLines.push(next);
        i++;
      }

      const body: TacticNode[] = [
        ...(inlineBody ? parseSimpleLine(cur.line, inlineBody) : []),
        ...parseTacticNodes(subLines),
      ];

      nodes.push({
        kind: "focus",
        line: cur.line,
        body,
      });
      continue;
    }

    // 1. `induction n with ...`
    const indWithMatch =
      /^induction\s+([A-Za-z_][A-Za-z0-9_']*)\s+with(?:\s+([\s\S]+))?$/.exec(
        cur.text
      );
    if (indWithMatch) {
      const targetVar = indWithMatch[1];
      const inlineRest = indWithMatch[2]?.trim() ?? "";

      if (inlineRest) {
        const { zeroBranch, succBranch } = parseInlineInductionBranches(
          inlineRest,
          cur.line
        );
        nodes.push({
          kind: "induction",
          line: cur.line,
          targetVar,
          zeroBranch,
          succBranch,
        });
        i++;
        continue;
      }

      let zeroBranch: InductionZeroBranch | null = null;
      let succBranch: InductionSuccBranch | null = null;
      i++;

      while (i < lines.length) {
        const branchLine = lines[i];
        if (!branchLine.text.startsWith("|")) break;

        const branchIndent = branchLine.indent;
        const headerText = branchLine.text.slice(1).trim();
        const zeroMatch = /^zero\s*=>\s*([\s\S]*)$/.exec(headerText);
        const succMatch =
          /^succ\s+([A-Za-z_][A-Za-z0-9_']*)(?:\s+([A-Za-z_][A-Za-z0-9_']*))?\s*=>\s*([\s\S]*)$/.exec(
            headerText
          );

        if (!zeroMatch && !succMatch) {
          throw new ParseError(
            "شاخهٔ induction باید به‌شکل «| zero =>» یا «| succ k ih =>» باشد.",
            branchLine.line
          );
        }

        const inlineBody = (zeroMatch ? zeroMatch[1] : succMatch![3]).trim();
        i++;

        const subLines: RawTacticLine[] = [];
        while (i < lines.length) {
          const next = lines[i];
          if (next.text.startsWith("|") && next.indent <= branchIndent) break;
          if (next.indent <= branchIndent) break;
          subLines.push(next);
          i++;
        }

        const body: TacticNode[] = [
          ...(inlineBody ? parseSimpleLine(branchLine.line, inlineBody) : []),
          ...parseTacticNodes(subLines),
        ];

        if (zeroMatch) {
          zeroBranch = { line: branchLine.line, body };
        } else if (succMatch) {
          succBranch = {
            line: branchLine.line,
            varName: succMatch[1],
            ihName: succMatch[2] ?? "ih",
            body,
          };
        }
      }

      nodes.push({
        kind: "induction",
        line: cur.line,
        targetVar,
        zeroBranch,
        succBranch,
      });
      continue;
    }

    // 2. Bare `induction n` (without `with`)
    const bareIndMatch = /^induction\s+([A-Za-z_][A-Za-z0-9_']*)$/.exec(
      cur.text
    );
    if (bareIndMatch) {
      nodes.push({
        kind: "induction",
        line: cur.line,
        targetVar: bareIndMatch[1],
        zeroBranch: null,
        succBranch: null,
      });
      i++;
      continue;
    }

    // 3. `have h : T := by ...`
    const haveByMatch =
      /^have\s+([A-Za-z_][A-Za-z0-9_']*)\s*:\s*([\s\S]+?)\s*:=\s*by(?:\s+([\s\S]+))?$/.exec(
        cur.text
      );
    if (haveByMatch) {
      const name = haveByMatch[1];
      const typeText = haveByMatch[2].trim();
      const inlineBody = haveByMatch[3]?.trim() ?? "";
      const haveIndent = cur.indent;
      i++;

      const subLines: RawTacticLine[] = [];
      while (i < lines.length && lines[i].indent > haveIndent) {
        subLines.push(lines[i]);
        i++;
      }

      const body: TacticNode[] = [
        ...(inlineBody ? parseSimpleLine(cur.line, inlineBody) : []),
        ...parseTacticNodes(subLines),
      ];

      nodes.push({
        kind: "have-by",
        line: cur.line,
        name,
        typeText,
        body,
      });
      continue;
    }

    // 4. Ordinary single-line or semicolon-chained tactics
    nodes.push(...parseSimpleLine(cur.line, cur.text));
    i++;
  }

  return nodes;
}

export function parseLeanProof(code: string): ParsedProof {
  const normalized = normalizeLeanUnicode(code.replace(/\r\n/g, "\n"));
  const full = stripCommentsPreservingLines(normalized);
  const byMatch = /:=[ \t\n]*\bby\b/.exec(full);

  if (!byMatch || byMatch.index === undefined) {
    throw new ParseError(
      "ساختار «:= by» برای شروع بلوک تاکتیک‌ها یافت نشد.",
      1
    );
  }

  const headerPart = full.slice(0, byMatch.index).trim();
  const header = parseHeaderText(headerPart);

  const afterByIndex = byMatch.index + byMatch[0].length;
  const linesBeforeAfter = full.slice(0, afterByIndex).split("\n");
  const byLineNumber = linesBeforeAfter.length;
  const remainder = full.slice(afterByIndex);
  const remainderLines = remainder.split("\n");

  const rawTacticLines: RawTacticLine[] = [];
  remainderLines.forEach((rawLine, idx) => {
    const expanded = rawLine.replace(/\t/g, "  ");
    const indentMatch = /^(\s*)(?:(·)\s*)?(.*)$/.exec(expanded);
    if (!indentMatch) return;
    const leadingSpaces = indentMatch[1].length;
    const hasBullet = Boolean(indentMatch[2]);
    const text = indentMatch[3].trim();
    if (!text) return;
    rawTacticLines.push({
      line: byLineNumber + idx,
      indent: hasBullet ? leadingSpaces + 2 : leadingSpaces,
      bulletIndent: hasBullet ? leadingSpaces : null,
      text,
    });
  });

  return {
    header,
    tactics: parseTacticNodes(rawTacticLines),
  };
}
