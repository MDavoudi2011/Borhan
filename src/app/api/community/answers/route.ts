import { after, NextResponse } from "next/server";
import {
  createAnswerSchema,
  sanitizeLeanCode,
} from "@/engine/community-schema";
import { readJsonWithLimit } from "@/lib/http/read-json";
import { isSameOriginRequest } from "@/lib/http/same-origin";
import { checkUserRateLimit } from "@/lib/lean/rate-limit";
import { verifyHybrid } from "@/lib/lean/verify-hybrid";
import { pingLeanRunnerHealth, shouldTriggerWarmup } from "@/lib/lean/warmup";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import type { ForumAnswerDetailRow } from "@/lib/supabase/types";

export const maxDuration = 20;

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
        { error: "برای ارسال پاسخ باید وارد حساب کاربری خود شوید." },
        { status: 401 }
      );
    }

    const limit = checkUserRateLimit("answers-create", user.id, {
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
    const parsed = createAnswerSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? "اطلاعات واردشده نامعتبر است.";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const { postId, body } = parsed.data;
    const leanCode = sanitizeLeanCode(parsed.data.leanCode);

    // Authoritative server-side hybrid Lean 4 proof check (clients can never spoof this flag)
    let isProofVerified = false;
    if (leanCode) {
      const verifyLimit = checkUserRateLimit("lean-verify", user.id, {
        maxRequests: 5,
        windowMs: 60_000,
      });
      if (!verifyLimit.allowed) {
        return NextResponse.json(
          { error: "سهمیهٔ بررسی اثبات لین برای شما تمام شده است. لطفاً کمی بعد دوباره تلاش کنید." },
          { status: 429, headers: { "Retry-After": String(verifyLimit.retryAfterSec) } }
        );
      }
      const verification = await verifyHybrid(leanCode, {
        mode: "community",
        timeoutMs: 12_000,
        onFallback: () => {
          if (shouldTriggerWarmup(30_000)) {
            after(async () => {
              await pingLeanRunnerHealth(15_000);
            });
          }
        },
      });
      isProofVerified = Boolean(verification.ok && verification.accomplished);
    }

    const admin = createAdminClient();

    const { data: postRow, error: postError } = await admin
      .from("forum_posts")
      .select("id, is_closed")
      .eq("id", postId)
      .maybeSingle();

    if (postError || !postRow) {
      return NextResponse.json(
        { error: "گفتگوی مورد نظر یافت نشد." },
        { status: 404 }
      );
    }

    if (postRow.is_closed) {
      return NextResponse.json(
        { error: "این گفتگو بسته شده است و امکان ارسال پاسخ جدید ندارد." },
        { status: 403 }
      );
    }

    // Ensure profile exists for the authenticated user
    await admin
      .from("profiles")
      .upsert({ id: user.id }, { onConflict: "id", ignoreDuplicates: true });

    const { data: inserted, error: insertError } = await admin
      .from("forum_answers")
      .insert({
        post_id: postId,
        author_id: user.id,
        body,
        lean_code: leanCode,
        is_proof_verified: isProofVerified,
      })
      .select("*")
      .single();

    if (insertError || !inserted) {
      return NextResponse.json(
        { error: "ثبت پاسخ ناموفق بود. لطفاً دوباره تلاش کنید." },
        { status: 500 }
      );
    }

    const { data: authorProfile } = await admin
      .from("profiles")
      .select("display_name, avatar_url, reputation, role")
      .eq("id", user.id)
      .maybeSingle();

    const answer: ForumAnswerDetailRow = {
      id: inserted.id,
      post_id: inserted.post_id,
      author_id: inserted.author_id,
      author_name: authorProfile?.display_name ?? null,
      author_avatar_url: authorProfile?.avatar_url ?? null,
      author_reputation: authorProfile?.reputation ?? 0,
      author_role: authorProfile?.role ?? "user",
      body: inserted.body,
      lean_code: inserted.lean_code,
      is_proof_verified: inserted.is_proof_verified,
      upvotes_count: inserted.upvotes_count,
      viewer_voted: false,
      created_at: inserted.created_at,
      updated_at: inserted.updated_at,
    };

    return NextResponse.json({ answer }, { status: 201 });
  } catch (err) {
    console.error("[api/community/answers] POST error:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در سرور رخ داد." },
      { status: 500 }
    );
  }
}

