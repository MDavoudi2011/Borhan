"use client";

import { checkLeanProof } from "@/engine/lean-checker";
import type {
  HybridLeanCheckResult,
  LeanVerificationMode,
} from "@/lib/lean/types";

const CLIENT_WARMUP_INTERVAL_MS = 3 * 60 * 1000;
let lastClientWarmupAt = 0;

export interface CheckLeanProofRemoteOptions {
  readonly code: string;
  readonly expectedStarterCode?: string;
  readonly mode: LeanVerificationMode;
  readonly slug?: string;
  readonly stepId?: string;
  readonly challengeId?: string;
  readonly signal?: AbortSignal;
}

function isHybridResult(value: unknown): value is HybridLeanCheckResult {
  if (typeof value !== "object" || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.ok === "boolean" &&
    typeof obj.accomplished === "boolean" &&
    Array.isArray(obj.goals) &&
    (obj.engine === "lean4-kernel" || obj.engine === "local-fallback")
  );
}

export async function checkLeanProofRemote({
  code,
  expectedStarterCode,
  mode,
  slug,
  stepId,
  challengeId,
  signal,
}: CheckLeanProofRemoteOptions): Promise<HybridLeanCheckResult> {
  try {
    const response = await fetch("/api/lean/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        mode,
        slug,
        stepId,
        challengeId,
      }),
      cache: "no-store",
      signal,
    });

    if (response.status === 429 || response.status === 400) {
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      const messageFa =
        payload?.error ?? "خطا در اعتبارسنجی درخواست بررسی کد.";
      return {
        ok: false,
        accomplished: false,
        goals: [],
        error: { line: 1, messageFa },
        engine: "local-fallback",
      };
    }

    if (response.ok) {
      const payload: unknown = await response.json().catch(() => null);
      if (isHybridResult(payload)) {
        return payload;
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
  }

  const fallback = checkLeanProof(
    code,
    mode === "community" ? undefined : expectedStarterCode
  );
  return {
    ...fallback,
    engine: "local-fallback",
  };
}

export function triggerLeanWarmup(): void {
  const now = Date.now();
  if (now - lastClientWarmupAt < CLIENT_WARMUP_INTERVAL_MS) {
    return;
  }
  lastClientWarmupAt = now;
  void fetch("/api/lean/warmup", {
    method: "GET",
    cache: "no-store",
  }).catch(() => {
    // Silent non-blocking warmup ping
  });
}
