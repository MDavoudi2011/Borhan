import { checkLeanProof, type CheckResult } from "@/engine/lean-checker";
import { adaptRemoteRunnerResponse } from "@/lib/lean/lean-output-adapter";
import { validateLeanSubmission } from "@/lib/lean/signature-guard";
import type {
  HybridLeanCheckResult,
  LeanDiagnostic,
  LeanVerificationMode,
  RemoteRunnerResponse,
} from "@/lib/lean/types";
import { getLeanRunnerConfig } from "@/lib/lean/warmup";

export const WARMING_UP_MESSAGE_FA =
  "هستهٔ رسمی Lean 4 در حال آماده‌سازی است؛ لطفاً چند ثانیه صبر کنید و دوباره «بررسی اثبات» را بزنید.";

const DEFAULT_TIMEOUT_MS = 8_000;

const UNSUPPORTED_LOCAL_ERROR_SNIPPETS: readonly string[] = [
  "شناخته نشد یا پشتیبانی نمی‌شود",
  "کد باید با theorem یا example آغاز شود",
  "ساختار «:= by» برای شروع بلوک تاکتیک‌ها یافت نشد",
  "کاراکتر نامعتبر",
  "شاخهٔ induction باید به‌شکل",
  "قانون یا فرض تساوی",
  "قانون یا فرض «",
  "شناسه یا عبارت «",
];

const PARSE_ERROR_SNIPPETS: readonly string[] = [
  "بخش اضافه",
  "عبارت ناقص یا نامعتبر است",
  "انتظار نماد",
  "ساختار عبارت نامعتبر است",
];

const ADVANCED_LEAN_SYNTAX_RE =
  /\b(?:omega|decide|ring|linarith|nlinarith|norm_num|aesop|tauto|calc|def|inductive|structure|class|instance|abbrev|match|fun|obtain|by_cases|by_contra|push_neg|simp_all|unfold|dsimp|funext|congr|ext|subst|injection|revert|generalize|specialize|change|split|open|namespace|section|variable|cases|rcases|Int|List|Bool|Option|Fin|String)\b|[ℕℤ]/;

export interface VerifyHybridOptions {
  readonly mode: LeanVerificationMode;
  readonly expectedStarterCode?: string;
  readonly timeoutMs?: number;
  readonly onFallback?: () => void;
  readonly runnerUrlOverride?: string | null;
  readonly runnerSecretOverride?: string | null;
  readonly fetchImpl?: typeof fetch;
}

function isDiagnostic(value: unknown): value is LeanDiagnostic {
  if (typeof value !== "object" || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.line === "number" &&
    typeof obj.col === "number" &&
    typeof obj.message === "string"
  );
}

function isRemoteRunnerResponse(value: unknown): value is RemoteRunnerResponse {
  if (typeof value !== "object" || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.ok === "boolean" &&
    typeof obj.accomplished === "boolean" &&
    Array.isArray(obj.errors) &&
    obj.errors.every(isDiagnostic) &&
    Array.isArray(obj.warnings) &&
    obj.warnings.every(isDiagnostic) &&
    (obj.unsolvedGoals === null || typeof obj.unsolvedGoals === "string")
  );
}

function hasMultipleDeclarations(code: string): boolean {
  const stripped = code
    .replace(/\/-[\s\S]*?-\//g, "")
    .replace(/--[^\n]*/g, "");
  const matches = stripped.match(
    /^\s*(?:theorem|lemma|example|def|inductive|structure)\b/gm
  );
  return (matches?.length ?? 0) > 1;
}

export function isUnsupportedByLocalChecker(
  code: string,
  local: CheckResult
): boolean {
  if (hasMultipleDeclarations(code)) {
    return true;
  }

  const message = local.error?.messageFa;
  if (!message) return false;

  if (UNSUPPORTED_LOCAL_ERROR_SNIPPETS.some((s) => message.includes(s))) {
    return true;
  }

  if (
    PARSE_ERROR_SNIPPETS.some((s) => message.includes(s)) &&
    ADVANCED_LEAN_SYNTAX_RE.test(code)
  ) {
    return true;
  }

  return false;
}

export async function verifyHybrid(
  code: string,
  options: VerifyHybridOptions
): Promise<HybridLeanCheckResult> {
  const guard = validateLeanSubmission(
    code,
    options.mode,
    options.expectedStarterCode
  );

  if (!guard.ok) {
    let goals: CheckResult["goals"] = [];
    if (guard.isPlaceholder) {
      try {
        goals = checkLeanProof(code).goals;
      } catch {
        goals = [];
      }
    }

    return {
      ok: false,
      accomplished: false,
      goals,
      error: {
        line: guard.line,
        messageFa: guard.messageFa,
      },
      errors: [{ line: guard.line, col: 1, message: guard.messageFa }],
      warnings: [],
      engine: "local-fallback",
    };
  }

  const config = getLeanRunnerConfig();
  const rawRunnerUrl =
    options.runnerUrlOverride !== undefined
      ? options.runnerUrlOverride
      : config.url;
  const runnerUrl = rawRunnerUrl ? rawRunnerUrl.trim().replace(/\/+$/, "") : null;
  const runnerSecret =
    options.runnerSecretOverride !== undefined
      ? options.runnerSecretOverride
      : config.secret;

  const fetchFn = options.fetchImpl ?? fetch;
  let remoteFailed = false;

  if (runnerUrl) {
    const controller = new AbortController();
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const timer = setTimeout(() => {
      controller.abort();
    }, timeoutMs);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (runnerSecret) {
        headers.Authorization = `Bearer ${runnerSecret}`;
      }

      const response = await fetchFn(`${runnerUrl}/check`, {
        method: "POST",
        headers,
        body: JSON.stringify({ code }),
        cache: "no-store",
        signal: controller.signal,
      });

      if (response.ok) {
        const json: unknown = await response.json().catch(() => null);
        if (isRemoteRunnerResponse(json)) {
          return adaptRemoteRunnerResponse(json);
        }
      }
      remoteFailed = true;
    } catch {
      remoteFailed = true;
    } finally {
      clearTimeout(timer);
    }
  }

  if (remoteFailed) {
    options.onFallback?.();
  }

  const local = checkLeanProof(
    code,
    options.mode === "community" ? undefined : options.expectedStarterCode
  );

  if (local.ok) {
    return {
      ...local,
      errors: [],
      warnings: [],
      engine: "local-fallback",
    };
  }

  if (remoteFailed && isUnsupportedByLocalChecker(code, local)) {
    return {
      ok: false,
      accomplished: false,
      goals: local.goals,
      error: {
        line: 1,
        messageFa: WARMING_UP_MESSAGE_FA,
      },
      errors: [{ line: 1, col: 1, message: WARMING_UP_MESSAGE_FA }],
      warnings: [],
      engine: "local-fallback",
      warmingUp: true,
    };
  }

  return {
    ...local,
    errors: local.error
      ? [{ line: local.error.line, col: 1, message: local.error.messageFa }]
      : [],
    warnings: [],
    engine: "local-fallback",
  };
}
