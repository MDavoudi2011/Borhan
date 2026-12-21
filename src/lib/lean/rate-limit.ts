import { createHash } from "node:crypto";

export interface RateLimitOptions {
  readonly maxRequests?: number;
  readonly windowMs?: number;
  readonly now?: number;
}

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSec: number;
}

const DEFAULT_MAX_REQUESTS = 25;
const DEFAULT_WINDOW_MS = 60_000;
const PRUNE_THRESHOLD = 1_000;

const buckets = new Map<string, number[]>();

function pruneBuckets(cutoff: number): void {
  for (const [key, timestamps] of buckets) {
    const active = timestamps.filter((t) => t > cutoff);
    if (active.length === 0) {
      buckets.delete(key);
    } else if (active.length !== timestamps.length) {
      buckets.set(key, active);
    }
  }
}

export function checkRateLimit(
  key: string,
  options: RateLimitOptions = {}
): RateLimitResult {
  const maxRequests = options.maxRequests ?? DEFAULT_MAX_REQUESTS;
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const now = options.now ?? Date.now();
  const cutoff = now - windowMs;

  if (buckets.size > PRUNE_THRESHOLD) {
    pruneBuckets(cutoff);
  }

  const existing = buckets.get(key) ?? [];
  const active = existing.filter((t) => t > cutoff);

  if (active.length >= maxRequests) {
    buckets.set(key, active);
    const oldest = active[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
    };
  }

  active.push(now);
  buckets.set(key, active);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - active.length),
    retryAfterSec: 0,
  };
}

export function resetRateLimitBuckets(): void {
  buckets.clear();
}

export function checkUserRateLimit(
  scope: string,
  userId: string,
  options: RateLimitOptions = {}
): RateLimitResult {
  return checkRateLimit(`user:${scope}:${userId}`, options);
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return result.allowed ? {} : { "Retry-After": String(result.retryAfterSec) };
}

function sha256Prefix(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 16);
}

function extractClientIp(request: Request): string | null {
  // Platform-managed single-hop headers cannot be forged by the client.
  const vercel = request.headers.get("x-vercel-forwarded-for")?.trim();
  if (vercel) return vercel.split(",")[0]?.trim() || null;

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  // Proxies append the real client address as the rightmost hop, so never
  // trust the first value which an attacker can prepend freely.
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded.split(",").map((hop) => hop.trim()).filter(Boolean);
    const rightmost = hops[hops.length - 1];
    if (rightmost) return rightmost;
  }

  return null;
}

function extractSessionKey(request: Request): string | null {
  const cookie = request.headers.get("cookie");
  if (!cookie) return null;

  const authCookie = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("sb-") && part.includes("-auth-token="));
  if (!authCookie) return null;

  return sha256Prefix(authCookie);
}

export function getClientIpKey(request: Request, scope: string): string {
  const ip = extractClientIp(request);
  if (ip) return `${scope}:ip:${ip}`;

  const session = extractSessionKey(request);
  if (session) return `${scope}:session:${session}`;

  return `${scope}:anonymous`;
}
