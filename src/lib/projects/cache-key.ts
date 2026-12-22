import type {
  ProjectScopeOption,
  ProjectSortOption,
  ProjectTagSlug,
} from "./types";

export function buildProjectsListCacheKey(
  userId: string | null,
  scope: ProjectScopeOption,
  tag: ProjectTagSlug | null,
  sort: ProjectSortOption,
  search: string
): string {
  return `projects:list:${userId ?? "guest"}:${scope}:${tag ?? "all"}:${sort}:${search.trim().toLowerCase()}`;
}
