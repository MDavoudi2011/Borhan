import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  ALLOWED_AVATAR_TYPES,
  MAX_AVATAR_BYTES,
  formatPersianJoinDate,
  hasEmailPasswordIdentity,
  performProfileSave,
  removeAvatarObject,
  saveProfileChanges,
  updateAccountPassword,
  uploadAvatarFile,
  validateAvatarFile,
} from "@/lib/supabase/profile-actions";
import {
  performOnboardingSubmit,
  submitOnboardingProfile,
} from "@/lib/supabase/onboarding-actions";
import { setClientFactoryForTests } from "@/lib/supabase/client";

afterEach(() => setClientFactoryForTests(null));

interface FakeOptions {
  previousProfile?: { display_name: string | null; avatar_url: string | null } | null;
  upsertErrors?: Array<unknown>;
  uploadError?: unknown;
  authUpdateError?: string | null;
  rpcError?: unknown;
  throwOnFrom?: boolean;
  throwOnRpc?: boolean;
  throwOnUpsert?: boolean;
  throwOnUpload?: boolean;
  throwOnRemove?: boolean;
}

function createFakeClient(options: FakeOptions = {}) {
  const uploads: Array<{ path: string; file: File; opts: unknown }> = [];
  const removed: string[][] = [];
  const upserts: Record<string, unknown>[] = [];
  const rpcCalls: Array<{ name: string; args: unknown }> = [];
  const authUpdates: unknown[] = [];
  let upsertCount = 0;
  let throwOnUpsert: boolean | undefined = options.throwOnUpsert;

  const client = {
    storage: {
      from: () => ({
        upload: async (path: string, file: File, opts: unknown) => {
          if (options.throwOnUpload) throw new Error("storage exploded");
          uploads.push({ path, file, opts });
          return { error: options.uploadError ?? null };
        },
        getPublicUrl: (path: string) => ({ data: { publicUrl: `https://cdn.test/avatars/${path}` } }),
        remove: async (paths: string[]) => {
          if (options.throwOnRemove) throw new Error("remove exploded");
          removed.push(paths);
          return { error: null };
        },
      }),
    },
    from: () => {
      if (options.throwOnFrom) throw new Error("db exploded");
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: options.previousProfile ?? null, error: null }),
          }),
        }),
        upsert: async (row: Record<string, unknown>) => {
          upserts.push(row);
          upsertCount += 1;
          if (throwOnUpsert) throw new Error("upsert threw");
          const error = options.upsertErrors?.[upsertCount - 1] ?? null;
          return { error };
        },
      };
    },
    auth: {
      updateUser: async (payload: unknown) => {
        authUpdates.push(payload);
        return { error: options.authUpdateError ? { message: options.authUpdateError } : null };
      },
    },
    rpc: async (name: string, args: unknown) => {
      if (options.throwOnRpc) throw new Error("rpc exploded");
      rpcCalls.push({ name, args });
      return { error: options.rpcError ?? null };
    },
  };

  return {
    client,
    uploads,
    removed,
    upserts,
    rpcCalls,
    authUpdates,
    setThrowOnUpsert: (value: boolean) => {
      throwOnUpsert = value;
    },
  };
}

const png = (size = 100, type = "image/png") =>
  ({ type, size, name: "avatar" }) as unknown as File;

