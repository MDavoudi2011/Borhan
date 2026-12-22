"use client";

import { clearAppCachePrefix } from "@/lib/app-cache";
import { bundleProjectFiles } from "@/lib/projects/lean-bundler";
import type {
  ProjectCommentItem,
  ProjectCommentsPage,
  ProjectDetail,
  ProjectDetailBundle,
  ProjectFileDraft,
  ProjectFileItem,
  ProjectListItem,
  ProjectScopeOption,
  ProjectSortOption,
  ProjectTagSlug,
  ProjectTemplateId,
  ProjectVerificationResponse,
  ProjectVisibility,
} from "@/lib/projects/types";

export interface FetchProjectsParams {
  readonly scope?: ProjectScopeOption;
  readonly tag?: ProjectTagSlug | null;
  readonly search?: string;
  readonly sort?: ProjectSortOption;
  readonly limit?: number;
  readonly offset?: number;
}

export async function fetchProjects(
  params: FetchProjectsParams = {}
): Promise<ProjectListItem[]> {
  const qs = new URLSearchParams();
  if (params.scope) qs.set("scope", params.scope);
  if (params.tag) qs.set("tag", params.tag);
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.sort) qs.set("sort", params.sort);
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.offset) qs.set("offset", String(params.offset));

  const response = await fetch(`/api/projects?${qs.toString()}`, {
    method: "GET",
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => null)) as
    | { projects?: ProjectListItem[]; error?: string }
    | null;

  if (!response.ok || !payload?.projects) {
    throw new Error(payload?.error ?? "دریافت فهرست پروژه‌ها ناموفق بود.");
  }

  return payload.projects;
}

export async function fetchProjectDetail(
  idOrSlug: string
): Promise<ProjectDetailBundle> {
  const response = await fetch(
    `/api/projects/${encodeURIComponent(idOrSlug)}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );

  const payload = (await response.json().catch(() => null)) as
    | (ProjectDetailBundle & { error?: string })
    | null;

  if (response.status === 404) {
    throw new Error("NOT_FOUND");
  }
  if (!response.ok || !payload?.project) {
    throw new Error(payload?.error ?? "دریافت اطلاعات پروژه ناموفق بود.");
  }

  return {
    project: payload.project,
    files: payload.files ?? [],
    comments: payload.comments ?? [],
    comments_next_cursor: payload.comments_next_cursor ?? null,
    comments_total: payload.comments_total ?? payload.comments?.length ?? 0,
    discussions: payload.discussions ?? [],
  };
}

export async function fetchProjectComments(
  idOrSlug: string,
  cursor?: string | null
): Promise<ProjectCommentsPage> {
  const qs = new URLSearchParams();
  if (cursor) qs.set("cursor", cursor);
  const query = qs.toString();
  const response = await fetch(
    `/api/projects/${encodeURIComponent(idOrSlug)}/comments${query ? `?${query}` : ""}`,
    { method: "GET", cache: "no-store" }
  );

  const payload = (await response.json().catch(() => null)) as
    | (ProjectCommentsPage & { error?: string })
    | null;

  if (!response.ok || !payload?.comments) {
    throw new Error(payload?.error ?? "دریافت نظرات ناموفق بود.");
  }

  return {
    comments: payload.comments,
    next_cursor: payload.next_cursor ?? null,
    total: payload.total ?? payload.comments.length,
  };
}

export async function createProject(input: {
  readonly title: string;
  readonly summary: string;
  readonly visibility: ProjectVisibility;
  readonly tags: readonly ProjectTagSlug[];
  readonly templateId: ProjectTemplateId;
}): Promise<{ id: string; slug: string }> {
  const response = await fetch("/api/projects", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const payload = (await response.json().catch(() => null)) as
    | { project?: { id: string; slug: string }; error?: string }
    | null;

  if (!response.ok || !payload?.project) {
    throw new Error(payload?.error ?? "ساخت پروژه ناموفق بود.");
  }

  clearAppCachePrefix("projects:");
  return payload.project;
}

export async function updateProject(
  idOrSlug: string,
  input: {
    readonly title?: string;
    readonly summary?: string;
    readonly notes_md?: string;
    readonly visibility?: ProjectVisibility;
    readonly tags?: readonly ProjectTagSlug[];
    readonly files?: readonly ProjectFileDraft[];
  }
): Promise<{ project: ProjectDetail; files: ProjectFileItem[] }> {
  const response = await fetch(
    `/api/projects/${encodeURIComponent(idOrSlug)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  );

  const payload = (await response.json().catch(() => null)) as
    | { project?: ProjectDetail; files?: ProjectFileItem[]; error?: string }
    | null;

  if (!response.ok || !payload?.project) {
    throw new Error(payload?.error ?? "ذخیرهٔ تغییرات پروژه ناموفق بود.");
  }

  clearAppCachePrefix("projects:");
  return {
    project: payload.project,
    files: payload.files ?? [],
  };
}

export async function deleteProject(idOrSlug: string): Promise<void> {
  const response = await fetch(
    `/api/projects/${encodeURIComponent(idOrSlug)}`,
    { method: "DELETE" }
  );

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(payload?.error ?? "حذف پروژه ناموفق بود.");
  }

  clearAppCachePrefix("projects:");
}

