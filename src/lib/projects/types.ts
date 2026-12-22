import type { FormattedGoal } from "@/engine/lean-checker/ast";
import type { LeanEngineSource } from "@/lib/lean/types";
import type { ProfileRole, ProjectTagSlug, ProjectVisibility } from "@/lib/supabase/types";

export type { ProjectTagSlug, ProjectVisibility };

export type ProjectSortOption = "stars" | "newest" | "forks" | "updated";
export type ProjectScopeOption = "public" | "mine" | "starred";
export type ProjectTemplateId = "empty" | "math-theorem" | "multi-file" | "nat-induction";

export type ProofDeclarationKind =
  | "theorem"
  | "lemma"
  | "def"
  | "inductive"
  | "structure"
  | "example";

export interface ProjectOwnerSummary {
  readonly id: string;
  readonly display_name: string | null;
  readonly avatar_url: string | null;
  readonly reputation: number;
  readonly role: ProfileRole;
}

export interface ProjectForkSummary {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly owner_name: string | null;
}

export interface ProjectFileItem {
  readonly id: string;
  readonly project_id: string;
  readonly name: string;
  readonly content: string;
  readonly order_index: number;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface ProjectFileDraft {
  readonly id: string;
  readonly name: string;
  readonly content: string;
  readonly order_index: number;
}

export interface ProjectListItem {
  readonly id: string;
  readonly owner_id: string;
  readonly owner: ProjectOwnerSummary;
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly visibility: ProjectVisibility;
  readonly tags: readonly string[];
  readonly forked_from_id: string | null;
  readonly is_verified: boolean;
  readonly last_verified_engine: LeanEngineSource | null;
  readonly stars_count: number;
  readonly forks_count: number;
  readonly comments_count: number;
  readonly files_count: number;
  readonly declarations_count: number;
  readonly viewer_starred: boolean;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface ProjectDetail {
  readonly id: string;
  readonly owner_id: string;
  readonly owner: ProjectOwnerSummary;
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly notes_md: string;
  readonly visibility: ProjectVisibility;
  readonly tags: readonly string[];
  readonly forked_from_id: string | null;
  readonly forked_from: ProjectForkSummary | null;
  readonly is_verified: boolean;
  readonly last_verified_engine: LeanEngineSource | null;
  readonly stars_count: number;
  readonly forks_count: number;
  readonly comments_count: number;
  readonly viewer_starred: boolean;
  readonly is_owner: boolean;
  readonly can_edit: boolean;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface ProjectCommentItem {
  readonly id: string;
  readonly project_id: string;
  readonly author_id: string;
  readonly author_name: string | null;
  readonly author_avatar_url: string | null;
  readonly author_reputation: number;
  readonly author_role: ProfileRole;
  readonly body: string;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface ProjectDiscussionItem {
  readonly id: string;
  readonly title: string;
  readonly post_type: "question" | "theorem" | "discussion";
  readonly author_name: string | null;
  readonly author_avatar_url: string | null;
  readonly upvotes_count: number;
  readonly answers_count: number;
  readonly accepted_answer_id: string | null;
  readonly created_at: string;
}

export interface ProjectCommentsPage {
  readonly comments: readonly ProjectCommentItem[];
  readonly next_cursor: string | null;
  readonly total: number;
}

export interface ProjectDetailBundle {
  readonly project: ProjectDetail;
  readonly files: readonly ProjectFileItem[];
  readonly comments: readonly ProjectCommentItem[];
  readonly comments_next_cursor: string | null;
  readonly comments_total: number;
  readonly discussions: readonly ProjectDiscussionItem[];
}

export interface FileLineRange {
  readonly fileId: string;
  readonly fileName: string;
  readonly headerLine: number;
  readonly startLine: number;
  readonly endLine: number;
}

export interface MappedProjectDiagnostic {
  readonly fileId: string;
  readonly fileName: string;
  readonly localLine: number;
  readonly bundledLine: number;
  readonly col: number;
  readonly message: string;
}

export interface ProjectVerificationResponse {
  readonly ok: boolean;
  readonly accomplished: boolean;
  readonly engine: LeanEngineSource;
  readonly warmingUp?: boolean;
  readonly goals: readonly FormattedGoal[];
  readonly error?: MappedProjectDiagnostic;
  readonly diagnostics: readonly MappedProjectDiagnostic[];
  readonly persisted: boolean;
  readonly isVerified: boolean;
  readonly bundledCode?: string;
}

export interface ProofDeclarationNode {
  readonly id: string;
  readonly name: string;
  readonly kind: ProofDeclarationKind;
  readonly signature: string;
  readonly fileId: string;
  readonly fileName: string;
  readonly localLine: number;
  readonly hasSorry: boolean;
  readonly dependencies: readonly string[];
  readonly dependents: readonly string[];
  readonly depth: number;
  readonly x: number;
  readonly y: number;
}

export interface ProofDependencyEdge {
  readonly fromId: string;
  readonly toId: string;
}

export interface ProofBlueprintSummary {
  readonly total: number;
  readonly theorems: number;
  readonly lemmas: number;
  readonly defs: number;
  readonly withSorry: number;
}

export interface ProofBlueprintGraph {
  readonly nodes: readonly ProofDeclarationNode[];
  readonly edges: readonly ProofDependencyEdge[];
  readonly width: number;
  readonly height: number;
  readonly summary: ProofBlueprintSummary;
}
