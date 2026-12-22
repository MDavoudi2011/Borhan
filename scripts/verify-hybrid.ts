import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  adaptRemoteRunnerResponse,
  parseUnsolvedGoals,
  translateLeanErrorToPersian,
} from "@/lib/lean/lean-output-adapter";
import { checkRateLimit, resetRateLimitBuckets } from "@/lib/lean/rate-limit";
import {
  SIGNATURE_TAMPERED_MESSAGE_FA,
  validateLeanSubmission,
} from "@/lib/lean/signature-guard";
import { verifyHybrid, WARMING_UP_MESSAGE_FA } from "@/lib/lean/verify-hybrid";
import { pingLeanRunnerHealth } from "@/lib/lean/warmup";

const MIGRATION_FILES = [
  "supabase/migrations/20261204170000_unit_0_foundations.sql",
  "supabase/migrations/20261204120000_curriculum_v2_units_1_2.sql",
  "supabase/migrations/20261204190000_curriculum_units_3_4_5.sql",
  "supabase/migrations/20261205080000_unit_exams_and_jump_rpc.sql",
  "supabase/migrations/20261204171000_practice_40_exercises.sql",
  "supabase/migrations/20261204193000_practice_units_3_4_5_exercises.sql",
];

function loadEnvLocalQuietly(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    if (process.env[key] !== undefined) continue;
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    process.env[key] = val;
  }
}

function testSignatureGuard(): void {
  const starter =
    "theorem add_zero_thm (n : Nat) : n + 0 = n := by\n  sorry";

  const tampered = validateLeanSubmission(
    "theorem fake : 1 = 1 := by\n  rfl",
    "practice",
    starter
  );
  assert.equal(tampered.ok, false);
  if (!tampered.ok) {
    assert.equal(tampered.messageFa, SIGNATURE_TAMPERED_MESSAGE_FA);
  }

  const droppedHyp = validateLeanSubmission(
    "theorem add_zero_thm : 0 = 0 := by\n  rfl",
    "lesson",
    starter
  );
  assert.equal(droppedHyp.ok, false);
  if (!droppedHyp.ok) {
    assert.equal(droppedHyp.messageFa, SIGNATURE_TAMPERED_MESSAGE_FA);
  }

  const extraDecl = validateLeanSubmission(
    "theorem add_zero_thm (n : Nat) : n + 0 = n := by\n  rw [Nat.add_zero]\ntheorem sneaky : 1 = 1 := by rfl",
    "practice",
    starter
  );
  assert.equal(extraDecl.ok, false);
  if (!extraDecl.ok) {
    assert.equal(extraDecl.messageFa, SIGNATURE_TAMPERED_MESSAGE_FA);
  }

  const harmlessFormat = validateLeanSubmission(
    "/- comment -/\ntheorem add_zero_thm\n  (n : Nat) :  n + 0 = n  :=\n  by\n  rw [Nat.add_zero]",
    "practice",
    starter
  );
  assert.equal(harmlessFormat.ok, true);

  const asciiToUnicode = validateLeanSubmission(
    "theorem imp_ok (P Q : Prop) : P -> Q -> P := by\n  intro hp _\n  exact hp",
    "lesson",
    "theorem imp_ok (P Q : Prop) : P → Q → P := by\n  sorry"
  );
  assert.equal(asciiToUnicode.ok, true);

  const forbiddenSnippets: readonly { label: string; code: string }[] = [
    { label: "import", code: "import Mathlib\ntheorem a : 1 = 1 := by rfl" },
    { label: "#eval", code: "#eval 1 + 1\ntheorem a : 1 = 1 := by rfl" },
    { label: "#print", code: "#print Nat\ntheorem a : 1 = 1 := by rfl" },
    { label: "axiom", code: "axiom bogus : False\ntheorem a : False := by exact bogus" },
    { label: "unsafe", code: "unsafe def f : Nat := 0\ntheorem a : 1 = 1 := by rfl" },
    { label: "extern", code: "@[extern \"c\"] def f : Nat := 0" },
    { label: "implemented_by", code: "@[implemented_by g] def f : Nat := 0" },
    { label: "IO.", code: "def main : IO Unit := IO.println \"hi\"" },
    { label: "System.", code: "def f := System.FilePath.mk \"a\"" },
    { label: "admit", code: "theorem a : 1 = 1 := by admit" },
    { label: "sorry", code: "theorem a : 1 = 1 := by sorry" },
  ];

  for (const mode of ["lesson", "practice", "community"] as const) {
    for (const item of forbiddenSnippets) {
      const res = validateLeanSubmission(item.code, mode);
      assert.equal(
        res.ok,
        false,
        `Expected ${item.label} to be rejected in ${mode} mode`
      );
    }
  }

  let pairCount = 0;
  for (const rel of MIGRATION_FILES) {
    const sql = readFileSync(path.resolve(process.cwd(), rel), "utf8");
    for (const match of sql.matchAll(
      /\$code\$([\s\S]*?)\$code\$,\s*\$sol\$([\s\S]*?)\$sol\$/g
    )) {
      pairCount++;
      const res = validateLeanSubmission(match[2], "practice", match[1]);
      assert.equal(
        res.ok,
        true,
        `Practice solution failed signature guard in ${rel}: ${!res.ok ? res.messageFa : ""}`
      );
    }
    for (const match of sql.matchAll(/\$json\$([\s\S]*?)\$json\$/g)) {
      const steps = JSON.parse(match[1]) as {
        id: string;
        type: string;
        starterCode?: string;
        solutionCode?: string;
      }[];
      for (const step of steps) {
        if (step.type === "code-write" && step.starterCode && step.solutionCode) {
          pairCount++;
          const res = validateLeanSubmission(
            step.solutionCode,
            "lesson",
            step.starterCode
          );
          assert.equal(
            res.ok,
            true,
            `Lesson solution failed signature guard (${step.id}): ${!res.ok ? res.messageFa : ""}`
          );
        }
      }
    }
  }
  assert.ok(pairCount >= 114, `Expected >= 114 pairs, checked ${pairCount}`);
  console.log(`PASS [signature-guard] anti-cheat, directives & ${pairCount} curriculum/practice pairs`);
}

