import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  resolveProfileSnapshot,
  retryOnError,
} from "@/lib/auth/profile-hydration";

function read(relativePath: string): string {
  return readFileSync(path.resolve(process.cwd(), relativePath), "utf8");
}

describe("auth profile hydration", () => {
  it("retries a failed query once and returns the successful retry", async () => {
    let calls = 0;
    const result = await retryOnError(
      async () => {
        calls += 1;
        return { error: calls === 1, data: calls };
      },
      (res) => res.error
    );
    assert.equal(calls, 2);
    assert.equal(result.error, false);
    assert.equal(result.data, 2);
  });

  it("stops retrying after the attempt limit and returns the error", async () => {
    let calls = 0;
    const result = await retryOnError(
      async () => {
        calls += 1;
        return { error: true, data: null };
      },
      (res) => res.error,
      3
    );
    assert.equal(calls, 3);
    assert.equal(result.error, true);
  });

  it("does not retry a successful query", async () => {
    let calls = 0;
    await retryOnError(
      async () => {
        calls += 1;
        return { error: false };
      },
      (res) => res.error
    );
    assert.equal(calls, 1);
  });

  it("resolves profile fields and metadata avatar fallback", () => {
    const snapshot = resolveProfileSnapshot({
      data: {
        display_name: "",
        avatar_url: null,
        onboarding_completed: true,
        skill_level: 3,
        placement_lesson_slug: "unit-2-lesson-1",
        reputation: 40,
        role: "admin",
      },
      fallbackName: "Parsa",
      metaAvatar: "https://example.com/avatar.png",
      avatarRemovalMarked: false,
    });

    assert.deepEqual(snapshot, {
      displayName: "Parsa",
      avatarUrl: "https://example.com/avatar.png",
      onboardingCompleted: true,
      skillLevel: 3,
      placementLessonSlug: "unit-2-lesson-1",
      reputation: 40,
      role: "admin",
      shouldUpsertMetadataAvatar: true,
    });
  });

  it("keeps a removed avatar empty and skips the metadata upsert", () => {
    const snapshot = resolveProfileSnapshot({
      data: null,
      fallbackName: "Parsa",
      metaAvatar: "https://example.com/avatar.png",
      avatarRemovalMarked: true,
    });

    assert.equal(snapshot.avatarUrl, null);
    assert.equal(snapshot.shouldUpsertMetadataAvatar, false);
    assert.equal(snapshot.onboardingCompleted, false);
    assert.equal(snapshot.skillLevel, 1);
    assert.equal(snapshot.role, "user");
  });

  it("checks profile query errors before resolving or caching defaults", () => {
    const source = read("src/components/auth/auth-provider.tsx");
    const errorBranch = source.indexOf("if (profileRes.error)");
    const resolveCall = source.indexOf("resolveProfileSnapshot({");
    const firstWrite = source.indexOf("writeProfileCache({", resolveCall);

    assert.ok(errorBranch > 0);
    assert.ok(resolveCall > errorBranch);
    assert.ok(firstWrite > resolveCall);

    const failureBlock = source.slice(errorBranch, resolveCall);
    assert.doesNotMatch(
      failureBlock,
      /setOnboardingCompleted|setSkillLevel|setReputation|setRole|writeProfileCache/
    );
  });

  it("does not mark profileLoaded or verified on a thrown hydration error", () => {
    const source = read("src/components/auth/auth-provider.tsx");
    const catchStart = source.lastIndexOf("} catch (error) {");
    assert.ok(catchStart > 0);
    const catchBlock = source.slice(catchStart, catchStart + 300);
    assert.doesNotMatch(catchBlock, /setVerified\(true\)/);
    assert.doesNotMatch(catchBlock, /setProfileLoaded\(true\)/);
    assert.match(catchBlock, /setLoading\(false\)/);
  });
});
