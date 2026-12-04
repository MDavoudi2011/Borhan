/**
 * Lightweight in-memory stale-while-revalidate cache for `(app)` tabs.
 * Prevents skeleton flash and layout shift when navigating back to visited tabs.
 */

interface CacheEntry<T> {
  readonly data: T;
  readonly updatedAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();

export function getAppCache<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  return entry.data as T;
}

export function setAppCache<T>(key: string, data: T): void {
  store.set(key, { data, updatedAt: Date.now() });
}

export function clearAppCachePrefix(prefix: string): void {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