function testOutputAdapter(): void {
  const rawGoals = `case zero
⊢ 0 + 0 = 0

case succ
a b : Nat
ih : 0 + a = a
⊢ 0 + (a + 1) = a + 1`;

  const parsed = parseUnsolvedGoals(rawGoals);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].caseLabel, "case zero");
  assert.equal(parsed[0].hypotheses.length, 0);
  assert.equal(parsed[0].target, "0 + 0 = 0");
  assert.equal(parsed[1].caseLabel, "case succ");
  assert.equal(parsed[1].hypotheses.length, 3);
  assert.equal(parsed[1].hypotheses[0].name, "a");
  assert.equal(parsed[1].hypotheses[1].name, "b");
  assert.equal(parsed[1].hypotheses[2].name, "ih");
  assert.equal(parsed[1].target, "0 + (a + 1) = a + 1");

  const errorCases: readonly { raw: string; expectedSubstring: string }[] = [
    { raw: "unsolved goals\n⊢ False", expectedSubstring: "اثبات هنوز کامل نشده" },
    { raw: "unknown tactic 'foo'", expectedSubstring: "تاکتیک نوشته‌شده" },
    { raw: "type mismatch\n  h\nhas type P", expectedSubstring: "عدم تطابق نوع" },
    { raw: "tactic 'rfl' failed, equality lhs != rhs", expectedSubstring: "دو طرف تساوی" },
    { raw: "tactic 'rewrite' failed, did not find instance", expectedSubstring: "الگوی مورد نظر" },
    { raw: "unknown identifier 'fooBar'", expectedSubstring: "شناسه، متغیر یا لم" },
    { raw: "application type mismatch\n  f x", expectedSubstring: "ورودی داده‌شده" },
    { raw: "unexpected token 'end'; expected token", expectedSubstring: "خطای نگارشی" },
    { raw: "weird internal kernel diagnostic", expectedSubstring: "خطای هستهٔ Lean 4:" },
  ];

  for (const ec of errorCases) {
    const t = translateLeanErrorToPersian(ec.raw);
    assert.ok(
      t.messageFa.includes(ec.expectedSubstring),
      `Expected "${t.messageFa}" to include "${ec.expectedSubstring}"`
    );
  }

  const sorryWarn = adaptRemoteRunnerResponse({
    ok: true,
    accomplished: true,
    errors: [],
    warnings: [{ line: 1, col: 1, message: "declaration uses 'sorry'" }],
    unsolvedGoals: null,
  });
  assert.equal(sorryWarn.ok, false);
  assert.equal(sorryWarn.accomplished, false);
  assert.equal(sorryWarn.engine, "lean4-kernel");

  console.log("PASS [lean-output-adapter] multi-goal parser, 9 error mappings & sorry warning guard");
}

