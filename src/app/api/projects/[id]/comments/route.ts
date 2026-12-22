import { NextResponse } from "next/server";
import { readJsonWithLimit } from "@/lib/http/read-json";
import { isSameOriginRequest } from "@/lib/http/same-origin";
import { checkUserRateLimit } from "@/lib/lean/rate-limit";
import {
  normalizeProjectCommentsLimit,
  parseProjectCommentsCursor,
} from "@/lib/projects/comments-pagination";
import { createProjectCommentSchema } from "@/lib/projects/schemas";
import {
  loadProjectCommentsPage,
  resolveProjectByIdOrSlug,
} from "@/lib/projects/server-helpers";
import type { ProjectCommentItem } from "@/lib/projects/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const viewer = await getAuthenticatedUser().catch(() => null);
    const access = await resolveProjectByIdOrSlug(id, viewer);
    if (!access) {
      return NextResponse.json(
        { error: "پروژه مورد نظر یافت نشد." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const url = new URL(request.url);
    const cursor = parseProjectCommentsCursor(url.searchParams.get("cursor"));
    const limit = normalizeProjectCommentsLimit(url.searchParams.get("limit"));
    if (cursor === null || limit === null) {
      return NextResponse.json(
        { error: "پارامترهای صفحه‌بندی نظرات نامعتبر است." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const page = await loadProjectCommentsPage(access.row.id, {
      cursor,
      limit,
    });
    return NextResponse.json(page, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (err) {
    console.error("[api/projects/[id]/comments] GET error:", err);
    return NextResponse.json(
      { error: "دریافت نظرات ناموفق بود." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { error: "درخواست از مبدأ نامعتبر رد شد." },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json(
        { error: "برای ثبت نظر باید وارد حساب کاربری خود شوید." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const limit = checkUserRateLimit("project-comments", user.id, {
      maxRequests: 15,
      windowMs: 60_000,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید." },
        { status: 429, headers: { ...NO_STORE_HEADERS, "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const { id } = await context.params;
    const access = await resolveProjectByIdOrSlug(id, user);
    if (!access) {
      return NextResponse.json(
        { error: "پروژه مورد نظر یافت نشد." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const bodyResult = await readJsonWithLimit(request);
    if (!bodyResult.ok) {
      return NextResponse.json(
        { error: bodyResult.message },
        { status: bodyResult.status, headers: NO_STORE_HEADERS }
      );
    }
    const parsed = createProjectCommentSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "متن نظر نامعتبر است." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const admin = createAdminClient();
    await admin
      .from("profiles")
      .upsert({ id: user.id }, { onConflict: "id", ignoreDuplicates: true });

    const { data: inserted, error } = await admin
      .from("project_comments")
      .insert({
        project_id: access.row.id,
        author_id: user.id,
        body: parsed.data.body,
      })
      .select("*")
      .single();

    if (error || !inserted) {
      return NextResponse.json(
        { error: "ثبت نظر ناموفق بود." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("display_name, avatar_url, reputation, role")
      .eq("id", user.id)
      .maybeSingle();

    const comment: ProjectCommentItem = {
      id: inserted.id,
      project_id: inserted.project_id,
      author_id: inserted.author_id,
      author_name: profile?.display_name ?? null,
      author_avatar_url: profile?.avatar_url ?? null,
      author_reputation: profile?.reputation ?? 0,
      author_role: profile?.role ?? "user",
      body: inserted.body,
      created_at: inserted.created_at,
      updated_at: inserted.updated_at,
    };

    return NextResponse.json(
      { comment },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("[api/projects/[id]/comments] POST error:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در ثبت نظر." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
