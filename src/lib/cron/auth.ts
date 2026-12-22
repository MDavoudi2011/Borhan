import { timingSafeEqual } from "crypto";

export function isAuthorizedCronRequest(request: Request): boolean {
  const expectedSecret = process.env.CRON_SECRET?.trim();
  if (!expectedSecret) {
    console.error("[cron] CRON_SECRET is not configured.");
    return false;
  }

  const authHeader = (request.headers.get("authorization") ?? "").trim();
  const expectedHeader = `Bearer ${expectedSecret}`;

  const a = Buffer.from(authHeader);
  const b = Buffer.from(expectedHeader);
  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
}
