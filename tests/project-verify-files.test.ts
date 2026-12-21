import test from "node:test";
import assert from "node:assert/strict";
import { resolveFilesForVerification } from "../src/lib/projects/verify-files";

const stored = [{ id: "s1", name: "stored.lean", content: "theorem t : 1 = 1 := by sorry", order_index: 0 }];
const spoofed = [{ id: "x", name: "a.lean", content: "theorem t : 1 = 1 := by rfl", order_index: 0 }];

test("persisted verification ignores client-supplied files and uses stored rows", async () => {
  let loads = 0;
  const result = await resolveFilesForVerification({
    persist: true,
    clientFiles: spoofed,
    loadStoredFiles: async () => {
      loads += 1;
      return stored;
    },
  });
  assert.equal(loads, 1);
  assert.deepEqual(result, stored);
});

test("preview verification accepts client files without loading stored rows", async () => {
  let loads = 0;
  const result = await resolveFilesForVerification({
    persist: false,
    clientFiles: spoofed,
    loadStoredFiles: async () => {
      loads += 1;
      return stored;
    },
  });
  assert.equal(loads, 0);
  assert.deepEqual(result, spoofed);
});

test("missing client files fall back to stored rows", async () => {
  const result = await resolveFilesForVerification({
    persist: false,
    clientFiles: undefined,
    loadStoredFiles: async () => stored,
  });
  assert.deepEqual(result, stored);
});
