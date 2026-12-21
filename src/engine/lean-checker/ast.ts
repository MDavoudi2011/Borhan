export type BinOp =
  | "="
  | "+"
  | "-"
  | "*"
  | "≠"
  | "≤"
  | "≥"
  | "<"
  | ">"
  | "→"
  | "↔"
  | "∧"
  | "∨";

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
    }
  | {
      readonly kind: "exists";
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

export interface InductionZeroBranch {
  readonly line: number;
  readonly body: readonly TacticNode[];
}

export interface InductionSuccBranch {
  readonly line: number;
  readonly varName: string;
  readonly ihName: string;
  readonly body: readonly TacticNode[];
}

export type TacticNode =
  | {
      readonly kind: "simple";
      readonly line: number;
      readonly text: string;
    }
  | {
      readonly kind: "induction";
      readonly line: number;
      readonly targetVar: string;
      readonly zeroBranch: InductionZeroBranch | null;
      readonly succBranch: InductionSuccBranch | null;
    }
  | {
      readonly kind: "have-by";
      readonly line: number;
      readonly name: string;
      readonly typeText: string;
      readonly body: readonly TacticNode[];
    }
  | {
      readonly kind: "focus";
      readonly line: number;
      readonly body: readonly TacticNode[];
    };

export interface ParsedProof {
  readonly header: TheoremHeader;
  readonly tactics: readonly TacticNode[];
}

export interface FormattedGoal {
  readonly caseLabel?: string;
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