async function testFallbackAndWarmingUp(): Promise<void> {
  const validSimple = "theorem z (n : Nat) : n + 0 = n := by\n  rw [Nat.add_zero]";
  const beginnerErr = "theorem bad (a b : Nat) : a = b := by\n  rfl";
  const advancedCases = [
    "theorem om (a b : Nat) (h : a < b) : a + 1 ≤ b := by\n  omega",
    "theorem dc : 2 + 2 = 4 := by\n  decide",
    "theorem rg (a b : Nat) : (a + b) = (b + a) := by\n  ring",
    "theorem cl (a : Nat) : a = a := by\n  calc a = a := rfl",
    "inductive MyBool where\n| yes\n| no",
    "theorem t1 : 1 = 1 := by\n  rfl\n\ntheorem t2 : 2 = 2 := by\n  rfl",
  ];

  const modes: readonly { label: string; impl: typeof fetch }[] = [
    {
      label: "timeout/AbortError",
      impl: async () => {
        throw new DOMException("Timed out", "AbortError");
      },
    },
    {
      label: "HTTP 503",
      impl: async () => new Response("Service Unavailable", { status: 503 }),
    },
    {
      label: "HTTP 429",
      impl: async () => new Response("Too Many Requests", { status: 429 }),
    },
    {
      label: "network error",
      impl: async () => {
        throw new TypeError("fetch failed");
      },
    },
  ];

  for (const m of modes) {
    let fallbackCalled = false;
    const okRes = await verifyHybrid(validSimple, {
      mode: "practice",
      expectedStarterCode: "theorem z (n : Nat) : n + 0 = n := by\n  sorry",
      runnerUrlOverride: "https://mock.local",
      fetchImpl: m.impl,
      onFallback: () => {
        fallbackCalled = true;
      },
    });
    assert.equal(fallbackCalled, true, `Expected onFallback on ${m.label}`);
    assert.equal(okRes.engine, "local-fallback");
    assert.equal(okRes.ok, true);
    assert.equal(okRes.accomplished, true);

    const errRes = await verifyHybrid(beginnerErr, {
      mode: "community",
      runnerUrlOverride: "https://mock.local",
      fetchImpl: m.impl,
    });
    assert.equal(errRes.engine, "local-fallback");
    assert.equal(errRes.ok, false);
    assert.ok(!errRes.warmingUp, `Expected beginner error NOT to trigger warmingUp on ${m.label}`);
  }

  for (const code of advancedCases) {
    const res = await verifyHybrid(code, {
      mode: "community",
      runnerUrlOverride: "https://mock.local",
      fetchImpl: async () => new Response("Sleeping", { status: 503 }),
    });
    assert.equal(res.engine, "local-fallback");
    assert.equal(res.ok, false);
    assert.equal(res.accomplished, false);
    assert.equal(res.warmingUp, true, `Expected warmingUp for:\n${code}`);
    assert.equal(res.error?.messageFa, WARMING_UP_MESSAGE_FA);
  }

  console.log("PASS [fallback-hybrid] timeout/503/429/network fallback, beginner errors & 6 warmingUp cases");
}

function testRateLimiter(): void {
  resetRateLimitBuckets();
  const baseNow = 1_700_000_000_000;
  for (let i = 0; i < 25; i++) {
    const res = checkRateLimit("ip:test", {
      maxRequests: 25,
      windowMs: 60_000,
      now: baseNow + i * 100,
    });
    assert.equal(res.allowed, true);
  }
  const blocked = checkRateLimit("ip:test", {
    maxRequests: 25,
    windowMs: 60_000,
    now: baseNow + 3_000,
  });
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);

  const afterWindow = checkRateLimit("ip:test", {
    maxRequests: 25,
    windowMs: 60_000,
    now: baseNow + 61_000,
  });
  assert.equal(afterWindow.allowed, true);
  resetRateLimitBuckets();
  console.log("PASS [rate-limit] 25 req/min sliding window enforced and recovers");
}

async function testLiveRunnerIfAvailable(): Promise<boolean> {
  const runnerUrl = process.env.LEAN_RUNNER_URL?.trim() || "";
  const runnerSecret = process.env.LEAN_RUNNER_SECRET?.trim() || "";
  const healthProbeEnabled = process.env.VERIFY_LIVE_RUNNER === "1";

  if (!healthProbeEnabled || !runnerUrl) {
    console.log(
      "SKIP [live-health] set VERIFY_LIVE_RUNNER=1 and LEAN_RUNNER_URL to probe the remote runner /health endpoint"
    );
  } else {
    const healthy = await pingLeanRunnerHealth(15_000, runnerUrl);
    if (healthy) {
      console.log("PASS [live-health] remote Lean 4 runner /health reachable");
    } else {
      console.log(
        "SKIP [live-health] remote Lean 4 runner sleeping or unreachable right now (non-blocking)"
      );
    }
  }

  if (!runnerUrl || !runnerSecret) {
    console.log(
      "SKIP [live-kernel] LEAN_RUNNER_URL / LEAN_RUNNER_SECRET not set locally; skipping authenticated /check probe"
    );
    return false;
  }

  const omegaProof =
    "theorem omega_demo (a b : Nat) (h : a < b) : a + 1 ≤ b := by\n  omega";
  const res = await verifyHybrid(omegaProof, {
    mode: "community",
    timeoutMs: 45_000,
  });
  assert.equal(res.engine, "lean4-kernel", "Expected real Lean 4 kernel");
  assert.equal(res.ok, true);
  assert.equal(res.accomplished, true);
  console.log("PASS [live-kernel] omega proof verified by real Lean 4 kernel");
  return true;
}

async function main(): Promise<void> {
  loadEnvLocalQuietly();
  testSignatureGuard();
  testOutputAdapter();
  await testFallbackAndWarmingUp();
  testRateLimiter();
  const liveKernelRan = await testLiveRunnerIfAvailable();
  console.log(
    liveKernelRan
      ? "\nALL PHASE 13 HYBRID LEAN 4 VERIFICATION CHECKS PASSED!"
      : "\nALL PHASE 13 STATIC HYBRID LEAN 4 CHECKS PASSED (live kernel checks skipped)!"
  );
}

void main();
