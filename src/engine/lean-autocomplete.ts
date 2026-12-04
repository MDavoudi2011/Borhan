export type CompletionKind = "tactic" | "lemma" | "hyp" | "symbol";

export interface AutocompleteItem {
  readonly id: string;
  readonly label: string;
  readonly insertText: string;
  /** Offset from the end of `insertText` to place the cursor (e.g. -1 lands inside `rw [|]`). */
  readonly cursorBack?: number;
  readonly kind: CompletionKind;
  readonly detail: string;
}

export interface AutocompleteResult {
  readonly replaceStart: number;
  readonly replaceEnd: number;
  readonly items: readonly AutocompleteItem[];
}

const TACTIC_ITEMS: readonly AutocompleteItem[] = [
  { id: "tac-rfl", label: "rfl", insertText: "rfl", kind: "tactic", detail: "تساوی بازتابی" },
  { id: "tac-rw", label: "rw […]", insertText: "rw []", cursorBack: 1, kind: "tactic", detail: "بازنویسی با فرض یا لم" },
  { id: "tac-intro", label: "intro", insertText: "intro ", kind: "tactic", detail: "معرفی متغیر یا فرض" },
  { id: "tac-intros", label: "intros", insertText: "intros ", kind: "tactic", detail: "معرفی چند فرض" },
  { id: "tac-exact", label: "exact", insertText: "exact ", kind: "tactic", detail: "بستن دقیق هدف" },
  { id: "tac-apply", label: "apply", insertText: "apply ", kind: "tactic", detail: "اعمال فرض یا لم" },
  { id: "tac-assumption", label: "assumption", insertText: "assumption", kind: "tactic", detail: "تطبیق با یکی از فرضیات" },
  { id: "tac-symm", label: "symm", insertText: "symm", kind: "tactic", detail: "قرینه کردن تساوی" },
  { id: "tac-constructor", label: "constructor", insertText: "constructor", kind: "tactic", detail: "ساختن ترکیب منطقی" },
  { id: "tac-rcases", label: "rcases", insertText: "rcases ", kind: "tactic", detail: "شکستن فرض ترکیبی" },
  { id: "tac-cases", label: "cases", insertText: "cases ", kind: "tactic", detail: "تحلیل حالت‌ها" },
  { id: "tac-induction", label: "induction", insertText: "induction ", kind: "tactic", detail: "استقرای ریاضی روی Nat" },
  { id: "tac-left", label: "left", insertText: "left", kind: "tactic", detail: "انتخاب شاخهٔ چپ ∨" },
  { id: "tac-right", label: "right", insertText: "right", kind: "tactic", detail: "انتخاب شاخهٔ راست ∨" },
  { id: "tac-use", label: "use", insertText: "use ", kind: "tactic", detail: "ارائهٔ شاهد برای ∃" },
  { id: "tac-exfalso", label: "exfalso", insertText: "exfalso", kind: "tactic", detail: "تبدیل هدف به False" },
  { id: "tac-contradiction", label: "contradiction", insertText: "contradiction", kind: "tactic", detail: "بستن هدف با تناقض" },
  { id: "tac-simp", label: "simp", insertText: "simp", kind: "tactic", detail: "ساده‌سازی خودکار" },
  { id: "tac-have", label: "have", insertText: "have ", kind: "tactic", detail: "تعریف لم میانی" },
  { id: "tac-show", label: "show", insertText: "show ", kind: "tactic", detail: "بازنویسی صورت هدف" },
  { id: "tac-omega", label: "omega", insertText: "omega", kind: "tactic", detail: "حل خطی اعداد" },
  { id: "tac-decide", label: "decide", insertText: "decide", kind: "tactic", detail: "بررسی تصمیم‌پذیر" },
];

