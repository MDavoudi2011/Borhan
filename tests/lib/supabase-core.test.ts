import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { getSupabaseEnv, requireSupabaseEnv } from "@/lib/supabase/env";
import { mapSupabaseAuthError } from "@/lib/supabase/auth-errors";
import { createClient as createBrowserClient, setClientFactoryForTests } from "@/lib/supabase/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ENV_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;
const saved: Record<string, string | undefined> = {};
for (const key of ENV_KEYS) saved[key] = process.env[key];

function setEnv(patch: Partial<Record<(typeof ENV_KEYS)[number], string | undefined>>) {
  for (const key of ENV_KEYS) {
    const value = patch[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

afterEach(() => {
  setClientFactoryForTests(null);
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

describe("supabase env", () => {
  it("returns null unless both url and anon key are present", () => {
    setEnv({});
    assert.equal(getSupabaseEnv(), null);
    setEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.test" });
    assert.equal(getSupabaseEnv(), null);
    setEnv({ NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" });
    assert.equal(getSupabaseEnv(), null);
    setEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.test", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" });
    assert.deepEqual(getSupabaseEnv(), { url: "https://x.test", anonKey: "anon" });
  });

  it("requireSupabaseEnv throws an actionable error when missing", () => {
    setEnv({});
    assert.throws(() => requireSupabaseEnv(), /Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY\./);
  });
});

describe("mapSupabaseAuthError", () => {
  it("maps known Supabase error messages to Persian copy", () => {
    const cases: Array<[string | null | undefined, RegExp, boolean]> = [
      ["Email not confirmed", /تأیید نشده/, true],
      ["Invalid login credentials", /ایمیل یا رمز عبور نادرست/, false],
      ["invalid_credentials", /ایمیل یا رمز عبور نادرست/, false],
      ["User already registered", /از قبل وجود دارد/, false],
      ["Token has expired", /نامعتبر یا منقضی/, false],
      ["invalid OTP", /نامعتبر یا منقضی/, false],
      ["too many requests", /تعداد درخواست/, false],
      ["Password should be at least 8 characters", /۸ کاراکتر/, false],
      ["Unable to validate email address: invalid format", /ایمیل واردشده معتبر نیست/, false],
      ["Provider is not enabled", /گوگل/, false],
    ];
    for (const [raw, pattern, unconfirmed] of cases) {
      const mapped = mapSupabaseAuthError(raw);
      assert.match(mapped.message, pattern);
      assert.equal(mapped.isUnconfirmedEmail, unconfirmed);
    }
  });

  it("falls back to a generic server error", () => {
    for (const raw of [undefined, null, "", "something else"]) {
      const mapped = mapSupabaseAuthError(raw);
      assert.match(mapped.message, /خطایی در ارتباط با سرور/);
      assert.equal(mapped.isUnconfirmedEmail, false);
    }
  });
});

describe("browser supabase client", () => {
  it("uses the injected factory and restores the default when cleared", () => {
    const fake = { marker: "fake" } as never;
    setClientFactoryForTests(() => fake);
    assert.equal(createBrowserClient(), fake);
    assert.equal(createBrowserClient(), fake);

    setClientFactoryForTests(null);
    setEnv({});
    assert.throws(() => createBrowserClient(), /Missing NEXT_PUBLIC_SUPABASE_URL/);
  });
});

describe("admin supabase client", () => {
  it("requires url and service role key", () => {
    setEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.test" });
    assert.throws(() => createAdminClient(), /Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY\./);
    setEnv({ SUPABASE_SERVICE_ROLE_KEY: "service" });
    assert.throws(() => createAdminClient(), /Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY\./);
  });

  it("builds a non-persisting client when configured", () => {
    setEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
    });
    const client = createAdminClient() as unknown as { supabaseUrl: string; supabaseKey: string };
    assert.equal(client.supabaseUrl, "https://x.supabase.co");
    assert.equal(client.supabaseKey, "service-role-key");
  });
});

describe("server supabase client", () => {
  it("throws without env before touching cookies", () => {
    setEnv({});
    assert.throws(
      () => createServerSupabaseClient({ getAll: () => [], set: () => {} } as never),
      /Missing NEXT_PUBLIC_SUPABASE_URL/
    );
  });

  it("reads cookies and swallows cookie write failures in Server Components", async () => {
    setEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
    });
    let getAllCalls = 0;
    let setCalls = 0;
    const client = createServerSupabaseClient({
      getAll() {
        getAllCalls += 1;
        return [];
      },
      set() {
        setCalls += 1;
        throw new Error("Cookies can only be modified in a Server Action");
      },
    } as never);

    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          access_token: "access",
          refresh_token: "refresh",
          token_type: "bearer",
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          user: { id: "u1", email: "u@test.dev", aud: "authenticated" },
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )) as typeof fetch;
    try {
      const result = await client.auth.signInWithPassword({ email: "u@test.dev", password: "secret123" });
      assert.equal(result.error, null);
      assert.ok(getAllCalls >= 1);
      assert.ok(setCalls >= 1);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
