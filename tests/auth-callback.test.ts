import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveSafeAuthRedirectUrl } from "@/lib/auth/route-guard";

const ORIGIN = "https://app.example";

describe("resolveSafeAuthRedirectUrl", () => {
  it("accepts same-origin relative paths and preserves queries", () => {
    assert.equal(resolveSafeAuthRedirectUrl("/learn", ORIGIN), "https://app.example/learn");
    assert.equal(
      resolveSafeAuthRedirectUrl("/learn?x=1", ORIGIN),
      "https://app.example/learn?x=1"
    );
    assert.equal(
      resolveSafeAuthRedirectUrl("/reset-password", ORIGIN),
      "https://app.example/reset-password"
    );
  });

  it("falls back to /learn for missing, external or malformed next params", () => {
    const fallback = "https://app.example/learn";
    const payloads = [
      null,
      "",
      "https://evil.example/steal",
      "//evil.example/steal",
      "/\\evil.example",
      "/learn\r\nSet-Cookie: x=1",
      "javascript:alert(1)",
      "not-a-path",
    ];
    for (const payload of payloads) {
      assert.equal(resolveSafeAuthRedirectUrl(payload, ORIGIN), fallback);
    }
  });
});