export async function verifyProjectFiles(
  idOrSlug: string,
  input: {
    readonly files: readonly ProjectFileDraft[];
    readonly persist: boolean;
    readonly signal?: AbortSignal;
  }
): Promise<ProjectVerificationResponse> {
  const response = await fetch(
    `/api/projects/${encodeURIComponent(idOrSlug)}/verify`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        files: input.files,
        persist: input.persist,
      }),
      signal: input.signal,
    }
  );

  const payload = (await response.json().catch(() => null)) as
    | (ProjectVerificationResponse & { error?: string })
    | null;

  if (!response.ok || !payload) {
    const message =
      (typeof payload?.error === "string" ? payload.error : null) ??
      "بررسی پروژه با خطا روبه‌رو شد.";
    throw new Error(message);
  }

  if (payload.persisted) {
    clearAppCachePrefix("projects:");
  }

  return payload;
}

export async function toggleProjectStar(
  idOrSlug: string
): Promise<{ starred: boolean; stars_count: number }> {
  const response = await fetch(
    `/api/projects/${encodeURIComponent(idOrSlug)}/star`,
    { method: "POST" }
  );

  const payload = (await response.json().catch(() => null)) as
    | { starred?: boolean; stars_count?: number; error?: string }
    | null;

  if (!response.ok || typeof payload?.starred !== "boolean") {
    throw new Error(payload?.error ?? "ثبت ستاره ناموفق بود.");
  }

  clearAppCachePrefix("projects:");
  return {
    starred: payload.starred,
    stars_count: payload.stars_count ?? 0,
  };
}

export async function forkProject(
  idOrSlug: string
): Promise<{ id: string; slug: string }> {
  const response = await fetch(
    `/api/projects/${encodeURIComponent(idOrSlug)}/fork`,
    { method: "POST" }
  );

  const payload = (await response.json().catch(() => null)) as
    | { id?: string; slug?: string; error?: string }
    | null;

  if (!response.ok || !payload?.id || !payload.slug) {
    throw new Error(payload?.error ?? "انشعاب‌گیری از پروژه ناموفق بود.");
  }

  clearAppCachePrefix("projects:");
  return { id: payload.id, slug: payload.slug };
}

export async function createProjectComment(
  idOrSlug: string,
  body: string
): Promise<ProjectCommentItem> {
  const response = await fetch(
    `/api/projects/${encodeURIComponent(idOrSlug)}/comments`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    }
  );

  const payload = (await response.json().catch(() => null)) as
    | { comment?: ProjectCommentItem; error?: string }
    | null;

  if (!response.ok || !payload?.comment) {
    throw new Error(payload?.error ?? "ثبت نظر ناموفق بود.");
  }

  clearAppCachePrefix("projects:");
  return payload.comment;
}

export async function deleteProjectComment(
  idOrSlug: string,
  commentId: string
): Promise<void> {
  const response = await fetch(
    `/api/projects/${encodeURIComponent(idOrSlug)}/comments/${encodeURIComponent(commentId)}`,
    { method: "DELETE" }
  );

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(payload?.error ?? "حذف نظر ناموفق بود.");
  }

  clearAppCachePrefix("projects:");
}

export function downloadBundledLeanFile(
  slug: string,
  files: readonly ProjectFileDraft[]
): void {
  const { bundledCode } = bundleProjectFiles(files);
  const blob = new Blob([bundledCode], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${slug}.lean`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
