import { NextResponse } from "next/server";
import { analyzeProjectProofs } from "@/lib/projects/proof-analyzer";
import { isUuid } from "@/lib/projects/schemas";
import type { ProjectListItem, ProjectOwnerSummary } from "@/lib/projects/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import type { ForumPostType } from "@/lib/supabase/types";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" } as const;

export interface PublicProfileBundle {
  readonly profile: {
    readonly id: string;
    readonly display_name: string | null;
    readonly avatar_url: string | null;
    readonly xp: number;
    readonly streak: number;
    readonly reputation: number;
    readonly role: "user" | "admin";
    readonly created_at: string;
  };
  readonly stats: {
    readonly projects_count: number;
    readonly total_stars: number;
    readonly posts_count: number;
    readonly answers_count: number;
  };
  readonly projects: readonly ProjectListItem[];
  readonly recent_posts: readonly {
    readonly id: string;
    readonly title: string;
    readonly post_type: ForumPostType;
    readonly upvotes_count: number;
    readonly answers_count: number;
    readonly accepted_answer_id: string | null;
    readonly created_at: string;
  }[];
}

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const trimmed = id.trim();
    if (!isUuid(trimmed)) {
      return NextResponse.json(
        { error: "کاربر مورد نظر یافت نشد." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const admin = createAdminClient();
    const viewer = await getAuthenticatedUser().catch(() => null);

    // Strictly select ONLY non-PII public profile columns (never email!)
    const { data: profileRow, error: profileErr } = await admin
      .from("profiles")
      .select("id, display_name, avatar_url, xp, streak, reputation, role, created_at")
      .eq("id", trimmed)
      .maybeSingle();

    if (profileErr || !profileRow) {
      return NextResponse.json(
        { error: "کاربر مورد نظر یافت نشد." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const [
      projectsRes,
      allProjectsCountRes,
      postsCountRes,
      answersCountRes,
      recentPostsRes,
    ] = await Promise.all([
      admin
        .from("projects")
        .select("*")
        .eq("owner_id", profileRow.id)
        .eq("visibility", "public")
        .order("stars_count", { ascending: false })
        .order("updated_at", { ascending: false })
        .limit(20),
      admin
        .from("projects")
        .select("stars_count", { count: "exact" })
        .eq("owner_id", profileRow.id)
        .eq("visibility", "public"),
      admin
        .from("forum_posts")
        .select("id", { count: "exact", head: true })
        .eq("author_id", profileRow.id),
      admin
        .from("forum_answers")
        .select("id", { count: "exact", head: true })
        .eq("author_id", profileRow.id),
      admin
        .from("forum_posts")
        .select(
          "id, title, post_type, upvotes_count, answers_count, accepted_answer_id, created_at"
        )
        .eq("author_id", profileRow.id)
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

    const projectRows = projectsRes.data ?? [];
    const projectIds = projectRows.map((p) => p.id);

    const [filesRes, viewerStarsRes] =
      projectIds.length > 0
        ? await Promise.all([
            admin
              .from("project_files")
              .select("id, project_id, name, content, order_index")
              .in("project_id", projectIds),
            viewer
              ? admin
                  .from("project_stars")
                  .select("project_id")
                  .eq("user_id", viewer.id)
                  .in("project_id", projectIds)
              : Promise.resolve({ data: [] }),
          ])
        : [{ data: [] }, { data: [] }];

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

    const ownerSummary: ProjectOwnerSummary = {
      id: profileRow.id,
      display_name: profileRow.display_name,
      avatar_url: profileRow.avatar_url,
      reputation: profileRow.reputation,
      role: profileRow.role,
    };

    const projects: ProjectListItem[] = projectRows.map((row) => {
      const pFiles = filesByProject.get(row.id) ?? [];
      return {
        id: row.id,
        owner_id: row.owner_id,
        owner: ownerSummary,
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
        declarations_count: analyzeProjectProofs(pFiles).summary.total,
        viewer_starred: starredSet.has(row.id),
        created_at: row.created_at,
        updated_at: row.updated_at,
      };
    });

    const totalStars = (allProjectsCountRes.data ?? []).reduce(
      (sum, row) => sum + (row.stars_count ?? 0),
      0
    );

    const bundle: PublicProfileBundle = {
      profile: {
        id: profileRow.id,
        display_name: profileRow.display_name,
        avatar_url: profileRow.avatar_url,
        xp: profileRow.xp,
        streak: profileRow.streak,
        reputation: profileRow.reputation,
        role: profileRow.role,
        created_at: profileRow.created_at,
      },
      stats: {
        projects_count: allProjectsCountRes.count ?? projectRows.length,
        total_stars: totalStars,
        posts_count: postsCountRes.count ?? 0,
        answers_count: answersCountRes.count ?? 0,
      },
      projects,
      recent_posts: recentPostsRes.data ?? [],
    };

    return NextResponse.json(bundle, {
      status: 200,
      headers: NO_STORE_HEADERS,
    });
  } catch (err) {
    console.error("[api/users/[id]] GET error:", err);
    return NextResponse.json(
      { error: "خطای غیرمنتظره در دریافت پروفایل کاربر." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

