import { after, NextResponse } from "next/server";
import { readJsonWithLimit } from "@/lib/http/read-json";
import { checkRequestSchema, MAX_CHECK_CODE_BYTES } from "@/lib/lean/check-request";
import { resolveAuthoritativeStarter } from "@/lib/lean/authoritative-starter";
import { checkRateLimit, getClientIpKey } from "@/lib/lean/rate-limit";
import { verifyHybrid } from "@/lib/lean/verify-hybrid";
import { pingLeanRunnerHealth, shouldTriggerWarmup } from "@/lib/lean/warmup";

export const maxDuration = 20;

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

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

    const bodyResult = await readJsonWithLimit(request);
    if (!bodyResult.ok) {
      return NextResponse.json(
        { error: bodyResult.message },
        { status: bodyResult.status, headers: NO_STORE_HEADERS }
      );
    }
    const parsed = checkRequestSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      const firstIssue =
        parsed.error.issues[0]?.message ?? "اطلاعات ارسالی نامعتبر است.";
      return NextResponse.json(
        { error: firstIssue },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { code, mode, slug, stepId, challengeId } = parsed.data;
    if (Buffer.byteLength(code, "utf8") > MAX_CHECK_CODE_BYTES) {
      return NextResponse.json(
        { error: "حجم کد بیش از حد مجاز (۱۶ کیلوبایت) است." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const starter = await resolveAuthoritativeStarter({
      mode,
      slug,
      stepId,
      challengeId,
    });

    if (starter.status === "not-found") {
      return NextResponse.json(
        { error: "تمرین یا درس مورد نظر یافت نشد." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (starter.status === "unavailable") {
      return NextResponse.json(
        { error: "سرویس بررسی کد در حال حاضر در دسترس نیست." },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    const expectedStarterCode =
      mode === "community" ? undefined : starter.starterCode;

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
