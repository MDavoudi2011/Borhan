import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { POST as checkPOST } from "@/app/api/lean/check/route";
import { GET as warmupGET } from "@/app/api/lean/warmup/route";
import { apiRequest, readJson, uniqueIp } from "../helpers/api";
import { stubServerDeps } from "../helpers/server-deps";

const validLessonPayload = { code: "theorem t : True := by trivial", mode: "lesson", slug: "intro", stepId: "s1" };

function stubs(overrides: Record<string, any> = {}) {
  const calls: { verify: any[]; starters: any[]; warmups: any[]; scheduled: Array<() => Promise<void> | void>; dynamic: number } = {
    verify: [],
    starters: [],
    warmups: [],
    scheduled: [],
    dynamic: 0,
  };
  const restore = stubServerDeps({
    resolveAuthoritativeStarter: async (input: any) => {
      calls.starters.push(input);
      return { status: "ok", starterCode: "theorem t : True := by sorry" };
    },
    verifyHybrid: async (code: string, options: any) => {
      calls.verify.push({ code, options });
      return { ok: true, goals: [], messages: [] };
    },
    warmupRunnerIfDue: async (...args: any[]) => {
      calls.warmups.push(args);
      return true;
    },
    scheduleAfter: (task: any) => {
      calls.scheduled.push(task);
    },
    markDynamic: async () => {
      calls.dynamic += 1;
    },
    ...overrides,
  });
  return { calls, restore };
}

