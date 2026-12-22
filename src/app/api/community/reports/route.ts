import { NextResponse } from "next/server";
import { z } from "zod";
import { readJsonWithLimit } from "@/lib/http/read-json";
import { isSameOriginRequest } from "@/lib/http/same-origin";
import { checkUserRateLimit } from "@/lib/lean/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";

const createReportSchema = z.object({
  targetType: z.enum(["post", "answer"]),
  targetId: z.string().uuid(),
  reason: z.string().trim().min(3).max(500),
});

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { error: "درخواست از مبدأ نامعتبر رد شد." },
        { status: 403 }
      );
    }

    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json(
        { error: "برای ثبت گزارش باید وارد حساب کاربری خود شوید." },
        { status: 401 }
      );
    }

    const limit = checkUserRateLimit("forum-reports", user.id, {
      maxRequests: 10,
      windowMs: 60_000,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const bodyResult = await readJsonWithLimit(request);
    if (!bodyResult.ok) {
      return NextResponse.json(
        { error: bodyResult.message },
        { status: bodyResult.status }
      );
    }
    const parsed = createReportSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "اطلاعات واردشده نامعتبر است." },
        { status: 400 }
      );
    }

    const { targetType, targetId, reason } = parsed.data;
    const admin = createAdminClient();

    await admin
      .from("profiles")
      .upsert({ id: user.id }, { onConflict: "id", ignoreDuplicates: true });

    const { data: existing, error: existingError } = await admin
      .from("forum_reports")
      .select("id")
      .eq("reporter_id", user.id)
      .eq("target_type", targetType)
      .eq("target_id", targetId)
      .maybeSingle();

    if (existingError) {
      return NextResponse.json(
        { error: "ثبت گزارش ناموفق بود. لطفاً دوباره تلاش کنید." },
        { status: 500 }
      );
    }

    if (existing) {
      return NextResponse.json(
        { error: "شما قبلاً این مورد را گزارش کرده‌اید." },
        { status: 409 }
      );
    }

    const { error: insertError } = await admin.from("forum_reports").insert({
      reporter_id: user.id,
      target_type: targetType,
      target_id: targetId,
      reason,
    });

    if (insertError) {
      if (insertError.code === "23505") {
        return NextResponse.json(
          { error: "شما قبلاً این مورد را گزارش کرده‌اید." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "ثبت گزارش ناموفق بود. لطفاً دوباره تلاش کنید." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("[api/community/reports] POST error:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در سرور رخ داد." },
      { status: 500 }
    );
  }
}