describe("profile action helpers", () => {
  it("detects email/password identities across shapes", () => {
    assert.equal(hasEmailPasswordIdentity({ identities: [{ provider: "email" }] } as never), true);
    assert.equal(hasEmailPasswordIdentity({ identities: [{ provider: "google" }] } as never), false);
    assert.equal(hasEmailPasswordIdentity({ app_metadata: { providers: ["google", "email"] } } as never), true);
    assert.equal(hasEmailPasswordIdentity({ app_metadata: { provider: "email" } } as never), true);
    assert.equal(hasEmailPasswordIdentity({} as never), false);
  });

  it("formats Persian join dates and tolerates invalid input", () => {
    assert.equal(formatPersianJoinDate(undefined), null);
    assert.equal(formatPersianJoinDate("not-a-date"), null);
    const formatted = formatPersianJoinDate("2024-03-20T00:00:00.000Z");
    assert.ok(formatted && formatted.length > 0);
    assert.notEqual(formatted, "2024-03-20T00:00:00.000Z");
  });

  it("validates avatar file types and size boundary", () => {
    assert.deepEqual([...ALLOWED_AVATAR_TYPES].sort(), ["image/gif", "image/jpeg", "image/png", "image/webp"]);
    assert.match(validateAvatarFile(png(10, "image/svg+xml")) ?? "", /فرمت/);
    assert.match(validateAvatarFile(png(MAX_AVATAR_BYTES + 1)) ?? "", /۲ مگابایت/);
    assert.equal(validateAvatarFile(png(MAX_AVATAR_BYTES)), null);
    for (const type of ALLOWED_AVATAR_TYPES) {
      assert.equal(validateAvatarFile(png(1, type)), null);
    }
  });

  it("uploadAvatarFile maps extensions and surfaces upload failures", async () => {
    const fake = createFakeClient();
    for (const [type, ext] of [
      ["image/png", "png"],
      ["image/webp", "webp"],
      ["image/gif", "gif"],
      ["image/jpeg", "jpg"],
    ] as const) {
      const result = await uploadAvatarFile(fake.client as never, "user-1", png(10, type));
      assert.equal(result.error, null);
      assert.ok(result.uploaded?.path.startsWith(`user-1/avatar-`));
      assert.ok(result.uploaded?.path.endsWith(`.${ext}`));
      assert.ok(result.uploaded?.url.startsWith("https://cdn.test/avatars/user-1/"));
    }
    assert.equal(fake.uploads[0].opts && (fake.uploads[0].opts as { upsert: boolean }).upsert, true);

    const failing = createFakeClient({ uploadError: { message: "nope" } });
    const failed = await uploadAvatarFile(failing.client as never, "user-1", png());
    assert.equal(failed.uploaded, null);
    assert.match(failed.error ?? "", /بارگذاری تصویر انجام نشد/);
  });

  it("removeAvatarObject ignores null paths and storage exceptions", async () => {
    const fake = createFakeClient();
    await removeAvatarObject(fake.client as never, null);
    assert.equal(fake.removed.length, 0);
    await removeAvatarObject(fake.client as never, "user-1/avatar.png");
    assert.deepEqual(fake.removed, [["user-1/avatar.png"]]);
    const throwing = createFakeClient({ throwOnRemove: true });
    await removeAvatarObject(throwing.client as never, "user-1/avatar.png");
  });
});