const LEMMA_ITEMS: readonly AutocompleteItem[] = [
  { id: "lem-add-zero", label: "Nat.add_zero", insertText: "Nat.add_zero", kind: "lemma", detail: "n + 0 = n" },
  { id: "lem-zero-add", label: "Nat.zero_add", insertText: "Nat.zero_add", kind: "lemma", detail: "0 + n = n" },
  { id: "lem-add-comm", label: "Nat.add_comm", insertText: "Nat.add_comm", kind: "lemma", detail: "a + b = b + a" },
  { id: "lem-add-assoc", label: "Nat.add_assoc", insertText: "Nat.add_assoc", kind: "lemma", detail: "(a + b) + c = a + (b + c)" },
  { id: "lem-mul-zero", label: "Nat.mul_zero", insertText: "Nat.mul_zero", kind: "lemma", detail: "n * 0 = 0" },
  { id: "lem-zero-mul", label: "Nat.zero_mul", insertText: "Nat.zero_mul", kind: "lemma", detail: "0 * n = 0" },
  { id: "lem-mul-one", label: "Nat.mul_one", insertText: "Nat.mul_one", kind: "lemma", detail: "n * 1 = n" },
  { id: "lem-one-mul", label: "Nat.one_mul", insertText: "Nat.one_mul", kind: "lemma", detail: "1 * n = n" },
  { id: "lem-succ-add", label: "Nat.succ_add", insertText: "Nat.succ_add", kind: "lemma", detail: "succ a + b = succ (a + b)" },
  { id: "lem-add-succ", label: "Nat.add_succ", insertText: "Nat.add_succ", kind: "lemma", detail: "a + succ b = succ (a + b)" },
  { id: "lem-mul-succ", label: "Nat.mul_succ", insertText: "Nat.mul_succ", kind: "lemma", detail: "a * succ b = a * b + a" },
  { id: "lem-succ-mul", label: "Nat.succ_mul", insertText: "Nat.succ_mul", kind: "lemma", detail: "succ a * b = a * b + b" },
  { id: "lem-mul-comm", label: "Nat.mul_comm", insertText: "Nat.mul_comm", kind: "lemma", detail: "a * b = b * a" },
  { id: "lem-mul-assoc", label: "Nat.mul_assoc", insertText: "Nat.mul_assoc", kind: "lemma", detail: "(a * b) * c = a * (b * c)" },
  { id: "lem-and-intro", label: "And.intro", insertText: "And.intro", kind: "lemma", detail: "ساختن P ∧ Q" },
  { id: "lem-or-inl", label: "Or.inl", insertText: "Or.inl", kind: "lemma", detail: "ورود چپ P ∨ Q" },
  { id: "lem-or-inr", label: "Or.inr", insertText: "Or.inr", kind: "lemma", detail: "ورود راست P ∨ Q" },
  { id: "lem-eq-symm", label: "Eq.symm", insertText: "Eq.symm", kind: "lemma", detail: "a = b → b = a" },
];

const SYMBOL_ITEMS: readonly AutocompleteItem[] = [
  { id: "sym-forall", label: "\\forall", insertText: "∀", kind: "symbol", detail: "∀" },
  { id: "sym-exists", label: "\\exists", insertText: "∃", kind: "symbol", detail: "∃" },
  { id: "sym-to", label: "\\to", insertText: "→", kind: "symbol", detail: "→" },
  { id: "sym-left", label: "\\<-", insertText: "←", kind: "symbol", detail: "←" },
  { id: "sym-and", label: "\\and", insertText: "∧", kind: "symbol", detail: "∧" },
  { id: "sym-or", label: "\\or", insertText: "∨", kind: "symbol", detail: "∨" },
  { id: "sym-not", label: "\\not", insertText: "¬", kind: "symbol", detail: "¬" },
  { id: "sym-iff", label: "\\iff", insertText: "↔", kind: "symbol", detail: "↔" },
  { id: "sym-langle", label: "\\<", insertText: "⟨", kind: "symbol", detail: "⟨" },
  { id: "sym-rangle", label: "\\>", insertText: "⟩", kind: "symbol", detail: "⟩" },
  { id: "sym-le", label: "\\le", insertText: "≤", kind: "symbol", detail: "≤" },
  { id: "sym-ge", label: "\\ge", insertText: "≥", kind: "symbol", detail: "≥" },
  { id: "sym-ne", label: "\\ne", insertText: "≠", kind: "symbol", detail: "≠" },
];

