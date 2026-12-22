import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/http/same-origin";
import { readJsonWithLimit } from "@/lib/http/read-json";
import {
  hasDuplicateFileNames,
  isUuid,
  updateProjectSchema,
} from "@/lib/projects/schemas";
import {
  buildProjectDetailBundle,
  resolveProjectByIdOrSlug,
} from "@/lib/projects/server-helpers";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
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

    const bundle = await buildProjectDetailBundle(access, viewer);
    return NextResponse.json(bundle, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (err) {
    console.error("[api/projects/[id]] GET error:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در دریافت پروژه." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { error: "درخواست از مبدأ نامعتبر رد شد." },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const viewer = await getAuthenticatedUser();
    if (!viewer) {
      return NextResponse.json(
        { error: "برای ویرایش پروژه باید وارد حساب کاربری خود شوید." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const { id } = await context.params;
    const access = await resolveProjectByIdOrSlug(id, viewer);
    if (!access) {
      return NextResponse.json(
        { error: "پروژه مورد نظر یافت نشد." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    if (!access.canEdit) {
      return NextResponse.json(
        { error: "شما اجازهٔ ویرایش این پروژه را ندارید." },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const bodyResult = await readJsonWithLimit(request, 512 * 1024);
    if (!bodyResult.ok) {
      return NextResponse.json(
        { error: bodyResult.message },
        { status: bodyResult.status, headers: NO_STORE_HEADERS }
      );
    }
    const parsed = updateProjectSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      const firstIssue =
        parsed.error.issues[0]?.message ?? "اطلاعات ارسالی نامعتبر است.";
      return NextResponse.json(
        { error: firstIssue },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const admin = createAdminClient();
    const projectId = access.row.id;
    let codeChanged = false;

    if (parsed.data.files) {
      if (hasDuplicateFileNames(parsed.data.files)) {
        return NextResponse.json(
          { error: "نام فایل‌ها باید یکتا باشد." },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const { data: existingFiles } = await admin
        .from("project_files")
        .select("*")
        .eq("project_id", projectId);

      const existingById = new Map((existingFiles ?? []).map((f) => [f.id, f]));
      const incomingIds = new Set<string>();

      for (const [idx, file] of parsed.data.files.entries()) {
        const orderIndex = file.order_index ?? idx;
        const matched = file.id && isUuid(file.id) ? existingById.get(file.id) : null;
        if (matched) {
          incomingIds.add(matched.id);
          if (
            matched.content !== file.content ||
            matched.name !== file.name ||
            matched.order_index !== orderIndex
          ) {
            codeChanged = true;
          }
        } else {
          codeChanged = true;
        }
      }

      const toDeleteIds = (existingFiles ?? [])
        .filter((f) => !incomingIds.has(f.id))
        .map((f) => f.id);

      if (toDeleteIds.length > 0) {
        codeChanged = true;
        await admin.from("project_files").delete().in("id", toDeleteIds);
      }

      // Guard against unique (project_id, name) swap collisions (e.g. A.lean <-> B.lean)
      const remainingNames = new Map<string, string>();
      for (const f of existingFiles ?? []) {
        if (incomingIds.has(f.id)) {
          remainingNames.set(f.name, f.id);
        }
      }
      const nonce = Date.now().toString(36).slice(-4);
      for (const [idx, file] of parsed.data.files.entries()) {
        const matched = file.id && isUuid(file.id) ? existingById.get(file.id) : null;
        if (!matched || matched.name === file.name) continue;
        const holderId = remainingNames.get(file.name);
        if (holderId && holderId !== matched.id) {
          const tempName = `__tmp_${idx}_${nonce}.lean`;
          const { error: stageErr } = await admin
            .from("project_files")
            .update({ name: tempName })
            .eq("id", matched.id)
            .eq("project_id", projectId);
          if (stageErr) {
            return NextResponse.json(
              { error: "تغییر نام هم‌زمان فایل‌ها ناموفق بود." },
              { status: 500, headers: NO_STORE_HEADERS }
            );
          }
          remainingNames.delete(matched.name);
          remainingNames.set(tempName, matched.id);
        }
      }

      for (const [idx, file] of parsed.data.files.entries()) {
        const orderIndex = file.order_index ?? idx;
        const matched = file.id && isUuid(file.id) ? existingById.get(file.id) : null;
        if (matched) {
          const { error: updErr } = await admin
            .from("project_files")
            .update({
              name: file.name,
              content: file.content,
              order_index: orderIndex,
            })
            .eq("id", matched.id)
            .eq("project_id", projectId);
          if (updErr) {
            return NextResponse.json(
              { error: "به‌روزرسانی فایل‌های پروژه ناموفق بود." },
              { status: 500, headers: NO_STORE_HEADERS }
            );
          }
        } else {
          const { error: insErr } = await admin.from("project_files").insert({
            project_id: projectId,
            name: file.name,
            content: file.content,
            order_index: orderIndex,
          });
          if (insErr) {
            return NextResponse.json(
              { error: "افزودن فایل جدید به پروژه ناموفق بود." },
              { status: 500, headers: NO_STORE_HEADERS }
            );
          }
        }
      }
    }

    const patch: Database["public"]["Tables"]["projects"]["Update"] = {
      updated_at: new Date().toISOString(),
    };
    if (parsed.data.title !== undefined) patch.title = parsed.data.title;
    if (parsed.data.summary !== undefined) patch.summary = parsed.data.summary;
    if (parsed.data.notes_md !== undefined) patch.notes_md = parsed.data.notes_md;
    if (parsed.data.visibility !== undefined)
      patch.visibility = parsed.data.visibility;
    if (parsed.data.tags !== undefined) patch.tags = [...parsed.data.tags];
    if (codeChanged) {
      patch.is_verified = false;
      patch.last_verified_engine = null;
    }

    const { error: projectUpdateError } = await admin
      .from("projects")
      .update(patch)
      .eq("id", projectId);

    if (projectUpdateError) {
      return NextResponse.json(
        { error: "ذخیرهٔ تغییرات پروژه ناموفق بود." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    const refreshedAccess = await resolveProjectByIdOrSlug(projectId, viewer);
    if (!refreshedAccess) {
      return NextResponse.json(
        { error: "پروژه پس از ویرایش یافت نشد." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const bundle = await buildProjectDetailBundle(refreshedAccess, viewer);
    return NextResponse.json(
      { project: bundle.project, files: bundle.files },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("[api/projects/[id]] PATCH error:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در ویرایش پروژه." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { error: "درخواست از مبدأ نامعتبر رد شد." },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const viewer = await getAuthenticatedUser();
    if (!viewer) {
      return NextResponse.json(
        { error: "برای حذف پروژه باید وارد حساب کاربری خود شوید." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const { id } = await context.params;
    const access = await resolveProjectByIdOrSlug(id, viewer);
    if (!access) {
      return NextResponse.json(
        { error: "پروژه مورد نظر یافت نشد." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    if (!access.canEdit) {
      return NextResponse.json(
        { error: "شما اجازهٔ حذف این پروژه را ندارید." },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const admin = createAdminClient();
    const { error } = await admin
      .from("projects")
      .delete()
      .eq("id", access.row.id);

    if (error) {
      return NextResponse.json(
        { error: "حذف پروژه ناموفق بود." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { deleted: true },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("[api/projects/[id]] DELETE error:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در حذف پروژه." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
