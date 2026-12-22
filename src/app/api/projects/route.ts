import { NextResponse } from "next/server";
import { PROJECT_TEMPLATES } from "@/data/projects";
import { readJsonWithLimit } from "@/lib/http/read-json";
import { isSameOriginRequest } from "@/lib/http/same-origin";
import {
  MAX_PROJECT_OFFSET,
  MAX_PROJECT_SEARCH_LENGTH,
  sanitizeProjectSearch,
} from "@/lib/projects/search-query";
import { analyzeProjectProofs } from "@/lib/projects/proof-analyzer";
import {
  createProjectSchema,
  generateProjectSlug,
  PROJECT_TAG_SLUGS,
} from "@/lib/projects/schemas";
import {
  fallbackOwner,
  loadProjectOwnerMap,
} from "@/lib/projects/server-helpers";
import type {
  ProjectListItem,
  ProjectScopeOption,
  ProjectSortOption,
  ProjectTagSlug,
} from "@/lib/projects/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

function parseScope(raw: string | null): ProjectScopeOption {
  if (raw === "mine" || raw === "starred") return raw;
  return "public";
}

function parseSort(raw: string | null): ProjectSortOption {
  if (raw === "newest" || raw === "forks" || raw === "updated") return raw;
  return "stars";
}

function parseLimit(raw: string | null): number {
  if (raw === null || raw.trim() === "") return 30;
  const num = Number(raw);
  if (!Number.isFinite(num)) return 30;
  return Math.max(1, Math.min(Math.floor(num), 60));
}

