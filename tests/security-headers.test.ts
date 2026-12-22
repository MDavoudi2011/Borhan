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

  it("adds HSTS and upgrades requests in production over HTTPS", async () => {
    const previousNodeEnv = process.env.NODE_ENV;
    const previousSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    Object.assign(process.env, {
      NODE_ENV: "production",
      NEXT_PUBLIC_SITE_URL: "https://borhan.example",
    });
    try {
      const rules = await nextConfig.headers?.();
      const headers = new Map(rules?.[0]?.headers.map((h) => [h.key, h.value]));
      assert.equal(
        headers.get("Strict-Transport-Security"),
        "max-age=63072000; includeSubDomains; preload"
      );
      const csp = headers.get("Content-Security-Policy") ?? "";
      assert.match(csp, /upgrade-insecure-requests/);
      assert.doesNotMatch(csp, /'unsafe-eval'/);
    } finally {
      if (previousNodeEnv === undefined) delete (process.env as Record<string, string | undefined>).NODE_ENV;
      else Object.assign(process.env, { NODE_ENV: previousNodeEnv });
      if (previousSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
      else process.env.NEXT_PUBLIC_SITE_URL = previousSiteUrl;
    }
  });

  it("omits HSTS when the production site URL is plain HTTP", async () => {
    const previousNodeEnv = process.env.NODE_ENV;
    const previousSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    Object.assign(process.env, {
      NODE_ENV: "production",
      NEXT_PUBLIC_SITE_URL: "http://localhost:3100",
    });
    try {
      const rules = await nextConfig.headers?.();
      const headers = new Map(rules?.[0]?.headers.map((h) => [h.key, h.value]));
      assert.equal(headers.get("Strict-Transport-Security"), undefined);
      assert.doesNotMatch(
        headers.get("Content-Security-Policy") ?? "",
        /upgrade-insecure-requests/
      );
    } finally {
      if (previousNodeEnv === undefined) delete (process.env as Record<string, string | undefined>).NODE_ENV;
      else Object.assign(process.env, { NODE_ENV: previousNodeEnv });
      if (previousSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
      else process.env.NEXT_PUBLIC_SITE_URL = previousSiteUrl;
    }
  });
});
