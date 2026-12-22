import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  checkLeanProofRemote,
  triggerLeanWarmup,
} from "@/lib/lean/client";
import {
  extractLessonStepStarter,
  resolveAuthoritativeStarter,
} from "@/lib/lean/authoritative-starter";
import {
  WARMING_UP_MESSAGE_FA,
  isUnsupportedByLocalChecker,
  verifyHybrid,
} from "@/lib/lean/verify-hybrid";
import { checkLeanProof } from "@/engine/lean-checker";

const originalFetch = globalThis.fetch;
const envKeys = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "LEAN_RUNNER_URL", "LEAN_RUNNER_SECRET"] as const;
const saved: Record<string, string | undefined> = {};
for (const key of envKeys) saved[key] = process.env[key];

function setEnv(patch: Partial<Record<(typeof envKeys)[number], string | undefined>>) {
  for (const key of envKeys) {
    const value = patch[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const key of envKeys) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

const validProof = "theorem t (n : Nat) : n = n := by\n  rfl";
const hybrid = (overrides: Record<string, unknown> = {}) => ({
  ok: true,
  accomplished: true,
  goals: [],
  engine: "lean4-kernel",
  ...overrides,
});

function stubFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push({ url, init });
    return handler(url, init);
  }) as typeof fetch;
  return calls;
}

