import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { AUTH_COPY } from "@/data/auth";
import {
  requestPasswordReset,
  resendSignupOtp,
  submitEmailAuth,
  validateEmailPassword,
  verifySignupOtp,
} from "@/lib/supabase/auth-actions";
import { setClientFactoryForTests } from "@/lib/supabase/client";
import { createMockSupabase } from "../helpers/supabase";

const originalWindow = (globalThis as Record<string, unknown>).window;

beforeEach(() => {
  (globalThis as Record<string, unknown>).window = {
    location: { origin: "https://borhan.test" },
  };
});

afterEach(() => {
  setClientFactoryForTests(null);
  if (originalWindow === undefined) delete (globalThis as Record<string, unknown>).window;
  else (globalThis as Record<string, unknown>).window = originalWindow;
});

describe("validateEmailPassword", () => {
  it("validates email and password per mode", () => {
    assert.equal(validateEmailPassword("login", "  ", "secret"), AUTH_COPY.validation.emailRequired);
    assert.equal(validateEmailPassword("login", "bad", "secret"), AUTH_COPY.validation.emailInvalid);
    assert.equal(validateEmailPassword("login", "a@b.co", ""), AUTH_COPY.validation.passwordRequired);
    assert.equal(validateEmailPassword("signup", "a@b.co", "short"), AUTH_COPY.validation.passwordTooShort);
    assert.equal(validateEmailPassword("signup", "a@b.co", "longenough"), null);
    assert.equal(validateEmailPassword("login", " a@b.co ", "123"), null);
  });
});

describe("submitEmailAuth", () => {
  it("returns validation errors before creating a client", async () => {
    setClientFactoryForTests(() => {
      throw new Error("should not be called");
    });
    const result = await submitEmailAuth({ mode: "signup", email: "a@b.co", password: "short" });
    assert.deepEqual(result, { kind: "error", message: AUTH_COPY.validation.passwordTooShort });
  });

  it("logs in and reports onboarding status", async () => {
    const mock = createMockSupabase({
      auth: {
        signInWithPassword: async () => ({
          data: { user: { id: "user-1" }, session: { access_token: "t" } },
          error: null,
        }),
      },
      from: { profiles: { data: { onboarding_completed: false }, error: null } },
    });
    setClientFactoryForTests(() => mock.client as never);

    const result = await submitEmailAuth({
      mode: "login",
      email: " user@test.dev ",
      password: "secret123",
    });
    assert.deepEqual(result, { kind: "authenticated", needsOnboarding: true });
    assert.equal(mock.fromLog[0].table, "profiles");
    assert.ok(mock.fromLog[0].query.ops.some((op) => op.op === "select" && op.args[0] === "onboarding_completed"));
    assert.ok(mock.fromLog[0].query.ops.some((op) => op.op === "eq" && op.args[0] === "id" && op.args[1] === "user-1"));
  });

  it("treats a missing profile as needing onboarding and completed profile as ready", async () => {
    const first = createMockSupabase({
      auth: {
        signInWithPassword: async () => ({ data: { user: { id: "u" } }, error: null }),
      },
      from: { profiles: { data: null, error: null } },
    });
    setClientFactoryForTests(() => first.client as never);
    assert.deepEqual(
      await submitEmailAuth({ mode: "login", email: "a@b.co", password: "secret123" }),
      { kind: "authenticated", needsOnboarding: true }
    );

    const second = createMockSupabase({
      auth: {
        signInWithPassword: async () => ({ data: { user: { id: "u" } }, error: null }),
      },
      from: { profiles: { data: { onboarding_completed: true }, error: null } },
    });
    setClientFactoryForTests(() => second.client as never);
    assert.deepEqual(
      await submitEmailAuth({ mode: "login", email: "a@b.co", password: "secret123" }),
      { kind: "authenticated", needsOnboarding: false }
    );
  });

  it("maps unconfirmed email and other login errors", async () => {
    const unconfirmed = createMockSupabase({
      auth: {
        signInWithPassword: async () => ({ data: {}, error: { message: "Email not confirmed" } }),
      },
    });
    setClientFactoryForTests(() => unconfirmed.client as never);
    const result = await submitEmailAuth({ mode: "login", email: "a@b.co", password: "secret123" });
    assert.equal(result.kind, "error");
    if (result.kind === "error") assert.equal(result.isUnconfirmedEmail, true);

    const invalid = createMockSupabase({
      auth: {
        signInWithPassword: async () => ({ data: {}, error: { message: "Invalid login credentials" } }),
      },
    });
    setClientFactoryForTests(() => invalid.client as never);
    const invalidResult = await submitEmailAuth({ mode: "login", email: "a@b.co", password: "secret123" });
    assert.equal(invalidResult.kind, "error");
    if (invalidResult.kind === "error") {
      assert.match(invalidResult.message, /ایمیل یا رمز عبور نادرست/);
      assert.equal(invalidResult.isUnconfirmedEmail, false);
    }
  });

  it("signs up, sanitizes redirect target and detects duplicate identities", async () => {
    let signUpArgs: Record<string, unknown> | undefined;
    const created = createMockSupabase({
      auth: {
        signUp: async (args: Record<string, unknown>) => {
          signUpArgs = args;
          return { data: { user: { identities: [{ id: "i" }] }, session: null }, error: null };
        },
      },
    });
    setClientFactoryForTests(() => created.client as never);

    const pending = await submitEmailAuth({
      mode: "signup",
      email: "new@test.dev",
      password: "secret123",
      displayName: "  Ali  ",
      nextPath: "https://evil.test/x",
    });
    assert.deepEqual(pending, { kind: "require_otp", email: "new@test.dev" });
    assert.ok(signUpArgs);
    const options = signUpArgs?.options as { emailRedirectTo: string; data?: { full_name?: string } };
    assert.equal(options.emailRedirectTo, "https://borhan.test/auth/callback?next=%2Flearn");
    assert.deepEqual(options.data, { full_name: "Ali" });

    const duplicate = createMockSupabase({
      auth: {
        signUp: async () => ({ data: { user: { identities: [] }, session: null }, error: null }),
      },
    });
    setClientFactoryForTests(() => duplicate.client as never);
    assert.deepEqual(
      await submitEmailAuth({ mode: "signup", email: "dup@test.dev", password: "secret123" }),
      { kind: "error", message: AUTH_COPY.alreadyRegisteredError }
    );

    const immediate = createMockSupabase({
      auth: {
        signUp: async () => ({
          data: { user: { identities: [{ id: "i" }] }, session: { access_token: "t" } },
          error: null,
        }),
      },
    });
    setClientFactoryForTests(() => immediate.client as never);
    assert.deepEqual(
      await submitEmailAuth({ mode: "signup", email: "now@test.dev", password: "secret123" }),
      { kind: "authenticated", needsOnboarding: true }
    );
  });

  it("maps signup errors and unexpected exceptions", async () => {
    const errored = createMockSupabase({
      auth: {
        signUp: async () => ({ data: {}, error: { message: "User already registered" } }),
      },
    });
    setClientFactoryForTests(() => errored.client as never);
    const signupError = await submitEmailAuth({ mode: "signup", email: "a@b.co", password: "secret123" });
    assert.equal(signupError.kind, "error");
    if (signupError.kind === "error") assert.match(signupError.message, /از قبل وجود دارد/);

    setClientFactoryForTests(() => {
      throw new Error("network down");
    });
    const thrown = await submitEmailAuth({ mode: "login", email: "a@b.co", password: "secret123" });
    assert.equal(thrown.kind, "error");
    if (thrown.kind === "error") assert.match(thrown.message, /خطایی در ارتباط با سرور/);
  });
});

