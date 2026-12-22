import test from "node:test";
import assert from "node:assert/strict";
import { buildProjectsListCacheKey } from "../src/lib/projects/cache-key";

test("projects cache keys isolate accounts and guests", () => {
  const keyA = buildProjectsListCacheKey("user-a", "mine", null, "stars", "");
  const keyB = buildProjectsListCacheKey("user-b", "mine", null, "stars", "");
  const guest = buildProjectsListCacheKey(null, "public", null, "stars", "");

  assert.notEqual(keyA, keyB);
  assert.notEqual(keyA, guest);
  assert.match(keyA, /:user-a:/);
  assert.match(guest, /:guest:/);
});

test("projects cache key normalizes search and tag", () => {
  assert.equal(
    buildProjectsListCacheKey("user-a", "public", null, "stars", "  Lean  "),
    buildProjectsListCacheKey("user-a", "public", null, "stars", "lean")
  );
  assert.equal(
    buildProjectsListCacheKey("user-a", "public", "logic", "stars", ""),
    "projects:list:user-a:public:logic:stars:"
  );
});