describe("checkLeanProofRemote", () => {
  it("returns a valid hybrid payload from the API", async () => {
    const calls = stubFetch(() => Response.json(hybrid({ goals: [{ target: "⊢ True", hypotheses: [] }] })));
    const result = await checkLeanProofRemote({ code: validProof, mode: "practice", slug: "s", signal: undefined });
    assert.equal(result.engine, "lean4-kernel");
    assert.equal(result.ok, true);
    assert.equal(calls[0].url, "/api/lean/check");
    assert.deepEqual(JSON.parse(String(calls[0].init?.body)), {
      code: validProof,
      mode: "practice",
      slug: "s",
    });
    assert.equal(calls[0].init?.cache, "no-store");
  });

  it("surfaces 429/400 API errors as local-fallback failures", async () => {
    stubFetch(() => Response.json({ error: "rate limited" }, { status: 429 }));
    const limited = await checkLeanProofRemote({ code: validProof, mode: "community" });
    assert.equal(limited.ok, false);
    assert.equal(limited.error?.messageFa, "rate limited");
    assert.equal(limited.engine, "local-fallback");

    stubFetch(() => Response.json({}, { status: 400 }));
    const bad = await checkLeanProofRemote({ code: validProof, mode: "community" });
    assert.match(bad.error?.messageFa ?? "", /خطا در اعتبارسنجی/);
  });

  it("falls back locally for invalid payloads and network errors", async () => {
    stubFetch(() => Response.json({ nonsense: true }));
    const invalid = await checkLeanProofRemote({ code: validProof, mode: "community" });
    assert.equal(invalid.engine, "local-fallback");
    assert.equal(invalid.ok, true);

    stubFetch(() => {
      throw new Error("offline");
    });
    const offline = await checkLeanProofRemote({ code: validProof, mode: "community" });
    assert.equal(offline.ok, true);
    assert.equal(offline.engine, "local-fallback");

    stubFetch(() => Response.json({ ok: true, accomplished: true, goals: [], engine: "other" }));
    const otherEngine = await checkLeanProofRemote({ code: validProof, mode: "community" });
    assert.equal(otherEngine.engine, "local-fallback");
  });

  it("rethrows abort errors", async () => {
    stubFetch(() => {
      throw new DOMException("aborted", "AbortError");
    });
    await assert.rejects(() => checkLeanProofRemote({ code: validProof, mode: "community" }), /aborted/);
  });

  it("passes the starter only for lesson/practice modes", async () => {
    let result = checkLeanProof("theorem tampered : True := by\n  trivial", validProof);
    assert.equal(result.ok, false);
    const calls = stubFetch(() => Response.json({ nonsense: true }));
    result = await checkLeanProofRemote({
      code: "theorem tampered : True := by\n  trivial",
      expectedStarterCode: validProof,
      mode: "practice",
    });
    assert.equal(result.ok, false);
    assert.ok(result.error);
    assert.equal(calls.length, 1);

    const community = await checkLeanProofRemote({
      code: "theorem tampered : True := by\n  trivial",
      expectedStarterCode: validProof,
      mode: "community",
    });
    assert.equal(community.ok, true);
  });

  it("throttles warmup pings", async () => {
    const calls = stubFetch(() => new Response(null, { status: 204 }));
    triggerLeanWarmup();
    triggerLeanWarmup();
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "/api/lean/warmup");
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
});

describe("authoritative starter", () => {
  const codeWriteStep = {
    id: "step-1",
    type: "code-write",
    title: "Write the proof",
    prompt: "Prove it",
    starterCode: "theorem t : True := by\n  sorry",
    solutionCode: "theorem t : True := by\n  trivial",
    successMessage: "Great",
  };

  it("extracts only code-write starters from valid steps", () => {
    assert.equal(extractLessonStepStarter([codeWriteStep], "step-1"), codeWriteStep.starterCode);
    assert.equal(extractLessonStepStarter([codeWriteStep], "other"), null);
    assert.equal(extractLessonStepStarter([{ ...codeWriteStep, id: "concept", type: "concept" }], "concept"), null);
    assert.equal(extractLessonStepStarter([{ id: "broken" }], "broken"), null);
    assert.equal(extractLessonStepStarter(null, "x"), null);
    assert.equal(extractLessonStepStarter({}, "x"), null);
  });

  function stubRest(routes: Record<string, { status?: number; body: unknown }>) {
    const urls: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      urls.push(url);
      const table = Object.keys(routes).find((name) => url.includes(`/rest/v1/${name}`));
      if (!table) return Response.json({}, { status: 404 });
      const route = routes[table];
      const accept = new Headers(init?.headers as HeadersInit).get("accept") ?? "";
      if ((route.status ?? 200) >= 400) return Response.json(route.body, { status: route.status });
      const wantsObject = accept.includes("application/vnd.pgrst.object+json");
      const body = Array.isArray(route.body) && wantsObject ? route.body[0] ?? null : route.body;
      return Response.json(body, { status: 200 });
    }) as typeof fetch;
    return urls;
  }

  it("returns ok/empty for community and unavailable without env", async () => {
    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "community" }), { status: "ok", starterCode: "" });
    setEnv({});
    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "lesson", slug: "intro", stepId: "s1" }), {
      status: "unavailable",
    });
  });

  beforeEach(() => {
    setEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://db.test", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" });
  });

  it("resolves lesson starters and validates required identifiers", async () => {
    stubRest({ lessons: { body: [{ steps: [codeWriteStep] }] } });
    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "lesson", slug: "intro", stepId: "step-1" }), {
      status: "ok",
      starterCode: codeWriteStep.starterCode,
    });

    stubRest({ lessons: { body: [{ steps: [codeWriteStep] }] } });
    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "lesson", slug: "intro", stepId: "missing" }), {
      status: "not-found",
    });

    stubRest({ lessons: { body: [] } });
    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "lesson", slug: "intro", stepId: "step-1" }), {
      status: "not-found",
    });

    stubRest({ lessons: { status: 500, body: { message: "boom" } } });
    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "lesson", slug: "intro", stepId: "step-1" }), {
      status: "unavailable",
    });

    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "lesson" }), { status: "not-found" });
  });

  it("resolves practice and daily challenge starters", async () => {
    const urls = stubRest({ practice_exercises: { body: [{ starter_code: "practice starter" }] } });
    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "practice", slug: "ex-1" }), {
      status: "ok",
      starterCode: "practice starter",
    });
    assert.ok(urls[0].includes("practice_exercises"));

    stubRest({ practice_exercises: { body: [] } });
    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "practice", slug: "ex-1" }), { status: "not-found" });

    stubRest({ practice_exercises: { status: 500, body: { message: "boom" } } });
    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "practice", slug: "ex-1" }), { status: "unavailable" });

    stubRest({ daily_challenges: { body: [{ starter_code: "daily starter" }] } });
    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "practice", challengeId: "c1" }), {
      status: "ok",
      starterCode: "daily starter",
    });

    stubRest({ daily_challenges: { body: [] } });
    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "practice", challengeId: "c1" }), { status: "not-found" });

    stubRest({ daily_challenges: { status: 500, body: { message: "boom" } } });
    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "practice", challengeId: "c1" }), {
      status: "unavailable",
    });

    stubRest({});
    assert.deepEqual(await resolveAuthoritativeStarter({ mode: "practice" }), { status: "not-found" });
  });
});

