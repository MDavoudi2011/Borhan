import type { Expr, Hypothesis, ParsedProof, TacticLine, TheoremHeader } from "@/engine/lean-checker/ast";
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

const MULTI_CHAR_SYMS = [":=", "->", "<-", "/\\", "\\/"] as const;
const SINGLE_CHAR_SYMS = new Set([
  "→", "←", "∀", "∧", "∨", "¬", "~", "=", "+", "*", ":", ",", "(", ")", "[", "]", "⟨", "⟩",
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
    return this.parseForall();
  }

  private parseForall(): Expr {
    if (!this.matchSym("∀")) return this.parseImp();
    const groups: { names: string[]; type: Expr }[] = [];
    while (this.peek().kind !== "eof" && !(this.peek().kind === "sym" && this.peek().value === ",")) {
      if (this.matchSym("(")) {
        const names: string[] = [];
        while (this.peek().kind === "ident") names.push(this.consume().value);
        this.expectSym(":");
        const type = this.parseImp();
        this.expectSym(")");
        groups.push({ names, type });
      } else {
        const names: string[] = [];
        while (this.peek().kind === "ident") names.push(this.consume().value);
        if (names.length === 0) break;
        const type: Expr = this.matchSym(":") ? this.parseImp() : { kind: "var", name: "Nat" };
        groups.push({ names, type });
      }
    }
    this.expectSym(",");
    let body = this.parseForall();
    for (let g = groups.length - 1; g >= 0; g--) {
      for (let n = groups[g].names.length - 1; n >= 0; n--) {
        body = { kind: "forall", binder: groups[g].names[n], binderType: groups[g].type, body };
      }
    }
    return body;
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
    return left;
  }

  private parseAdd(): Expr {
    let left = this.parseMul();
    while (this.matchSym("+")) {
      left = { kind: "binop", op: "+", left, right: this.parseMul() };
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
    return t.kind === "ident" || t.kind === "nat" || (t.kind === "sym" && t.value === "(");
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
      const first = this.parseExpr();
      this.expectSym(",");
      const second = this.parseExpr();
      this.expectSym("⟩");
      return {
        kind: "app",
        fn: { kind: "app", fn: { kind: "var", name: "And.intro" }, arg: first },
        arg: second,
      };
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

function stripLineComment(line: string): string {
  const idx = line.indexOf("--");
  return idx === -1 ? line : line.slice(0, idx);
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
  if (kw.kind !== "ident" || !["theorem", "lemma", "example"].includes(kw.value)) {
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
  while (peek().kind === "sym" && peek().value === "(") {
    consume();
    const names: string[] = [];
    while (peek().kind === "ident") names.push(consume().value);
    if (names.length === 0) throw new ParseError("نام متغیر در پرانتز خالی است.", 1);
    if (!(peek().kind === "sym" && peek().value === ":")) {
      throw new ParseError("علامت «:» در تعریف پارامتر یافت نشد.", 1);
    }
    consume();
    let depth = 0;
    const typeTokens: Token[] = [];
    while (peek().kind !== "eof") {
      if (peek().kind === "sym" && peek().value === "(") depth++;
      if (peek().kind === "sym" && peek().value === ")") {
        if (depth === 0) break;
        depth--;
      }
      typeTokens.push(consume());
    }
    if (!(peek().kind === "sym" && peek().value === ")")) {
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

  return { kind, name, params, target, statementType: buildStatementType(params, target) };
}

export function parseLeanProof(code: string): ParsedProof {
  const normalized = normalizeLeanUnicode(code.replace(/\r\n/g, "\n"));
  const rawLines = normalized.split("\n");
  const stripped = rawLines.map(stripLineComment);
  const full = stripped.join("\n");
  const byMatch = /:=[ \t]*\bby\b/.exec(full);

  if (!byMatch || byMatch.index === undefined) {
    throw new ParseError("ساختار «:= by» برای شروع بلوک تاکتیک‌ها یافت نشد.", 1);
  }

  const headerPart = full.slice(0, byMatch.index).trim();
  const header = parseHeaderText(headerPart);

  const afterByIndex = byMatch.index + byMatch[0].length;
  const linesBeforeAfter = full.slice(0, afterByIndex).split("\n");
  const byLineNumber = linesBeforeAfter.length;
  const remainder = full.slice(afterByIndex);
  const remainderLines = remainder.split("\n");

  const tactics: TacticLine[] = [];
  remainderLines.forEach((rawLine, idx) => {
    const cleaned = rawLine.replace(/^\s*·\s*/, "").trim();
    if (!cleaned) return;
    const parts = cleaned.split(";").map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      tactics.push({ line: byLineNumber + idx, text: part });
    }
  });

  return { header, tactics };
}
