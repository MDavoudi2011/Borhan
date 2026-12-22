import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { performProfileSave } from "@/lib/supabase/profile-actions";
import { performOnboardingSubmit } from "@/lib/supabase/onboarding-actions";

interface FakeOptions {
  previousProfile?: {
    display_name: string | null;
    avatar_url: string | null;
  } | null;
  profileUpsertError?: boolean;
  rollbackError?: boolean;
  authUpdateError?: string | null;
  rpcError?: boolean;
}

function createFakeClient(options: FakeOptions = {}) {
  const removed: string[][] = [];
  const upserts: Record<string, unknown>[] = [];
  const uploads: string[] = [];
  let upsertCount = 0;
  let authUpdates = 0;

  const client = {
    storage: {
      from: () => ({
        upload: async (path: string) => {
          uploads.push(path);
          return { error: null };
        },
        getPublicUrl: (path: string) => ({
          data: { publicUrl: `https://cdn.test/${path}` },
        }),
        remove: async (paths: string[]) => {
          removed.push(paths);
          return { error: null };
        },
      }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: options.previousProfile ?? null,
            error: null,
          }),
        }),
      }),
      upsert: async (row: Record<string, unknown>) => {
        upserts.push(row);
        upsertCount++;
        if (upsertCount === 1 && options.profileUpsertError) {
          return { error: { message: "db down" } };
        }
        if (upsertCount === 2 && options.rollbackError) {
          return { error: { message: "rollback failed" } };
        }
        return { error: null };
      },
    }),
    auth: {
      updateUser: async () => {
        authUpdates++;
        return {
          error: options.authUpdateError
            ? { message: options.authUpdateError }
            : null,
        };
      },
    },
    rpc: async () => ({
      error: options.rpcError ? { message: "rpc failed" } : null,
    }),
  };

  return {
    client,
    removed,
    upserts,
    uploads,
    getAuthUpdates: () => authUpdates,
  };
}

const pngFile = {
  type: "image/png",
  size: 100,
  name: "avatar.png",
} as unknown as File;

describe("saveProfileChanges", () => {
  it("removes the uploaded avatar when the profile upsert fails", async () => {
    const fake = createFakeClient({ profileUpsertError: true });
    const result = await performProfileSave(fake.client as never, {
      userId: "user-1",
      displayName: "New Name",
      currentAvatarUrl: "https://cdn.test/old.png",
      newAvatarFile: pngFile,
      removeAvatar: false,
    });

    assert.ok(result.error);
    assert.equal(result.avatarUrl, "https://cdn.test/old.png");
    assert.equal(fake.getAuthUpdates(), 0);
    assert.equal(fake.uploads.length, 1);
    assert.deepEqual(fake.removed, [[fake.uploads[0]]]);
  });

  it("rolls back the profile and removes the upload when auth update fails", async () => {
    const fake = createFakeClient({
      previousProfile: {
        display_name: "Old Name",
        avatar_url: "https://cdn.test/old.png",
      },
      authUpdateError: "update failed",
    });
    const result = await performProfileSave(fake.client as never, {
      userId: "user-1",
      displayName: "New Name",
      currentAvatarUrl: "https://cdn.test/old.png",
      newAvatarFile: pngFile,
      removeAvatar: false,
    });

    assert.ok(result.error);
    assert.equal(result.avatarUrl, "https://cdn.test/old.png");
    assert.equal(fake.getAuthUpdates(), 1);
    assert.equal(fake.upserts.length, 2);
    assert.deepEqual(fake.upserts[1], {
      id: "user-1",
      display_name: "Old Name",
      avatar_url: "https://cdn.test/old.png",
    });
    assert.deepEqual(fake.removed, [[fake.uploads[0]]]);
  });
});

describe("submitOnboardingProfile", () => {
  it("removes the uploaded avatar when complete_onboarding fails", async () => {
    const fake = createFakeClient({ rpcError: true });
    const result = await performOnboardingSubmit(fake.client as never, {
      userId: "user-1",
      displayName: "New User",
      existingAvatarUrl: "https://cdn.test/old.png",
      newAvatarFile: pngFile,
      skillLevel: 1,
      placementLessonSlug: "intro",
    });

    assert.ok(result.error);
    assert.equal(result.avatarUrl, "https://cdn.test/old.png");
    assert.equal(fake.uploads.length, 1);
    assert.deepEqual(fake.removed, [[fake.uploads[0]]]);
    assert.equal(fake.getAuthUpdates(), 0);
  });

  it("keeps the upload when onboarding succeeds", async () => {
    const fake = createFakeClient();
    const result = await performOnboardingSubmit(fake.client as never, {
      userId: "user-1",
      displayName: "New User",
      existingAvatarUrl: "https://cdn.test/old.png",
      newAvatarFile: pngFile,
      skillLevel: 1,
      placementLessonSlug: "intro",
    });

    assert.equal(result.error, null);
    assert.ok(result.avatarUrl?.startsWith("https://cdn.test/user-1/avatar-"));
    assert.equal(fake.removed.length, 0);
    assert.equal(fake.getAuthUpdates(), 1);
  });
});