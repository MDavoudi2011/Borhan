import test from "node:test";
import assert from "node:assert/strict";
import {
  buildSafeNextPath,
  isApiPath,
  resolveRouteAccess,
} from "../src/lib/auth/route-guard";

test("unauthenticated access to guarded routes redirects to login with safe next", () => {
  for (const pathname of ["/learn", "/practice/foo", "/leaderboard", "/profile"]) {
    const decision = resolveRouteAccess({
      pathname,
      hasEnv: true,
      hasUser: false,
    });
    assert.deepEqual(decision, { type: "redirect", to: "/login", next: pathname });
  }
});

test("public app routes stay accessible to guests", () => {
  for (const pathname of [
    "/projects",
    "/projects/new",
    "/projects/my-lean-project",
    "/community",
    "/community/new",
    "/community/abc",
    "/u/some-user",
  ]) {
    assert.deepEqual(
      resolveRouteAccess({ pathname, hasEnv: true, hasUser: false }),
      { type: "next" }
    );
    assert.deepEqual(
      resolveRouteAccess({ pathname, hasEnv: true, hasUser: true, onboardingCompleted: false }),
      { type: "next" }
    );
  }
});

test("authenticated guard matrix depends on onboarding state", () => {
  assert.deepEqual(
    resolveRouteAccess({ pathname: "/learn", hasEnv: true, hasUser: true, onboardingCompleted: false }),
    { type: "redirect", to: "/onboarding" }
  );
  assert.deepEqual(
    resolveRouteAccess({ pathname: "/learn", hasEnv: true, hasUser: true, onboardingCompleted: null }),
    { type: "redirect", to: "/onboarding" }
  );
  assert.deepEqual(
    resolveRouteAccess({ pathname: "/learn", hasEnv: true, hasUser: true, onboardingCompleted: true }),
    { type: "next" }
  );
});

test("onboarding route matrix", () => {
  assert.deepEqual(
    resolveRouteAccess({ pathname: "/onboarding", hasEnv: true, hasUser: false }),
    { type: "redirect", to: "/login", next: "/onboarding" }
  );
  assert.deepEqual(
    resolveRouteAccess({ pathname: "/onboarding", hasEnv: true, hasUser: true, onboardingCompleted: false }),
    { type: "next" }
  );
  assert.deepEqual(
    resolveRouteAccess({ pathname: "/onboarding", hasEnv: true, hasUser: true, onboardingCompleted: true }),
    { type: "redirect", to: "/learn" }
  );
});

test("missing Supabase env fails closed on protected routes only", () => {
  for (const pathname of ["/learn", "/practice", "/leaderboard", "/profile", "/onboarding"]) {
    assert.deepEqual(
      resolveRouteAccess({ pathname, hasEnv: false, hasUser: false }),
      { type: "misconfigured" }
    );
  }
  assert.deepEqual(
    resolveRouteAccess({ pathname: "/", hasEnv: false, hasUser: false }),
    { type: "next" }
  );
});

test("api paths bypass the proxy auth guard", () => {
  for (const pathname of ["/api", "/api/lean/check", "/api/cron/daily-challenge"]) {
    assert.equal(isApiPath(pathname), true);
  }
  for (const pathname of ["/learn", "/api-docs", "/"]) {
    assert.equal(isApiPath(pathname), false);
  }
});

test("safe next path rejects protocol-relative and backslash payloads", () => {
  assert.equal(buildSafeNextPath("/learn/foo", "?x=1"), "/learn/foo?x=1");
  assert.equal(buildSafeNextPath("//evil.com", ""), null);
  assert.equal(buildSafeNextPath("/learn\\evil", ""), null);
  assert.equal(buildSafeNextPath("https://evil.com", ""), null);
});
