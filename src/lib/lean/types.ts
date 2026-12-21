import type { CheckResult } from "@/engine/lean-checker/ast";

export type LeanVerificationMode = "lesson" | "practice" | "community";

export type LeanEngineSource = "lean4-kernel" | "local-fallback";

export interface LeanDiagnostic {
  readonly line: number;
  readonly col: number;
  readonly message: string;
}

export interface RemoteRunnerResponse {
  readonly ok: boolean;
  readonly accomplished: boolean;
  readonly errors: readonly LeanDiagnostic[];
  readonly warnings: readonly LeanDiagnostic[];
  readonly unsolvedGoals: string | null;
}

export interface HybridLeanCheckResult extends CheckResult {
  readonly engine: LeanEngineSource;
  readonly warmingUp?: boolean;
  readonly errors?: readonly LeanDiagnostic[];
  readonly warnings?: readonly LeanDiagnostic[];
}
