import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  pingLeanRunnerHealth,
  resetWarmupState,
  warmupRunnerIfDue,
} from "@/lib/lean/warmup";

const originalUrl = process.env.LEAN_RUNNER_URL;
const originalSecret = process.env.LEAN_RUNNER_SECRET;

function restoreEnv(): void {
  if (originalUrl === undefined) delete process.env.LEAN_RUNNER_URL;
  else process.env.LEAN_RUNNER_URL = originalUrl;
  if (originalSecret === undefined) delete process.env.LEAN_RUNNER_SECRET;
  else process.env.LEAN_RUNNER_SECRET = originalSecret;
}

describe("lean warmup", () => {
  beforeEach(() => {
    resetWarmupState();
    process.env.LEAN_RUNNER_URL = "https://runner.example.test/";
    process.env.LEAN_RUNNER_SECRET = "top-secret";
  });

  afterEach(() => {
    restoreEnv();
  });

  it("sends the runner bearer token to /health", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return new Response("ok", { status: 200 });
    }) as typeof fetch;

    const ok = await pingLeanRunnerHealth(1_000, undefined, fetchImpl);
    assert.equal(ok, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "https://runner.example.test/health");
    const headers = calls[0].init?.headers as Record<string, string>;
    assert.equal(headers.Authorization, "Bearer top-secret");
  });

  it("omits Authorization when no secret is configured", async () => {
    delete process.env.LEAN_RUNNER_SECRET;
    let capturedHeaders: Record<string, string> | undefined;
    const fetchImpl = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      capturedHeaders = init?.headers as Record<string, string>;
      return new Response("ok", { status: 200 });
    }) as typeof fetch;

    assert.equal(await pingLeanRunnerHealth(1_000, undefined, fetchImpl), true);
    assert.equal(capturedHeaders?.Authorization, undefined);
  });

  it("retries sooner after a failed warmup ping", async () => {
    const failFetch = (async () => new Response("unauthorized", { status: 401 })) as typeof fetch;
    const okFetch = (async () => new Response("ok", { status: 200 })) as typeof fetch;
    const t0 = 1_000_000;

    assert.equal(await warmupRunnerIfDue(60_000, 1_000, failFetch, t0), false);
    assert.equal(await warmupRunnerIfDue(60_000, 1_000, okFetch, t0 + 14_999), false);
    assert.equal(await warmupRunnerIfDue(60_000, 1_000, okFetch, t0 + 15_000), true);
    assert.equal(await warmupRunnerIfDue(60_000, 1_000, okFetch, t0 + 74_999), false);
    assert.equal(await warmupRunnerIfDue(60_000, 1_000, okFetch, t0 + 75_000), true);
  });
});