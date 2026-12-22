import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/http/same-origin";
import { isUuid } from "@/lib/projects/schemas";
import { resolveProjectByIdOrSlug } from "@/lib/projects/server-helpers";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

type RouteContext = {
  params: Promise<{ id: string; commentId: string }>;
};

export async function DELETE(request: Request, context: RouteContext) {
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
        { error: "برای حذف نظر باید وارد حساب کاربری خود شوید." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const { id, commentId } = await context.params;
    if (!isUuid(commentId)) {
      return NextResponse.json(
        { error: "شناسهٔ نظر نامعتبر است." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const access = await resolveProjectByIdOrSlug(id, user);
    if (!access) {
      return NextResponse.json(
        { error: "پروژه مورد نظر یافت نشد." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const admin = createAdminClient();
    const { data: comment } = await admin
      .from("project_comments")
      .select("id, author_id, project_id")
      .eq("id", commentId)
      .eq("project_id", access.row.id)
      .maybeSingle();

    if (!comment) {
      return NextResponse.json(
        { error: "نظر مورد نظر یافت نشد." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    if (comment.author_id !== user.id && !access.canEdit) {
      return NextResponse.json(
        { error: "شما اجازهٔ حذف این نظر را ندارید." },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const { error } = await admin
      .from("project_comments")
      .delete()
      .eq("id", commentId);

    if (error) {
      return NextResponse.json(
        { error: "حذف نظر ناموفق بود." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { deleted: true },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("[api/projects/[id]/comments/[commentId]] DELETE error:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در حذف نظر." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
