import { NextRequest } from "next/server";

export const TEST_ORIGIN = "https://borhan.test";

export interface ApiRequestOptions {
  readonly method?: string;
  readonly body?: unknown;
  readonly rawBody?: string;
  readonly headers?: Record<string, string>;
  /** Pass null to omit the Origin header. Defaults to TEST_ORIGIN. */
  readonly origin?: string | null;
  readonly ip?: string;
}

/** Builds a NextRequest for invoking route handlers directly. */
export function apiRequest(path: string, options: ApiRequestOptions = {}): NextRequest {
  const {
    method = "GET",
    body,
    rawBody,
    headers = {},
    origin = TEST_ORIGIN,
    ip,
  } = options;
  const h = new Headers(headers);
  if (origin !== null && !h.has("origin")) h.set("origin", origin);
  if (ip && !h.has("x-real-ip")) h.set("x-real-ip", ip);

  let payload: BodyInit | undefined;
  if (rawBody !== undefined) {
    payload = rawBody;
  } else if (body !== undefined) {
    payload = JSON.stringify(body);
    if (!h.has("content-type")) h.set("content-type", "application/json");
  }

  return new NextRequest(new URL(path, TEST_ORIGIN), {
    method,
    headers: h,
    body: payload,
  });
}

/** Route handler context with async params (Next.js 16 shape). */
export function routeContext<T extends Record<string, string>>(params: T) {
  return { params: Promise.resolve(params) };
}

/** Unique IP header value so shared rate-limit buckets never collide between tests. */
export function uniqueIp(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function readJson<T = Record<string, unknown>>(response: Response): Promise<T> {
  return (await response.json()) as T;
}