function parseOffset(raw: string | null): number {
  if (raw === null || raw.trim() === "") return 0;
  const num = Number(raw);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.floor(num));
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const scope = parseScope(url.searchParams.get("scope"));
    const sort = parseSort(url.searchParams.get("sort"));
    const verifiedOnly = url.searchParams.get("verified") === "true";
    const rawSearch = url.searchParams.get("search")?.trim() ?? "";
    if (rawSearch.length > MAX_PROJECT_SEARCH_LENGTH) {
      return NextResponse.json(
        { error: "عبارت جستجو بیش از حد طولانی است." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    const search = sanitizeProjectSearch(rawSearch);
    const rawTag = url.searchParams.get("tag")?.trim() ?? "";
    const tag = PROJECT_TAG_SLUGS.includes(rawTag as ProjectTagSlug)
      ? (rawTag as ProjectTagSlug)
      : null;
    const limit = parseLimit(url.searchParams.get("limit"));
    const offset = parseOffset(url.searchParams.get("offset"));
    if (offset > MAX_PROJECT_OFFSET) {
      return NextResponse.json(
        { error: "مقدار offset بیش از حد مجاز است." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const user = await getAuthenticatedUser().catch(() => null);
    if ((scope === "mine" || scope === "starred") && !user) {
      return NextResponse.json(
        { projects: [] },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    const admin = createAdminClient();
    let starredFilterIds: string[] | null = null;

    if (scope === "starred" && user) {
      const { data: starRows, error: starError } = await admin
        .from("project_stars")
        .select("project_id")
        .eq("user_id", user.id);

      if (starError) {
        return NextResponse.json(
          { error: "دریافت پروژه‌های ستاره‌دار ناموفق بود." },
          { status: 500, headers: NO_STORE_HEADERS }
        );
      }

      starredFilterIds = (starRows ?? []).map((r) => r.project_id);
      if (starredFilterIds.length === 0) {
        return NextResponse.json(
          { projects: [] },
          { status: 200, headers: NO_STORE_HEADERS }
        );
      }
    }

    let query = admin.from("projects").select("*");

    if (scope === "mine" && user) {
      query = query.eq("owner_id", user.id);
    } else if (scope === "starred" && user && starredFilterIds) {
      query = query.in("id", starredFilterIds);
      query = query.or(`visibility.eq.public,owner_id.eq.${user.id}`);
    } else {
      query = query.eq("visibility", "public");
    }

    if (verifiedOnly) {
      query = query.eq("is_verified", true);
    }
    if (tag) {
      query = query.contains("tags", [tag]);
    }
    if (search) {
      query = query.or(`title.ilike.%${search}%,summary.ilike.%${search}%`);
    }

    if (sort === "newest") {
      query = query.order("created_at", { ascending: false });
    } else if (sort === "forks") {
      query = query
        .order("forks_count", { ascending: false })
        .order("created_at", { ascending: false });
    } else if (sort === "updated") {
      query = query.order("updated_at", { ascending: false });
    } else {
      query = query
        .order("stars_count", { ascending: false })
        .order("created_at", { ascending: false });
    }

    query = query.range(offset, offset + limit - 1);

    const { data: rows, error } = await query;
    if (error) {
      console.error("[api/projects] GET error:", error.message);
      return NextResponse.json(
        { error: "بارگذاری پروژه‌ها ناموفق بود." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    const projectRows = rows ?? [];
    if (projectRows.length === 0) {
      return NextResponse.json(
        { projects: [] },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    const projectIds = projectRows.map((p) => p.id);
    const ownerIds = projectRows.map((p) => p.owner_id);

    const [owners, filesRes, viewerStarsRes] = await Promise.all([
      loadProjectOwnerMap(ownerIds),
      admin
        .from("project_files")
        .select("id, project_id, name, content, order_index")
        .in("project_id", projectIds),
      user
        ? admin
            .from("project_stars")
            .select("project_id")
            .eq("user_id", user.id)
            .in("project_id", projectIds)
        : Promise.resolve({ data: [] }),
    ]);

    const filesByProject = new Map<
      string,
      { id: string; name: string; content: string; order_index: number }[]
    >();
    for (const file of filesRes.data ?? []) {
      const list = filesByProject.get(file.project_id) ?? [];
      list.push({
        id: file.id,
        name: file.name,
        content: file.content,
        order_index: file.order_index,
      });
      filesByProject.set(file.project_id, list);
    }

    const starredSet = new Set(
      (viewerStarsRes.data ?? []).map((s) => s.project_id)
    );

    const projects: ProjectListItem[] = projectRows.map((row) => {
      const pFiles = filesByProject.get(row.id) ?? [];
      const declCount = analyzeProjectProofs(pFiles).summary.total;
      return {
        id: row.id,
        owner_id: row.owner_id,
        owner: owners.get(row.owner_id) ?? fallbackOwner(row.owner_id),
        slug: row.slug,
        title: row.title,
        summary: row.summary,
        visibility: row.visibility,
        tags: row.tags,
        forked_from_id: row.forked_from_id,
        is_verified: row.is_verified,
        last_verified_engine: row.last_verified_engine,
        stars_count: row.stars_count,
        forks_count: row.forks_count,
        comments_count: row.comments_count,
        files_count: pFiles.length,
        declarations_count: declCount,
        viewer_starred: starredSet.has(row.id),
        created_at: row.created_at,
        updated_at: row.updated_at,
      };
    });

    return NextResponse.json(
      { projects },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("[api/projects] GET unhandled:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در دریافت پروژه‌ها." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request: Request) {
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
        { error: "برای ساخت پروژه باید وارد حساب کاربری خود شوید." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const bodyResult = await readJsonWithLimit(request);
    if (!bodyResult.ok) {
      return NextResponse.json(
        { error: bodyResult.message },
        { status: bodyResult.status, headers: NO_STORE_HEADERS }
      );
    }
    const parsed = createProjectSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      const firstIssue =
        parsed.error.issues[0]?.message ?? "اطلاعات پروژه نامعتبر است.";
      return NextResponse.json(
        { error: firstIssue },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { title, summary, visibility, tags, templateId } = parsed.data;
    const template =
      PROJECT_TEMPLATES.find((t) => t.id === templateId) ?? PROJECT_TEMPLATES[0];

    const admin = createAdminClient();
    await admin
      .from("profiles")
      .upsert({ id: user.id }, { onConflict: "id", ignoreDuplicates: true });

    const slug = generateProjectSlug(title);
    const { data: inserted, error: insertError } = await admin
      .from("projects")
      .insert({
        owner_id: user.id,
        slug,
        title,
        summary,
        notes_md: template.notes_md,
        visibility,
        tags: [...tags],
        is_verified: false,
      })
      .select("id, slug")
      .single();

    if (insertError || !inserted) {
      console.error("[api/projects] POST insert error:", insertError?.message);
      return NextResponse.json(
        { error: "ثبت پروژه ناموفق بود. لطفاً دوباره تلاش کنید." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    const fileRows = template.files.map((f) => ({
      project_id: inserted.id,
      name: f.name,
      content: f.content,
      order_index: f.order_index,
    }));

    const { error: filesError } = await admin
      .from("project_files")
      .insert(fileRows);

    if (filesError) {
      console.error("[api/projects] POST files error:", filesError.message);
      await admin.from("projects").delete().eq("id", inserted.id);
      return NextResponse.json(
        { error: "ساخت فایل‌های آغازین پروژه ناموفق بود." },
        { status: 500, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { project: inserted },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("[api/projects] POST unhandled:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در ساخت پروژه." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