describe("OTP and password reset helpers", () => {
  it("verifySignupOtp returns null on success and maps errors/throws", async () => {
    let called: unknown;
    const ok = createMockSupabase({
      auth: {
        verifyOtp: async (args: unknown) => {
          called = args;
          return { data: {}, error: null };
        },
      },
    });
    setClientFactoryForTests(() => ok.client as never);
    assert.equal(await verifySignupOtp("a@b.co", "123456"), null);
    assert.deepEqual(called, { email: "a@b.co", token: "123456", type: "signup" });

    const bad = createMockSupabase({
      auth: { verifyOtp: async () => ({ data: {}, error: { message: "Token has expired" } }) },
    });
    setClientFactoryForTests(() => bad.client as never);
    assert.match((await verifySignupOtp("a@b.co", "000000")) ?? "", /نامعتبر یا منقضی/);

    setClientFactoryForTests(() => {
      throw new Error("boom");
    });
    assert.match((await verifySignupOtp("a@b.co", "000000")) ?? "", /خطایی در ارتباط با سرور/);
  });

  it("resendSignupOtp sends to callback and maps errors", async () => {
    let args: { type?: string; email?: string; options?: { emailRedirectTo?: string } } = {};
    const ok = createMockSupabase({
      auth: {
        resend: async (input: typeof args) => {
          args = input;
          return { error: null };
        },
      },
    });
    setClientFactoryForTests(() => ok.client as never);
    assert.equal(await resendSignupOtp("a@b.co"), null);
    assert.equal(args.type, "signup");
    assert.equal(args.email, "a@b.co");
    assert.equal(args.options?.emailRedirectTo, "https://borhan.test/auth/callback?next=/learn");

    const bad = createMockSupabase({
      auth: { resend: async () => ({ error: { message: "rate limit exceeded" } }) },
    });
    setClientFactoryForTests(() => bad.client as never);
    assert.match((await resendSignupOtp("a@b.co")) ?? "", /تعداد درخواست/);
  });

  it("requestPasswordReset validates email and builds the recovery redirect", async () => {
    setClientFactoryForTests(() => {
      throw new Error("should not be called");
    });
    assert.equal(await requestPasswordReset("  "), AUTH_COPY.validation.emailRequired);
    assert.equal(await requestPasswordReset("nope"), AUTH_COPY.validation.emailInvalid);

    let args: { redirectTo?: string } = {};
    const ok = createMockSupabase({
      auth: {
        resetPasswordForEmail: async (_email: string, input: { redirectTo?: string }) => {
          args = input;
          return { error: null };
        },
      },
    });
    setClientFactoryForTests(() => ok.client as never);
    assert.equal(await requestPasswordReset(" a@b.co "), null);
    assert.equal(args.redirectTo, "https://borhan.test/auth/callback?next=/reset-password");

    const bad = createMockSupabase({
      auth: { resetPasswordForEmail: async () => ({ error: { message: "Unable to validate email address: invalid format" } }) },
    });
    setClientFactoryForTests(() => bad.client as never);
    assert.match((await requestPasswordReset("a@b.co")) ?? "", /ایمیل واردشده معتبر نیست/);

    setClientFactoryForTests(() => {
      throw new Error("boom");
    });
    assert.match((await requestPasswordReset("a@b.co")) ?? "", /خطایی در ارتباط با سرور/);
  });
});
