import { after, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIpKey } from "@/lib/lean/rate-limit";
import { verifyHybrid } from "@/lib/lean/verify-hybrid";
import { pingLeanRunnerHealth, shouldTriggerWarmup } from "@/lib/lean/warmup";

export const maxDuration = 20;

const MAX_CODE_BYTES = 16_384;
const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

const checkRequestSchema = z.object({
  code: z
    .string()
    .max(MAX_CODE_BYTES, "حجم کد بیش از حد مجاز (۱۶ کیلوبایت) است."),
  expectedStarterCode: z.string().max(MAX_CODE_BYTES).optional(),
  mode: z.enum(["lesson", "practice", "community"]).default("community"),
});

export async function POST(request: Request) {
  try {
    const rateKey = getClientIpKey(request, "lean-check");
    const limit = checkRateLimit(rateKey, {
      maxRequests: 25,
      windowMs: 60_000,
    });

    if (!limit.allowed) {
      return NextResponse.json(
        {
          error:
            "تعداد درخواست‌های بررسی کد بیش از حد مجاز است. لطفاً چند لحظه صبر کنید و دوباره تلاش کنید.",
        },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(limit.retryAfterSec),
          },
        }
      );
    }

    const rawBody: unknown = await request.json().catch(() => null);
    const parsed = checkRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue =
        parsed.error.issues[0]?.message ?? "اطلاعات ارسالی نامعتبر است.";
      return NextResponse.json(
        { error: firstIssue },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { code, expectedStarterCode, mode } = parsed.data;
    if (Buffer.byteLength(code, "utf8") > MAX_CODE_BYTES) {
      return NextResponse.json(
        { error: "حجم کد بیش از حد مجاز (۱۶ کیلوبایت) است." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const result = await verifyHybrid(code, {
      mode,
      expectedStarterCode,
      timeoutMs: 8_000,
      onFallback: () => {
        if (shouldTriggerWarmup(30_000)) {
          after(async () => {
            await pingLeanRunnerHealth(15_000);
          });
        }
      },
    });

    return NextResponse.json(result, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (err) {
    console.error("[api/lean/check] POST error:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در بررسی کد رخ داد." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
