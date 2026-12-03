export type BinOp = "=" | "+" | "*" | "→" | "∧" | "∨";

export type Expr =
  | { readonly kind: "var"; readonly name: string }
  | { readonly kind: "nat"; readonly value: number }
  | { readonly kind: "app"; readonly fn: Expr; readonly arg: Expr }
  | {
      readonly kind: "binop";
      readonly op: BinOp;
      readonly left: Expr;
      readonly right: Expr;
    }
  | { readonly kind: "not"; readonly body: Expr }
  | {
      readonly kind: "forall";
      readonly binder: string;
      readonly binderType: Expr;
      readonly body: Expr;
    };

export interface Hypothesis {
  readonly name: string;
  readonly type: Expr;
}

export interface Goal {
  readonly hypotheses: readonly Hypothesis[];
  readonly target: Expr;
}

export interface TheoremHeader {
  readonly kind: "theorem" | "example" | "lemma";
  readonly name: string;
  readonly params: readonly Hypothesis[];
  readonly target: Expr;
  readonly statementType: Expr;
}

export interface TacticLine {
  readonly line: number;
  readonly text: string;
}

export interface ParsedProof {
  readonly header: TheoremHeader;
  readonly tactics: readonly TacticLine[];
}

export interface FormattedGoal {
  readonly hypotheses: readonly { readonly name: string; readonly type: string }[];
  readonly target: string;
}

export interface ProofError {
  readonly line: number;
  readonly messageFa: string;
  readonly detailEn?: string;
}

export interface CheckResult {
  readonly ok: boolean;
  readonly accomplished: boolean;
  readonly goals: readonly FormattedGoal[];
  readonly error?: ProofError;
}
