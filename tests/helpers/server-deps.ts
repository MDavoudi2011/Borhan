import { serverDeps, type ServerDeps } from "@/lib/server-deps";
import { resetRateLimitBuckets } from "@/lib/lean/rate-limit";

type StubOverrides = Partial<{ [K in keyof ServerDeps]: (...args: any[]) => any }>;

/**
 * Temporarily replaces serverDeps entries. Returns a restore function that
 * also clears rate-limit buckets to keep tests isolated.
 */
export function stubServerDeps(overrides: StubOverrides): () => void {
  const snapshot = { ...serverDeps };
  Object.assign(serverDeps as unknown as Record<string, unknown>, overrides);
  resetRateLimitBuckets();
  return () => {
    Object.assign(serverDeps as unknown as Record<string, unknown>, snapshot);
    resetRateLimitBuckets();
  };
}

export function makeUser(id = "11111111-1111-4111-8111-111111111111", overrides: Record<string, unknown> = {}) {
  return {
    id,
    email: `${id.slice(0, 8)}@borhan.test`,
    aud: "authenticated",
    role: "authenticated",
    app_metadata: {},
    user_metadata: {},
    created_at: "2025-01-01T00:00:00.000Z",
    ...overrides,
  } as any;
}
