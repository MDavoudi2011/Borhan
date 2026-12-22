/**
 * Lightweight in-memory stale-while-revalidate cache for `(app)` tabs.
 * Prevents skeleton flash and layout shift when navigating back to visited tabs.
 */

interface CacheEntry<T> {
  readonly data: T;
  readonly updatedAt: number;
}

export const APP_CACHE_TTL_MS = 5 * 60_000;
export const APP_CACHE_MAX_ENTRIES = 200;

const store = new Map<string, CacheEntry<unknown>>();

export function getAppCache<T>(key: string, now = Date.now()): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (now - entry.updatedAt > APP_CACHE_TTL_MS) {
    store.delete(key);
    return null;
  }
  // Refresh LRU position without extending the TTL.
  store.delete(key);
  store.set(key, entry);
  return entry.data as T;
}

export function setAppCache<T>(
  key: string,
  data: T,
  now = Date.now()
): void {
  store.delete(key);
  if (store.size >= APP_CACHE_MAX_ENTRIES) {
    for (const [existingKey, entry] of store) {
      if (now - entry.updatedAt > APP_CACHE_TTL_MS) {
        store.delete(existingKey);
      }
    }
    while (store.size >= APP_CACHE_MAX_ENTRIES) {
      const oldestKey = store.keys().next().value;
      if (oldestKey === undefined) break;
      store.delete(oldestKey);
    }
  }
  store.set(key, { data, updatedAt: now });
}

export function clearAppCachePrefix(prefix: string): void {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