describe("performProfileSave", () => {
  const base = {
    userId: "user-1",
    displayName: "  New Name  ",
    currentAvatarUrl: null,
    newAvatarFile: null,
    removeAvatar: false,
  };

  it("trims and caps display names at 60 characters", async () => {
    const fake = createFakeClient();
    const result = await performProfileSave(fake.client as never, {
      ...base,
      displayName: "  " + "a".repeat(80) + "  ",
    });
    assert.equal(result.error, null);
    assert.equal(result.displayName.length, 60);
    assert.equal(fake.upserts[0].display_name, "a".repeat(60));
    assert.deepEqual(fake.authUpdates[0], { data: { full_name: "a".repeat(60) } });
  });

  it("rejects invalid avatar files before uploading", async () => {
    const fake = createFakeClient();
    const result = await performProfileSave(fake.client as never, {
      ...base,
      currentAvatarUrl: "https://cdn.test/old.png",
      newAvatarFile: png(10, "image/svg+xml"),
    });
    assert.match(result.error ?? "", /فرمت/);
    assert.equal(result.avatarUrl, "https://cdn.test/old.png");
    assert.equal(fake.uploads.length, 0);
    assert.equal(fake.upserts.length, 0);
  });

  it("keeps the current avatar when upload fails", async () => {
    const fake = createFakeClient({ uploadError: { message: "down" } });
    const result = await performProfileSave(fake.client as never, {
      ...base,
      currentAvatarUrl: "https://cdn.test/old.png",
      newAvatarFile: png(),
    });
    assert.match(result.error ?? "", /بارگذاری تصویر انجام نشد/);
    assert.equal(result.avatarUrl, "https://cdn.test/old.png");
    assert.equal(fake.upserts.length, 0);
  });

  it("removes the avatar when requested and cleans up only owned storage paths", async () => {
    const fake = createFakeClient();
    const owned = "https://proj.supabase.co/storage/v1/object/public/avatars/user-1/avatar-old.png?t=1";
    const result = await performProfileSave(fake.client as never, {
      ...base,
      currentAvatarUrl: owned,
      removeAvatar: true,
    });
    assert.equal(result.error, null);
    assert.equal(result.avatarUrl, null);
    assert.deepEqual(fake.removed, [["user-1/avatar-old.png"]]);

    const foreign = createFakeClient();
    await performProfileSave(foreign.client as never, {
      ...base,
      currentAvatarUrl: "https://proj.supabase.co/storage/v1/object/public/avatars/other-user/avatar.png",
      removeAvatar: true,
    });
    assert.equal(foreign.removed.length, 0);

    const external = createFakeClient();
    await performProfileSave(external.client as never, {
      ...base,
      currentAvatarUrl: "https://evil.test/avatar.png",
      removeAvatar: true,
    });
    assert.equal(external.removed.length, 0);
  });

  it("returns auth errors without rollback when rollback fails", async () => {
    const fake = createFakeClient({
      previousProfile: { display_name: "Old", avatar_url: "https://cdn.test/old.png" },
      authUpdateError: "Invalid login credentials",
      upsertErrors: [null, { message: "rollback failed" }],
    });
    const result = await performProfileSave(fake.client as never, {
      ...base,
      currentAvatarUrl: "https://cdn.test/old.png",
      newAvatarFile: png(),
    });
    assert.match(result.error ?? "", /ایمیل یا رمز عبور نادرست/);
    assert.ok(result.avatarUrl?.startsWith("https://cdn.test/avatars/user-1/"));
    assert.equal(fake.removed.length, 0);
  });

  it("cleans up the upload when profile upsert or later work throws", async () => {
    const fake = createFakeClient();
    const first = await performProfileSave(fake.client as never, {
      ...base,
      currentAvatarUrl: "https://cdn.test/old.png",
      newAvatarFile: png(),
    });
    assert.equal(first.error, null);
    assert.equal(fake.uploads.length, 1);

    const throwing = createFakeClient({ throwOnUpsert: true });
    const second = await performProfileSave(throwing.client as never, {
      ...base,
      currentAvatarUrl: "https://cdn.test/old.png",
      newAvatarFile: png(),
    });
    assert.match(second.error ?? "", /خطایی در ارتباط با سرور/);
    assert.equal(second.avatarUrl, "https://cdn.test/old.png");
    assert.equal(throwing.removed.length, 1);
    assert.deepEqual(throwing.removed[0], [throwing.uploads[0].path]);
  });
});

describe("saveProfileChanges and updateAccountPassword", () => {
  it("uses the browser client factory and maps unexpected failures", async () => {
    const fake = createFakeClient();
    setClientFactoryForTests(() => fake.client as never);
    const ok = await saveProfileChanges({
      userId: "user-1",
      displayName: "Ali",
      currentAvatarUrl: null,
      newAvatarFile: null,
      removeAvatar: false,
    });
    assert.equal(ok.error, null);

    setClientFactoryForTests(() => {
      throw new Error("no env");
    });
    const failed = await saveProfileChanges({
      userId: "user-1",
      displayName: "Ali",
      currentAvatarUrl: null,
      newAvatarFile: null,
      removeAvatar: false,
    });
    assert.match(failed.error ?? "", /خطایی در ارتباط با سرور/);
  });

  it("updates the password and maps errors", async () => {
    let called: unknown;
    setClientFactoryForTests(
      () =>
        ({
          auth: {
            updateUser: async (payload: unknown) => {
              called = payload;
              return { error: null };
            },
          },
        }) as never
    );
    assert.equal(await updateAccountPassword("newpass123"), null);
    assert.deepEqual(called, { password: "newpass123" });

    setClientFactoryForTests(
      () =>
        ({
          auth: {
            updateUser: async () => ({ error: { message: "Password should be at least 8 characters" } }),
          },
        }) as never
    );
    assert.match((await updateAccountPassword("short")) ?? "", /۸ کاراکتر/);

    setClientFactoryForTests(() => {
      throw new Error("boom");
    });
    assert.match((await updateAccountPassword("whatever")) ?? "", /خطایی در ارتباط با سرور/);
  });
});

