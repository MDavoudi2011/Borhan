import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/http/same-origin";
import { checkUserRateLimit } from "@/lib/lean/rate-limit";
import { resolveProjectByIdOrSlug } from "@/lib/projects/server-helpers";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

type RouteContext = {
  params: Promise<{ id: string }>;
};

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
        { error: "برای انشعاب‌گیری باید وارد حساب کاربری خود شوید." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const limit = checkUserRateLimit("project-fork", user.id, {
      maxRequests: 10,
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

    const supabase = await createClient();
    const { data, error } = await supabase.rpc("fork_project", {
      p_source_project_id: access.row.id,
    });

    if (error || !data?.[0]) {
      if (error?.message?.includes("fork_rate_limited")) {
        return NextResponse.json(
          { error: "در ۲۴ ساعت گذشته بیش از حد مجاز انشعاب ساخته‌اید. لطفاً بعداً دوباره تلاش کنید." },
          { status: 429, headers: NO_STORE_HEADERS }
        );
      }
      return NextResponse.json(
        { error: "انشعاب‌گیری از پروژه ناموفق بود." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(data[0], {
      status: 201,
      headers: NO_STORE_HEADERS,
    });
  } catch (err) {
    console.error("[api/projects/[id]/fork] POST error:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در انشعاب‌گیری." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
