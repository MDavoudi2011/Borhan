import test from "node:test";
import assert from "node:assert/strict";
import {
  checkRateLimit,
  checkUserRateLimit,
  getClientIpKey,
  rateLimitHeaders,
  resetRateLimitBuckets,
} from "../src/lib/lean/rate-limit";

test("rotating first X-Forwarded-For hops does not reset the bucket", () => {
  resetRateLimitBuckets();
  const seen = new Set<string>();
  for (let i = 1; i <= 3; i++) {
    const req = new Request("https://example.test/api", {
      headers: { "x-forwarded-for": `10.0.0.${i}, 203.0.113.9` },
    });
    seen.add(getClientIpKey(req, "check"));
  }
  assert.deepEqual([...seen], ["check:ip:203.0.113.9"]);
});

test("rate limit scopes are independent per route", () => {
  resetRateLimitBuckets();
  const headers = { "x-real-ip": "203.0.113.10" };
  const checkKey = getClientIpKey(new Request("https://example.test", { headers }), "lean-check");
  const verifyKey = getClientIpKey(new Request("https://example.test", { headers }), "project-verify");
  assert.notEqual(checkKey, verifyKey);
  assert.equal(checkRateLimit(checkKey, { maxRequests: 1, now: 1_000 }).allowed, true);
  assert.equal(checkRateLimit(checkKey, { maxRequests: 1, now: 1_001 }).allowed, false);
  assert.equal(checkRateLimit(verifyKey, { maxRequests: 1, now: 1_001 }).allowed, true);
});

test("per-user buckets are isolated per user and scope", () => {
  resetRateLimitBuckets();
  const opts = { maxRequests: 2, now: 5_000 };
  assert.equal(checkUserRateLimit("answers-create", "u1", opts).allowed, true);
  assert.equal(checkUserRateLimit("answers-create", "u1", opts).allowed, true);
  const blocked = checkUserRateLimit("answers-create", "u1", opts);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSec, 60);
  assert.deepEqual(rateLimitHeaders(blocked), { "Retry-After": "60" });
  assert.equal(checkUserRateLimit("answers-create", "u2", opts).allowed, true);
  assert.equal(checkUserRateLimit("lean-verify", "u1", opts).allowed, true);
});

test("distinct auth sessions get distinct buckets without IP headers", () => {
  const a = new Request("https://example.test", {
    headers: { cookie: "sb-local-auth-token=session-a" },
  });
  const b = new Request("https://example.test", {
    headers: { cookie: "sb-local-auth-token=session-b" },
  });
  const keyA = getClientIpKey(a, "check");
  const keyB = getClientIpKey(b, "check");
  assert.notEqual(keyA, keyB);
  assert.ok(keyA.startsWith("check:session:"));
  assert.ok(!keyA.includes("session-a"));
});
