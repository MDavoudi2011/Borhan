import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  APP_CACHE_MAX_ENTRIES,
  APP_CACHE_TTL_MS,
  getAppCache,
  setAppCache,
  clearAppCachePrefix,
} from "@/lib/app-cache";

const PREFIX = "test62:";

describe("app-cache", () => {
  it("returns null for entries older than the TTL", () => {
    clearAppCachePrefix(PREFIX);
    setAppCache(PREFIX + "fresh", { v: 1 }, 1_000);
    assert.deepEqual(getAppCache(PREFIX + "fresh", 1_000 + APP_CACHE_TTL_MS), {
      v: 1,
    });
    assert.equal(getAppCache(PREFIX + "fresh", 1_000 + APP_CACHE_TTL_MS + 1), null);
    // Expired entry was deleted: a later read still returns null.
    assert.equal(getAppCache(PREFIX + "fresh", 2_000), null);
  });

  it("bounds cache size with LRU eviction", () => {
    clearAppCachePrefix(PREFIX);
    const now = 5_000;
    for (let i = 0; i < APP_CACHE_MAX_ENTRIES; i++) {
      setAppCache(PREFIX + i, i, now);
    }
    // Touch the oldest entry so it becomes most recently used.
    assert.equal(getAppCache(PREFIX + "0", now), 0);
    setAppCache(PREFIX + "overflow", "new", now);

    assert.equal(getAppCache(PREFIX + "0", now), 0);
    assert.equal(getAppCache(PREFIX + "1", now), null);
    assert.equal(getAppCache(PREFIX + "overflow", now), "new");
    clearAppCachePrefix(PREFIX);
  });
});