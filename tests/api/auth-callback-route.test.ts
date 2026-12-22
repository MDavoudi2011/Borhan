import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GET as callbackGET } from "@/app/auth/callback/route";
import { apiRequest } from "../helpers/api";
import { createMockSupabase } from "../helpers/supabase";
import { makeUser, stubServerDeps } from "../helpers/server-deps";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const ORIGIN = "https://borhan.test";

interface MockConfig {
  exchangeError?: any;
  verifyError?: any;
  user?: any;
  profile?: any;
  profileError?: any;
}

function callbackMock(config: MockConfig = {}) {
  const calls = {
    exchange: [] as string[],
    verify: [] as any[],
    getUser: 0,
  };
  const { client, fromLog } = createMockSupabase({
    from: {
      profiles: () => ({
        data: "profile" in config
          ? config.profile
          : { onboarding_completed: true },
        error: config.profileError ?? null,
      }),
    },
    auth: {
      exchangeCodeForSession: async (code: string) => {
        calls.exchange.push(code);
        return {
          data: config.exchangeError ? null : { session: { access_token: "t" } },
          error: config.exchangeError ?? null,
        };
      },
      verifyOtp: async (params: any) => {
        calls.verify.push(params);
        return {
          data: config.verifyError ? null : { session: { access_token: "t" } },
          error: config.verifyError ?? null,
        };
      },
      getUser: async () => {
        calls.getUser += 1;
        return {
          data: { user: "user" in config ? config.user : makeUser(USER_ID) },
          error: null,
        };
      },
    },
  });
  return { client, fromLog, calls };
}

function withClient(mock: { client: any }) {
  return stubServerDeps({
    createClient: async () => mock.client as never,
  });
}

function callback(query: string) {
  return callbackGET(apiRequest(`/auth/callback${query ? "?" + query : ""}`));
}

