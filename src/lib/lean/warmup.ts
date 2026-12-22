export interface LeanRunnerConfig {
  readonly url: string | null;
  readonly secret: string | null;
}

export function getLeanRunnerConfig(): LeanRunnerConfig {
  const rawUrl = process.env.LEAN_RUNNER_URL?.trim();
  const url = rawUrl ? rawUrl.replace(/\/+$/, "") : null;
  const secret = process.env.LEAN_RUNNER_SECRET?.trim() || null;
  return { url, secret };
}

const FAILURE_RETRY_MS = 15_000;

let lastWarmupAt = 0;

export function shouldTriggerWarmup(
  minIntervalMs = 180_000,
  now = Date.now()
): boolean {
  if (now - lastWarmupAt < minIntervalMs) {
    return false;
  }
  lastWarmupAt = now;
  return true;
}

export function resetWarmupState(): void {
  lastWarmupAt = 0;
}

export async function pingLeanRunnerHealth(
  timeoutMs = 15_000,
  urlOverride?: string | null,
  fetchImpl: typeof fetch = fetch
): Promise<boolean> {
  const config = getLeanRunnerConfig();
  const url =
    urlOverride !== undefined
      ? urlOverride?.trim().replace(/\/+$/, "") || null
      : config.url;

  if (!url) return false;

  const headers: Record<string, string> = {};
  if (config.secret) {
    headers.Authorization = `Bearer ${config.secret}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchImpl(`${url}/health`, {
      method: "GET",
      headers,
      cache: "no-store",
      signal: controller.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function warmupRunnerIfDue(
  minIntervalMs = 180_000,
  timeoutMs = 15_000,
  fetchImpl: typeof fetch = fetch,
  now = Date.now()
): Promise<boolean> {
  if (!getLeanRunnerConfig().url) return false;
  if (!shouldTriggerWarmup(minIntervalMs, now)) return false;
  const ok = await pingLeanRunnerHealth(timeoutMs, undefined, fetchImpl);
  if (!ok) {
    lastWarmupAt =
      now - minIntervalMs + Math.min(minIntervalMs, FAILURE_RETRY_MS);
  }
  return ok;
}
