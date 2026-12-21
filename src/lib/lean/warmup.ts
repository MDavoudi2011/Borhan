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

let lastWarmupAt = 0;

export function shouldTriggerWarmup(minIntervalMs = 180_000): boolean {
  const now = Date.now();
  if (now - lastWarmupAt < minIntervalMs) {
    return false;
  }
  lastWarmupAt = now;
  return true;
}

export async function pingLeanRunnerHealth(
  timeoutMs = 15_000,
  urlOverride?: string | null
): Promise<boolean> {
  const url =
    urlOverride !== undefined
      ? urlOverride?.trim().replace(/\/+$/, "") || null
      : getLeanRunnerConfig().url;

  if (!url) return false;

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(`${url}/health`, {
      method: "GET",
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