function extractLocalIdentifiers(code: string): AutocompleteItem[] {
  const seen = new Set<string>();
  const items: AutocompleteItem[] = [];

  const addIdent = (name: string, detail: string) => {
    if (!name || seen.has(name) || name === "_") return;
    seen.add(name);
    items.push({
      id: `hyp-${name}`,
      label: name,
      insertText: name,
      kind: "hyp",
      detail,
    });
  };

  // Extract binders from theorem/lemma header: (a b : Nat) (h : a = b)
  const headerEnd = code.indexOf(":= by");
  const header = headerEnd === -1 ? code.split("\n")[0] ?? "" : code.slice(0, headerEnd);
  for (const match of header.matchAll(/\(([^()]+?)\s*:\s*([^()]+?)\)/g)) {
    const names = match[1].trim().split(/\s+/);
    const type = match[2].trim();
    for (const n of names) {
      if (/^[A-Za-z_][A-Za-z0-9_']*$/.test(n)) addIdent(n, type);
    }
  }

  // Extract names introduced via `intro h`, `intros a b`, `rcases h with ⟨hp, hq⟩`
  const body = headerEnd === -1 ? "" : code.slice(headerEnd + 5);
  for (const match of body.matchAll(/\b(?:intro|intros)\s+([A-Za-z0-9_' \t]+)/g)) {
    for (const n of match[1].trim().split(/\s+/)) {
      if (/^[A-Za-z_][A-Za-z0-9_']*$/.test(n)) addIdent(n, "فرض محلی");
    }
  }
  for (const match of body.matchAll(/⟨([^⟩]+)⟩/g)) {
    for (const n of match[1].split(",")) {
      const clean = n.trim();
      if (/^[A-Za-z_][A-Za-z0-9_']*$/.test(clean)) addIdent(clean, "فرض محلی");
    }
  }
  for (const match of body.matchAll(/\bhave\s+([A-Za-z_][A-Za-z0-9_']*)\s*:/g)) {
    addIdent(match[1], "لم میانی");
  }
  for (const match of body.matchAll(/\|\s*succ\s+([A-Za-z_][A-Za-z0-9_']*)(?:\s+([A-Za-z_][A-Za-z0-9_']*))?\s*=>/g)) {
    addIdent(match[1], "Nat");
    if (match[2]) addIdent(match[2], "فرض استقرا");
  }

  return items;
}

function rankMatches(
  pool: readonly AutocompleteItem[],
  prefix: string
): AutocompleteItem[] {
  const lower = prefix.toLowerCase();
  if (!lower) return pool.slice(0, 8);

  const starts: AutocompleteItem[] = [];
  const contains: AutocompleteItem[] = [];

  for (const item of pool) {
    const target = item.label.toLowerCase();
    if (target === lower && item.insertText === prefix) continue;
    if (target.startsWith(lower)) starts.push(item);
    else if (target.includes(lower)) contains.push(item);
  }

  return [...starts, ...contains].slice(0, 8);
}

export function getLeanCompletions(
  code: string,
  cursor: number,
  explicit = false
): AutocompleteResult | null {
  const before = code.slice(0, cursor);
  const lineStart = before.lastIndexOf("\n") + 1;
  const lineBefore = before.slice(lineStart);

  // Skip inside line comments
  if (lineBefore.includes("--")) return null;

  // 1. Backslash Unicode command completion: `\f`, `\ex`, `\<`
  const slashMatch = /\\[A-Za-z<>=/-]*$/.exec(lineBefore);
  if (slashMatch) {
    const token = slashMatch[0];
    const items = rankMatches(SYMBOL_ITEMS, token);
    if (items.length === 0) return null;
    return {
      replaceStart: cursor - token.length,
      replaceEnd: cursor,
      items,
    };
  }

  // 2. Word / dotted identifier completion
  const wordMatch = /[A-Za-z_][A-Za-z0-9_.']*$/.exec(lineBefore);
  const prefix = wordMatch ? wordMatch[0] : "";

  if (!explicit && prefix.length < 1) return null;

  const locals = extractLocalIdentifiers(code);
  const beforeToken = lineBefore.slice(0, lineBefore.length - prefix.length);
  const inBracket =
    beforeToken.lastIndexOf("[") > beforeToken.lastIndexOf("]");
  const afterArgTactic = /\b(?:exact|apply|cases|rcases|induction|at)\s+.*$/.test(
    beforeToken
  );

  let pool: readonly AutocompleteItem[];
  if (inBracket) {
    pool = [...locals, ...LEMMA_ITEMS];
  } else if (afterArgTactic) {
    pool = [...locals, ...LEMMA_ITEMS, ...TACTIC_ITEMS];
  } else if (beforeToken.trim().length === 0) {
    pool = [...TACTIC_ITEMS, ...locals, ...LEMMA_ITEMS];
  } else {
    pool = [...locals, ...LEMMA_ITEMS, ...TACTIC_ITEMS];
  }

  const items = rankMatches(pool, prefix);
  if (items.length === 0) return null;

  return {
    replaceStart: cursor - prefix.length,
    replaceEnd: cursor,
    items,
  };
}