describe("performOnboardingSubmit", () => {
  const base = {
    userId: "user-1",
    displayName: "New User",
    existingAvatarUrl: "https://cdn.test/existing.png",
    newAvatarFile: null,
    skillLevel: 2,
    placementLessonSlug: "intro",
  };

  it("rejects short display names before touching storage", async () => {
    const fake = createFakeClient();
    const result = await performOnboardingSubmit(fake.client as never, { ...base, displayName: " a " });
    assert.match(result.error ?? "", /حداقل ۲ کاراکتر/);
    assert.equal(fake.uploads.length, 0);
    assert.equal(fake.rpcCalls.length, 0);
  });

  it("passes the uploaded avatar URL into the RPC and updates auth metadata", async () => {
    const fake = createFakeClient();
    const result = await performOnboardingSubmit(fake.client as never, { ...base, newAvatarFile: png() });
    assert.equal(result.error, null);
    assert.equal(result.avatarUrl, `https://cdn.test/avatars/${fake.uploads[0].path}`);
    assert.equal(fake.rpcCalls.length, 1);
    assert.equal(fake.rpcCalls[0].name, "complete_onboarding");
    assert.deepEqual(fake.rpcCalls[0].args, {
      p_display_name: "New User",
      p_avatar_url: result.avatarUrl,
      p_skill_level: 2,
      p_placement_lesson_slug: "intro",
    });
    assert.deepEqual(fake.authUpdates[0], { data: { full_name: "New User" } });
    assert.equal(fake.removed.length, 0);
  });

  it("keeps the existing avatar when no new file is uploaded", async () => {
    const fake = createFakeClient();
    const result = await performOnboardingSubmit(fake.client as never, base);
    assert.equal(result.error, null);
    assert.equal(result.avatarUrl, "https://cdn.test/existing.png");
    assert.equal((fake.rpcCalls[0].args as Record<string, unknown>).p_avatar_url, null);
  });

  it("handles invalid files, upload failures and thrown errors with cleanup", async () => {
    const invalid = createFakeClient();
    const invalidResult = await performOnboardingSubmit(invalid.client as never, {
      ...base,
      newAvatarFile: png(10, "image/bmp"),
    });
    assert.match(invalidResult.error ?? "", /فرمت/);
    assert.equal(invalid.uploads.length, 0);

    const uploadFail = createFakeClient({ uploadError: { message: "down" } });
    const uploadResult = await performOnboardingSubmit(uploadFail.client as never, {
      ...base,
      newAvatarFile: png(),
    });
    assert.match(uploadResult.error ?? "", /بارگذاری تصویر انجام نشد/);
    assert.equal(uploadResult.avatarUrl, base.existingAvatarUrl);

    const rpcFail = createFakeClient({ rpcError: { message: "rpc" } });
    const rpcResult = await performOnboardingSubmit(rpcFail.client as never, {
      ...base,
      newAvatarFile: png(),
    });
    assert.match(rpcResult.error ?? "", /ثبت اطلاعات اولیه انجام نشد/);
    assert.equal(rpcResult.avatarUrl, base.existingAvatarUrl);
    assert.deepEqual(rpcFail.removed, [[rpcFail.uploads[0].path]]);

    const throwing = createFakeClient({ throwOnRpc: true });
    const throwingResult = await performOnboardingSubmit(throwing.client as never, {
      ...base,
      newAvatarFile: png(),
    });
    assert.match(throwingResult.error ?? "", /خطایی در ارتباط با سرور/);
    assert.equal(throwing.removed.length, 1);
  });

  it("submitOnboardingProfile wraps the browser client and catches factory failures", async () => {
    const fake = createFakeClient();
    setClientFactoryForTests(() => fake.client as never);
    const ok = await submitOnboardingProfile(base);
    assert.equal(ok.error, null);

    setClientFactoryForTests(() => {
      throw new Error("boom");
    });
    const failed = await submitOnboardingProfile(base);
    assert.match(failed.error ?? "", /خطایی در ارتباط با سرور/);
    assert.equal(failed.avatarUrl, base.existingAvatarUrl);
  });
});
