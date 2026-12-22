import test from "node:test";
import assert from "node:assert/strict";
import { readJsonWithLimit } from "../src/lib/http/read-json";

test("reads valid JSON under the limit", async () => {
  const request = new Request("https://example.test", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ hello: "world" }),
  });
  const result = await readJsonWithLimit(request, 1024);
  assert.deepEqual(result, { ok: true, data: { hello: "world" } });
});

test("rejects oversized bodies with 413", async () => {
  const big = JSON.stringify({ data: "x".repeat(2000) });
  const declared = new Request("https://example.test", {
    method: "POST",
    headers: { "content-length": String(big.length) },
    body: big,
  });
  const r1 = await readJsonWithLimit(declared, 1024);
  assert.equal(r1.ok, false);
  assert.equal(r1.ok ? 0 : r1.status, 413);

  const streamed = new Request("https://example.test", { method: "POST", body: big });
  const r2 = await readJsonWithLimit(streamed, 1024);
  assert.equal(r2.ok, false);
  assert.equal(r2.ok ? 0 : r2.status, 413);
});

test("invalid JSON returns 400", async () => {
  const request = new Request("https://example.test", {
    method: "POST",
    body: "{not-json",
  });
  const result = await readJsonWithLimit(request, 1024);
  assert.equal(result.ok, false);
  assert.equal(result.ok ? 0 : result.status, 400);
});
