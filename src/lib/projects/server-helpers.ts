import type { User } from "@supabase/supabase-js";
import { isUuid } from "@/lib/projects/schemas";
import type {
  ProjectCommentItem,
  ProjectDetail,
  ProjectDiscussionItem,
  ProjectFileItem,
  ProjectForkSummary,
  ProjectOwnerSummary,
} from "@/lib/projects/types";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database, ProfileRole } from "@/lib/supabase/types";

type ProjectTableRow = Database["public"]["Tables"]["projects"]["Row"];

export interface ResolvedProjectAccess {
  readonly row: ProjectTableRow;
  readonly isAdmin: boolean;
  readonly isOwner: boolean;
  readonly canRead: boolean;
  readonly canEdit: boolean;
}

export async function getViewerRole(user: User | null): Promise<ProfileRole> {
  if (!user) return "user";
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  return data?.role === "admin" ? "admin" : "user";
}

export async function resolveProjectByIdOrSlug(
  idOrSlug: string,
  viewer: User | null
): Promise<ResolvedProjectAccess | null> {
  const admin = createAdminClient();
  const column = isUuid(idOrSlug) ? "id" : "slug";

  const [{ data: row, error }, viewerRole] = await Promise.all([
    admin.from("projects").select("*").eq(column, idOrSlug.trim()).maybeSingle(),
    getViewerRole(viewer),
  ]);

  if (error || !row) return null;

  const isAdmin = viewerRole === "admin";
  const isOwner = Boolean(viewer && viewer.id === row.owner_id);
  const canRead = row.visibility === "public" || isOwner || isAdmin;
  const canEdit = isOwner || isAdmin;

  if (!canRead) return null;

  return { row, isAdmin, isOwner, canRead, canEdit };
}

export async function loadProjectOwnerMap(
  ownerIds: readonly string[]
): Promise<Map<string, ProjectOwnerSummary>> {
  const uniqueIds = [...new Set(ownerIds.filter(Boolean))];
  const map = new Map<string, ProjectOwnerSummary>();
  if (uniqueIds.length === 0) return map;

  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("id, display_name, avatar_url, reputation, role")
    .in("id", uniqueIds);

  for (const row of data ?? []) {
    map.set(row.id, {
      id: row.id,
      display_name: row.display_name,
      avatar_url: row.avatar_url,
      reputation: row.reputation,
      role: row.role,
    });
  }

  return map;
}

export function fallbackOwner(ownerId: string): ProjectOwnerSummary {
  return {
    id: ownerId,
    display_name: null,
    avatar_url: null,
    reputation: 0,
    role: "user",
  };
}

export async function loadForkedFromSummary(
  forkedFromId: string | null,
  viewer: User | null,
  isAdmin: boolean
): Promise<ProjectForkSummary | null> {
  if (!forkedFromId) return null;
  const admin = createAdminClient();
  const { data: src } = await admin
    .from("projects")
    .select("id, slug, title, owner_id, visibility")
    .eq("id", forkedFromId)
    .maybeSingle();

  if (!src) return null;
  if (
    src.visibility !== "public" &&
    src.owner_id !== viewer?.id &&
    !isAdmin
  ) {
    return null;
  }

  const { data: owner } = await admin
    .from("profiles")
    .select("display_name")
    .eq("id", src.owner_id)
    .maybeSingle();

  return {
    id: src.id,
    slug: src.slug,
    title: src.title,
    owner_name: owner?.display_name ?? null,
  };
}

export async function buildProjectDetailBundle(
  access: ResolvedProjectAccess,
  viewer: User | null
): Promise<{
  project: ProjectDetail;
  files: ProjectFileItem[];
  comments: ProjectCommentItem[];
  discussions: ProjectDiscussionItem[];
}> {
  const admin = createAdminClient();
  const { row, isAdmin, isOwner, canEdit } = access;

  const [filesRes, commentsRes, discussionsRes, starRes, forkedFrom, owners] =
    await Promise.all([
      admin
        .from("project_files")
        .select("*")
        .eq("project_id", row.id)
        .order("order_index", { ascending: true })
        .order("name", { ascending: true }),
      admin
        .from("project_comments")
        .select("*")
        .eq("project_id", row.id)
        .order("created_at", { ascending: true }),
      admin
        .from("forum_posts")
        .select(
          "id, title, post_type, author_id, upvotes_count, answers_count, accepted_answer_id, created_at"
        )
        .eq("linked_project_id", row.id)
        .order("created_at", { ascending: false })
        .limit(20),
      viewer
        ? admin
            .from("project_stars")
            .select("project_id")
            .eq("user_id", viewer.id)
            .eq("project_id", row.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      loadForkedFromSummary(row.forked_from_id, viewer, isAdmin),
      loadProjectOwnerMap([row.owner_id]),
    ]);

  const commentAuthorIds = (commentsRes.data ?? []).map((c) => c.author_id);
  const discussionAuthorIds = (discussionsRes.data ?? []).map((d) => d.author_id);
  const extraOwners = await loadProjectOwnerMap([
    ...commentAuthorIds,
    ...discussionAuthorIds,
  ]);
  for (const [k, v] of extraOwners) {
    owners.set(k, v);
  }

  const project: ProjectDetail = {
    id: row.id,
    owner_id: row.owner_id,
    owner: owners.get(row.owner_id) ?? fallbackOwner(row.owner_id),
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    notes_md: row.notes_md,
    visibility: row.visibility,
    tags: row.tags,
    forked_from_id: row.forked_from_id,
    forked_from: forkedFrom,
    is_verified: row.is_verified,
    last_verified_engine: row.last_verified_engine,
    stars_count: row.stars_count,
    forks_count: row.forks_count,
    comments_count: row.comments_count,
    viewer_starred: Boolean(starRes.data),
    is_owner: isOwner,
    can_edit: canEdit,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };

  const comments: ProjectCommentItem[] = (commentsRes.data ?? []).map((c) => {
    const author = owners.get(c.author_id) ?? fallbackOwner(c.author_id);
    return {
      id: c.id,
      project_id: c.project_id,
      author_id: c.author_id,
      author_name: author.display_name,
      author_avatar_url: author.avatar_url,
      author_reputation: author.reputation,
      author_role: author.role,
      body: c.body,
      created_at: c.created_at,
      updated_at: c.updated_at,
    };
  });

  const discussions: ProjectDiscussionItem[] = (discussionsRes.data ?? []).map(
    (d) => {
      const author = owners.get(d.author_id) ?? fallbackOwner(d.author_id);
      return {
        id: d.id,
        title: d.title,
        post_type: d.post_type,
        author_name: author.display_name,
        author_avatar_url: author.avatar_url,
        upvotes_count: d.upvotes_count,
        answers_count: d.answers_count,
        accepted_answer_id: d.accepted_answer_id,
        created_at: d.created_at,
      };
    }
  );

  return {
    project,
    files: (filesRes.data ?? []) as ProjectFileItem[],
    comments,
    discussions,
  };
}