describe("GET /auth/callback", () => {
  it("exchanges an auth code and redirects to a safe next path for onboarded users", async () => {
    const mock = callbackMock();
    const restore = withClient(mock);
    try {
      const res = await callback("code=abc123&next=" + encodeURIComponent("/practice/workspace?x=1"));
      assert.equal(res.status, 307);
      assert.equal(res.headers.get("location"), ORIGIN + "/practice/workspace?x=1");
      assert.deepEqual(mock.calls.exchange, ["abc123"]);
      assert.deepEqual(mock.calls.verify, []);
      assert.equal(mock.calls.getUser, 1);
      const profilesQuery = mock.fromLog.find((e) => e.table === "profiles")!.query;
      assert.ok(profilesQuery.ops.some((o) => o.op === "select" && o.args[0] === "onboarding_completed"));
      assert.ok(profilesQuery.ops.some((o) => o.op === "eq" && o.args[0] === "id" && o.args[1] === USER_ID));
    } finally { restore(); }
  });

  it("redirects to the default /learn destination when next is missing", async () => {
    const mock = callbackMock();
    const restore = withClient(mock);
    try {
      const res = await callback("code=abc123");
      assert.equal(res.status, 307);
      assert.equal(res.headers.get("location"), ORIGIN + "/learn");
    } finally { restore(); }
  });

  it("skips profile lookup for the /reset-password destination", async () => {
    const mock = callbackMock();
    const restore = withClient(mock);
    try {
      const res = await callback("code=abc123&next=" + encodeURIComponent("/reset-password"));
      assert.equal(res.status, 307);
      assert.equal(res.headers.get("location"), ORIGIN + "/reset-password");
      assert.equal(mock.calls.getUser, 0);
      assert.equal(mock.fromLog.filter((e) => e.table === "profiles").length, 0);
    } finally { restore(); }
  });

  it("sends users without a completed profile to onboarding", async () => {
    for (const profile of [undefined, null, { onboarding_completed: false }]) {
      const config: MockConfig = profile === undefined
        ? { profile: undefined }
        : { profile };
      const mock = callbackMock({ ...config, ...(profile === undefined ? { profile: null } : {}) });
      const restore = withClient(mock);
      try {
        const res = await callback("code=abc123&next=" + encodeURIComponent("/learn/foo"));
        assert.equal(res.status, 307);
        assert.equal(res.headers.get("location"), ORIGIN + "/onboarding");
      } finally { restore(); }
    }
  });

  it("falls back to /learn instead of /onboarding when no user is returned", async () => {
    const mock = callbackMock({ user: null });
    const restore = withClient(mock);
    try {
      const res = await callback("code=abc123&next=" + encodeURIComponent("/profile"));
      assert.equal(res.status, 307);
      assert.equal(res.headers.get("location"), ORIGIN + "/profile");
      assert.equal(mock.calls.getUser, 1);
      assert.equal(mock.fromLog.filter((e) => e.table === "profiles").length, 0);
    } finally { restore(); }
  });

  it("sanitizes external, protocol-relative, backslash and CRLF next paths", async () => {
    const payloads = [
      "https://evil.test/steal",
      "//evil.test/steal",
      "/\\evil.test",
      "/learn\r\nSet-Cookie: x=1",
      "/learn\nnext",
      "javascript:alert(1)",
      "not-a-path",
    ];
    for (const payload of payloads) {
      const mock = callbackMock();
      const restore = withClient(mock);
      try {
        const res = await callback("code=abc123&next=" + encodeURIComponent(payload));
        assert.equal(res.status, 307);
        assert.equal(res.headers.get("location"), ORIGIN + "/learn", payload);
      } finally { restore(); }
    }
  });

  it("redirects to the error page when code exchange fails", async () => {
    const mock = callbackMock({ exchangeError: { message: "invalid grant" } });
    const restore = withClient(mock);
    try {
      const res = await callback("code=bad&next=" + encodeURIComponent("/profile"));
      assert.equal(res.status, 307);
      assert.equal(res.headers.get("location"), ORIGIN + "/login?error=auth_callback_failed");
      assert.deepEqual(mock.calls.exchange, ["bad"]);
      assert.equal(mock.calls.getUser, 0);
      assert.equal(mock.fromLog.filter((e) => e.table === "profiles").length, 0);
    } finally { restore(); }
  });

  it("verifies token_hash for every allowed OTP type", async () => {
    for (const type of ["signup", "email", "recovery", "invite", "magiclink", "email_change"]) {
      const mock = callbackMock();
      const restore = withClient(mock);
      try {
        const res = await callback(
          `token_hash=hash-${type}&type=${type}&next=${encodeURIComponent("/practice")}`
        );
        assert.equal(res.status, 307, type);
        assert.equal(res.headers.get("location"), ORIGIN + "/practice", type);
        assert.deepEqual(mock.calls.verify, [{ type, token_hash: `hash-${type}` }], type);
        assert.deepEqual(mock.calls.exchange, [], type);
      } finally { restore(); }
    }
  });

  it("rejects unsupported OTP types, missing params and verify failures", async () => {
    for (const query of [
      "token_hash=hash&type=totp",
      "token_hash=hash&type=unknown",
      "token_hash=hash",
      "type=signup",
      "",
    ]) {
      const mock = callbackMock();
      const restore = withClient(mock);
      try {
        const res = await callback(query);
        assert.equal(res.status, 307, query);
        assert.equal(res.headers.get("location"), ORIGIN + "/login?error=auth_callback_failed", query);
        assert.deepEqual(mock.calls.verify, [], query);
        assert.deepEqual(mock.calls.exchange, [], query);
      } finally { restore(); }
    }

    const failed = callbackMock({ verifyError: { message: "expired" } });
    const restore = withClient(failed);
    try {
      const res = await callback("token_hash=hash&type=signup");
      assert.equal(res.headers.get("location"), ORIGIN + "/login?error=auth_callback_failed");
      assert.deepEqual(failed.calls.verify, [{ type: "signup", token_hash: "hash" }]);
    } finally { restore(); }
  });

  it("prefers the code flow when both code and token_hash are present", async () => {
    const mock = callbackMock();
    const restore = withClient(mock);
    try {
      const res = await callback("code=abc123&token_hash=hash&type=signup");
      assert.equal(res.status, 307);
      assert.equal(res.headers.get("location"), ORIGIN + "/learn");
      assert.deepEqual(mock.calls.exchange, ["abc123"]);
      assert.deepEqual(mock.calls.verify, []);
    } finally { restore(); }
  });

  it("does not leak raw auth error details in the redirect", async () => {
    const mock = callbackMock({
      exchangeError: { message: "sensitive-internal-detail" },
    });
    const restore = withClient(mock);
    try {
      const res = await callback("code=bad");
      const location = res.headers.get("location") ?? "";
      assert.equal(location, ORIGIN + "/login?error=auth_callback_failed");
      assert.equal(location.includes("sensitive-internal-detail"), false);
    } finally { restore(); }
  });
});