describe("POST /api/lean/check", () => {
  it("verifies a valid lesson request and passes authoritative starter code", async () => {
    const { calls, restore } = stubs();
    try {
      const res = await checkPOST(apiRequest("/api/lean/check", { method: "POST", body: validLessonPayload, ip: uniqueIp("ok") }));
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      assert.deepEqual(await readJson(res), { ok: true, goals: [], messages: [] });
      assert.deepEqual(calls.starters[0], { mode: "lesson", slug: "intro", stepId: "s1", challengeId: undefined });
      assert.equal(calls.verify[0].options.expectedStarterCode, "theorem t : True := by sorry");
      assert.equal(calls.verify[0].options.timeoutMs, 8000);
      assert.equal(calls.scheduled.length, 0);
    } finally {
      restore();
    }
  });

  it("omits expected starter for community mode and schedules warmup on fallback", async () => {
    let onFallback: (() => void) | undefined;
    const { calls, restore } = stubs({
      verifyHybrid: async (_code: string, options: any) => {
        onFallback = options.onFallback;
        return { ok: false, error: "unavailable" };
      },
    });
    try {
      const res = await checkPOST(apiRequest("/api/lean/check", { method: "POST", body: { code: "theorem c : True := by trivial", mode: "community" }, ip: uniqueIp("comm") }));
      assert.equal(res.status, 200);
      assert.deepEqual(await readJson(res), { ok: false, error: "unavailable" });
      assert.equal(calls.starters[0].mode, "community");
      assert.ok(onFallback);
      onFallback!();
      assert.equal(calls.scheduled.length, 1);
      await calls.scheduled[0]();
      assert.deepEqual(calls.warmups[0], [30000, 15000]);
    } finally {
      restore();
    }
  });

  it("rejects invalid JSON, oversized bodies and schema violations with 400/413", async () => {
    const { restore } = stubs();
    try {
      const badJson = await checkPOST(apiRequest("/api/lean/check", { method: "POST", rawBody: "{not-json", ip: uniqueIp("json") }));
      assert.equal(badJson.status, 400);

      const oversized = await checkPOST(apiRequest("/api/lean/check", {
        method: "POST",
        rawBody: JSON.stringify(validLessonPayload),
        headers: { "content-length": "300000" },
        ip: uniqueIp("big"),
      }));
      assert.equal(oversized.status, 413);

      const cases: unknown[] = [
        {},
        { ...validLessonPayload, mode: "bogus" },
        { code: "x", mode: "lesson" },
        { code: "x", mode: "lesson", slug: "intro" },
        { code: "x", mode: "lesson", stepId: "s1" },
        { code: "x", mode: "practice" },
        { code: "x", mode: "practice", slug: "a", challengeId: "11111111-1111-4111-8111-111111111111" },
        { code: "x", mode: "practice", challengeId: "not-uuid" },
      ];
      for (const payload of cases) {
        const res = await checkPOST(apiRequest("/api/lean/check", { method: "POST", body: payload, ip: uniqueIp("schema") }));
        assert.equal(res.status, 400, JSON.stringify(payload));
        assert.ok((await readJson<{ error: string }>(res)).error.length > 0);
      }

      const multibyte = { ...validLessonPayload, code: "آ".repeat(9000) };
      const tooBig = await checkPOST(apiRequest("/api/lean/check", { method: "POST", body: multibyte, ip: uniqueIp("mb") }));
      assert.equal(tooBig.status, 400);
      assert.ok((await readJson<{ error: string }>(tooBig)).error.includes("۱۶"));
    } finally {
      restore();
    }
  });

  it("maps starter not-found to 400, unavailable to 503 and errors to 500", async () => {
    let restore = stubs({ resolveAuthoritativeStarter: async () => ({ status: "not-found" }) }).restore;
    try {
      const res = await checkPOST(apiRequest("/api/lean/check", { method: "POST", body: validLessonPayload, ip: uniqueIp("nf") }));
      assert.equal(res.status, 400);
    } finally { restore(); }

    restore = stubs({ resolveAuthoritativeStarter: async () => ({ status: "unavailable" }) }).restore;
    try {
      const res = await checkPOST(apiRequest("/api/lean/check", { method: "POST", body: validLessonPayload, ip: uniqueIp("un") }));
      assert.equal(res.status, 503);
    } finally { restore(); }

    restore = stubs({ resolveAuthoritativeStarter: async () => { throw new Error("secret-stack"); } }).restore;
    try {
      const res = await checkPOST(apiRequest("/api/lean/check", { method: "POST", body: validLessonPayload, ip: uniqueIp("err") }));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret-stack"));
    } finally { restore(); }
  });

  it("rate limits repeated requests with 429 and Retry-After", async () => {
    const { restore } = stubs();
    try {
      const ip = uniqueIp("rl");
      for (let i = 0; i < 25; i += 1) {
        const res = await checkPOST(apiRequest("/api/lean/check", { method: "POST", body: {}, ip }));
        assert.equal(res.status, 400);
      }
      const limited = await checkPOST(apiRequest("/api/lean/check", { method: "POST", body: validLessonPayload, ip }));
      assert.equal(limited.status, 429);
      assert.equal(limited.headers.get("Cache-Control"), "no-store, max-age=0");
      assert.ok(Number(limited.headers.get("Retry-After")) >= 1);
      assert.ok((await readJson<{ error: string }>(limited)).error.length > 0);
    } finally {
      restore();
    }
  });
});

describe("GET /api/lean/warmup", () => {
  it("returns ok without scheduling warmup when runner url is missing", async () => {
    const { calls, restore } = stubs({ getLeanRunnerConfig: () => ({ url: null, secret: null }) });
    try {
      const res = await warmupGET();
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      assert.deepEqual(await readJson(res), { status: "ok" });
      assert.equal(calls.dynamic, 1);
      assert.equal(calls.scheduled.length, 0);
    } finally {
      restore();
    }
  });

  it("schedules throttled warmup when runner url is configured", async () => {
    const { calls, restore } = stubs({ getLeanRunnerConfig: () => ({ url: "https://lean.test", secret: "s" }) });
    try {
      const res = await warmupGET();
      assert.equal(res.status, 200);
      assert.equal(calls.scheduled.length, 1);
      await calls.scheduled[0]();
      assert.deepEqual(calls.warmups[0], [180000, 15000]);
    } finally {
      restore();
    }
  });
});
