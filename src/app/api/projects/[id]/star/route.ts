import { NextResponse } from "next/server";
import { resolveProjectByIdOrSlug } from "@/lib/projects/server-helpers";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json(
        { error: "برای ستاره‌دار کردن پروژه باید وارد حساب کاربری شوید." },
        { status: 401, headers: NO_STORE_HEADERS }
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
    const { data, error } = await supabase.rpc("toggle_project_star", {
      p_project_id: access.row.id,
    });

    if (error || !data?.[0]) {
      return NextResponse.json(
        { error: "ثبت ستاره ناموفق بود." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(data[0], {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (err) {
    console.error("[api/projects/[id]/star] POST error:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در ثبت ستاره." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
