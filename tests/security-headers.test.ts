import assert from "node:assert/strict";
import { describe, it } from "node:test";
import nextConfig from "../next.config";

describe("security headers", () => {
  it("disables the X-Powered-By header", () => {
    assert.equal(nextConfig.poweredByHeader, false);
  });

  it("applies baseline headers to every route", async () => {
    const rules = await nextConfig.headers?.();
    assert.ok(rules && rules.length > 0);

    for (const rule of rules) {
      assert.equal(rule.source, "/(.*)");
      const headers = new Map(rule.headers.map((h) => [h.key, h.value]));

      assert.equal(headers.get("X-Content-Type-Options"), "nosniff");
      assert.equal(headers.get("X-Frame-Options"), "DENY");
      assert.equal(
        headers.get("Referrer-Policy"),
        "strict-origin-when-cross-origin"
      );
      assert.match(headers.get("Permissions-Policy") ?? "", /camera=\(\)/);

      const csp = headers.get("Content-Security-Policy") ?? "";
      assert.match(csp, /default-src 'self'/);
      assert.match(csp, /frame-ancestors 'none'/);
      assert.match(csp, /object-src 'none'/);
      assert.match(csp, /base-uri 'self'/);
      assert.match(csp, /form-action 'self'/);
      assert.match(csp, /style-src 'self' 'unsafe-inline'/);
      assert.match(csp, /font-src 'self' data:/);
      assert.match(csp, /connect-src[^;]*https:\/\/\*\.supabase\.co/);
    }
  });
});
