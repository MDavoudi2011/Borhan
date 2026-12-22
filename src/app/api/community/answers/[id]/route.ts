import { after, NextResponse } from "next/server";
import { z } from "zod";
import {
  sanitizeLeanCode,
  updateAnswerSchema,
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

const uuidSchema = z.string().uuid();

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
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
        { error: "برای ویرایش پاسخ باید وارد حساب کاربری خود شوید." },
        { status: 401 }
      );
    }

    const limit = checkUserRateLimit("answers-update", user.id, {
      maxRequests: 15,
      windowMs: 60_000,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json(
        { error: "شناسهٔ پاسخ نامعتبر است." },
        { status: 400 }
      );
    }

    const bodyResult = await readJsonWithLimit(request);
    if (!bodyResult.ok) {
      return NextResponse.json(
        { error: bodyResult.message },
        { status: bodyResult.status }
      );
    }
    const parsed = updateAnswerSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? "اطلاعات واردشده نامعتبر است.";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const admin = createAdminClient();

    const [existingRes, viewerProfileRes] = await Promise.all([
      admin.from("forum_answers").select("*").eq("id", id).maybeSingle(),
      admin
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle(),
    ]);

    const existing = existingRes.data;
    if (!existing) {
      return NextResponse.json(
        { error: "پاسخ مورد نظر یافت نشد." },
        { status: 404 }
      );
    }

    const isAdmin = viewerProfileRes.data?.role === "admin";
    if (existing.author_id !== user.id && !isAdmin) {
      return NextResponse.json(
        { error: "شما اجازهٔ ویرایش این پاسخ را ندارید." },
        { status: 403 }
      );
    }

    const leanCode = sanitizeLeanCode(parsed.data.leanCode);
    // Always recompute proof verification authoritatively on the server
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

    const { data: updated, error: updateError } = await admin
      .from("forum_answers")
      .update({
        body: parsed.data.body,
        lean_code: leanCode,
        is_proof_verified: isProofVerified,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError || !updated) {
      return NextResponse.json(
        { error: "ذخیرهٔ ویرایش پاسخ ناموفق بود." },
        { status: 500 }
      );
    }

    const [authorProfileRes, viewerVoteRes] = await Promise.all([
      admin
        .from("profiles")
        .select("display_name, avatar_url, reputation, role")
        .eq("id", updated.author_id)
        .maybeSingle(),
      admin
        .from("forum_votes")
        .select("id")
        .eq("user_id", user.id)
        .eq("target_type", "answer")
        .eq("target_id", updated.id)
        .maybeSingle(),
    ]);

    const authorProfile = authorProfileRes.data;

    const answer: ForumAnswerDetailRow = {
      id: updated.id,
      post_id: updated.post_id,
      author_id: updated.author_id,
      author_name: authorProfile?.display_name ?? null,
      author_avatar_url: authorProfile?.avatar_url ?? null,
      author_reputation: authorProfile?.reputation ?? 0,
      author_role: authorProfile?.role ?? "user",
      body: updated.body,
      lean_code: updated.lean_code,
      is_proof_verified: updated.is_proof_verified,
      upvotes_count: updated.upvotes_count,
      viewer_voted: Boolean(viewerVoteRes.data),
      created_at: updated.created_at,
      updated_at: updated.updated_at,
    };

    return NextResponse.json({ answer }, { status: 200 });
  } catch (err) {
    console.error("[api/community/answers/[id]] PATCH error:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در سرور رخ داد." },
      { status: 500 }
    );
  }
}