describe("verifyHybrid", () => {
  it("rejects blocked submissions without calling the runner", async () => {
    const calls = stubFetch(() => Response.json(hybrid()));
    const result = await verifyHybrid("import Mathlib\ntheorem t : True := by trivial", { mode: "community" });
    assert.equal(calls.length, 0);
    assert.equal(result.ok, false);
    assert.equal(result.engine, "local-fallback");
    assert.equal(result.accomplished, false);
    assert.match(result.error?.messageFa ?? "", /import/);
  });

  it("returns local goals for placeholders", async () => {
    const result = await verifyHybrid("theorem t : True := by\n  sorry", { mode: "community" });
    assert.equal(result.ok, false);
    assert.equal(result.accomplished, false);
    assert.ok(Array.isArray(result.goals));
    assert.match(result.error?.messageFa ?? "", /sorry/);
  });

  it("returns the adapted remote result when the runner answers", async () => {
    const calls = stubFetch(() =>
      Response.json({
        ok: true,
        accomplished: true,
        errors: [],
        warnings: [],
        unsolvedGoals: null,
      })
    );
    const result = await verifyHybrid(validProof, {
      mode: "community",
      runnerUrlOverride: "https://runner.test///",
      runnerSecretOverride: " secret ",
    });
    assert.equal(result.ok, true);
    assert.equal(result.engine, "lean4-kernel");
    assert.equal(calls[0].url, "https://runner.test/check");
    const headers = new Headers(calls[0].init?.headers as HeadersInit);
    assert.equal(headers.get("authorization"), "Bearer  secret");
    assert.deepEqual(JSON.parse(String(calls[0].init?.body)), { code: validProof });
  });

  it("translates remote errors and never upgrades them to success", async () => {
    stubFetch(() =>
      Response.json({
        ok: false,
        accomplished: false,
        errors: [{ line: 2, col: 3, message: "unknown tactic 'foo'" }],
        warnings: [],
        unsolvedGoals: null,
      })
    );
    const result = await verifyHybrid(validProof, { mode: "community", runnerUrlOverride: "https://runner.test" });
    assert.equal(result.ok, false);
    assert.equal(result.engine, "lean4-kernel");
    assert.match(result.error?.messageFa ?? "", /شناخته‌شده نیست/);
    assert.equal(result.errors?.[0]?.line, 2);
  });

  it("falls back locally, reports fallback and warms up when unsupported", async () => {
    let fallbacks = 0;
    stubFetch(() => {
      throw new Error("runner down");
    });
    const supported = await verifyHybrid(validProof, {
      mode: "community",
      runnerUrlOverride: "https://runner.test",
      onFallback: () => {
        fallbacks += 1;
      },
    });
    assert.equal(fallbacks, 1);
    assert.equal(supported.ok, true);
    assert.equal(supported.engine, "local-fallback");

    let warmingFallbacks = 0;
    const multiple = "theorem a : True := by\n  trivial\n\ntheorem b : True := by\n  trivial";
    const unsupported = await verifyHybrid(multiple, {
      mode: "community",
      runnerUrlOverride: "https://runner.test",
      onFallback: () => {
        warmingFallbacks += 1;
      },
    });
    assert.equal(warmingFallbacks, 1);
    assert.equal(unsupported.warmingUp, true);
    assert.equal(unsupported.error?.messageFa, WARMING_UP_MESSAGE_FA);
  });

  it("returns local diagnostics for supported failures and handles non-ok responses", async () => {
    stubFetch(() => new Response("bad", { status: 500 }));
    const result = await verifyHybrid("theorem broken : True := by\n  exact 1", {
      mode: "community",
      runnerUrlOverride: "https://runner.test",
    });
    assert.equal(result.engine, "local-fallback");
    assert.equal(result.ok, false);
    assert.ok((result.errors?.length ?? 0) > 0);

    stubFetch(() => Response.json({ invalid: true }));
    const invalid = await verifyHybrid(validProof, { mode: "community", runnerUrlOverride: "https://runner.test" });
    assert.equal(invalid.engine, "local-fallback");
    assert.equal(invalid.ok, true);
  });

  it("checks signature tampering for lesson mode", async () => {
    const calls = stubFetch(() => Response.json(hybrid()));
    const result = await verifyHybrid("theorem other : True := by\n  trivial", {
      mode: "lesson",
      expectedStarterCode: validProof,
    });
    assert.equal(calls.length, 0);
    assert.equal(result.ok, false);
    assert.match(result.error?.messageFa ?? "", /صورت قضیه تغییر کرده/);

    const missingHeader = await verifyHybrid("trivial", { mode: "lesson", expectedStarterCode: validProof });
    assert.equal(missingHeader.ok, false);
  });

  it("detects unsupported local checks", () => {
    const local = checkLeanProof("theorem broken : True := by\n  exact 1");
    assert.equal(isUnsupportedByLocalChecker("theorem a : True := by trivial\ntheorem b : True := by trivial", local), true);
    assert.equal(isUnsupportedByLocalChecker(validProof, { ok: true, accomplished: true, goals: [] } as never), false);
    assert.equal(isUnsupportedByLocalChecker("theorem x : True := by\n  exact 1", { ok: false, error: { line: 1, messageFa: "بخش اضافه" } } as never), false);
    assert.equal(
      isUnsupportedByLocalChecker("theorem x : True := by\n  omega", {
        ok: false,
        error: { line: 1, messageFa: "بخش اضافه" },
      } as never),
      true
    );
    assert.equal(
      isUnsupportedByLocalChecker("theorem x : True := by\n  exact 1", {
        ok: false,
        error: { line: 1, messageFa: "شناخته نشد یا پشتیبانی نمی‌شود" },
      } as never),
      true
    );
  });
});
