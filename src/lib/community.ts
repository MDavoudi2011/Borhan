import { clearAppCachePrefix } from "@/lib/app-cache";
import { createClient } from "@/lib/supabase/client";
import type {
  AcceptForumAnswerRpcRow,
  ForumAnswerDetailRow,
  ForumContributorRow,
  ForumFeedFilter,
  ForumFeedItemRow,
  ForumPostDetailRow,
  ForumPostType,
  ForumTagSlug,
  ForumTargetType,
  ForumVoteRpcRow,
} from "@/lib/supabase/types";

export interface ForumFeedCursor {
  readonly pinned: boolean;
  readonly score: number;
  readonly createdAt: string;
  readonly id: string;
}

export interface FetchForumFeedOptions {
  readonly tag?: ForumTagSlug | null;
  readonly filter?: ForumFeedFilter;
  readonly search?: string;
  readonly postType?: ForumPostType | null;
  readonly limit?: number;
  readonly offset?: number;
  readonly cursor?: ForumFeedCursor | null;
}

export async function fetchForumFeed(
  options: FetchForumFeedOptions = {}
): Promise<ForumFeedItemRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("get_forum_feed", {
    p_tag: options.tag ?? null,
    p_filter: options.filter ?? "latest",
    p_search: options.search?.trim() || null,
    p_limit: options.limit ?? 50,
    p_offset: options.offset ?? 0,
    p_post_type: options.postType ?? null,
    p_cursor_pinned: options.cursor?.pinned ?? null,
    p_cursor_score: options.cursor?.score ?? null,
    p_cursor_created_at: options.cursor?.createdAt ?? null,
    p_cursor_id: options.cursor?.id ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as ForumFeedItemRow[];
}

export interface ForumPostDetailBundle {
  readonly post: ForumPostDetailRow | null;
  readonly answers: ForumAnswerDetailRow[];
}

export async function fetchForumPostDetail(
  postId: string
): Promise<ForumPostDetailBundle> {
  const supabase = createClient();
  const [postRes, answersRes] = await Promise.all([
    supabase.rpc("get_forum_post_by_id", { p_post_id: postId }),
    supabase.rpc("get_forum_answers_by_post", { p_post_id: postId }),
  ]);

  if (postRes.error) {
    throw new Error(postRes.error.message);
  }
  if (answersRes.error) {
    throw new Error(answersRes.error.message);
  }

  const post = (postRes.data?.[0] as ForumPostDetailRow | undefined) ?? null;
  const answers = (answersRes.data ?? []) as ForumAnswerDetailRow[];
  return { post, answers };
}

export async function fetchForumTopContributors(
  limit = 5
): Promise<ForumContributorRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("get_forum_top_contributors", {
    p_limit: limit,
  });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as ForumContributorRow[];
}

export async function fetchRelatedForumPosts(input: {
  readonly currentPostId: string;
  readonly tags: readonly string[];
  readonly postType: ForumPostType;
  readonly limit?: number;
}): Promise<ForumFeedItemRow[]> {
  const rows = await fetchForumFeed({ filter: "latest", limit: 30 });
  const tagSet = new Set(input.tags);
  const scored = rows
    .filter((row) => row.id !== input.currentPostId)
    .map((row) => {
      let score = 0;
      for (const t of row.tags) {
        if (tagSet.has(t)) score += 3;
      }
      if (row.post_type === input.postType) score += 1;
      return { row, score };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (
        new Date(b.row.created_at).getTime() -
        new Date(a.row.created_at).getTime()
      );
    });

  return scored.slice(0, input.limit ?? 4).map((item) => item.row);
}

export async function shareCommunityUrl(input: {
  readonly title: string;
  readonly url: string;
}): Promise<"shared" | "copied" | "cancelled"> {
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function"
  ) {
    try {
      await navigator.share({ title: input.title, url: input.url });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "cancelled";
      }
    }
  }

  if (typeof navigator !== "undefined" && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(input.url);
      return "copied";
    } catch {
      return "cancelled";
    }
  }

  return "cancelled";
}

export interface CreatePostInput {
  readonly authorId: string;
  readonly title: string;
  readonly body: string;
  readonly leanCode: string | null;
  readonly postType: ForumPostType;
  readonly tags: readonly ForumTagSlug[];
  readonly linkedLessonSlug?: string | null;
  readonly linkedExerciseSlug?: string | null;
  readonly linkedProjectId?: string | null;
}

export async function createForumPost(input: CreatePostInput): Promise<string> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("forum_posts")
    .insert({
      author_id: input.authorId,
      title: input.title.trim(),
      body: input.body.trim(),
      lean_code: input.leanCode,
      post_type: input.postType,
      tags: [...input.tags],
      linked_lesson_slug: input.linkedLessonSlug ?? null,
      linked_exercise_slug: input.linkedExerciseSlug ?? null,
      linked_project_id: input.linkedProjectId ?? null,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "ثبت گفتگو ناموفق بود.");
  }

  clearAppCachePrefix("community:");
  return data.id;
}

export interface UpdatePostInput {
  readonly title: string;
  readonly body: string;
  readonly leanCode: string | null;
  readonly postType: ForumPostType;
  readonly tags: readonly ForumTagSlug[];
}

export async function updateForumPost(
  postId: string,
  input: UpdatePostInput
): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("forum_posts")
    .update({
      title: input.title.trim(),
      body: input.body.trim(),
      lean_code: input.leanCode,
      post_type: input.postType,
      tags: [...input.tags],
    })
    .eq("id", postId)
    .select("id");

  if (error) {
    throw new Error(error.message);
  }
  if (!data || data.length === 0) {
    throw new Error("شما اجازهٔ ویرایش این گفتگو را ندارید.");
  }
  clearAppCachePrefix("community:");
}

export async function deleteForumPost(postId: string): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("forum_posts")
    .delete()
    .eq("id", postId)
    .select("id");

  if (error) {
    throw new Error(error.message);
  }
  if (!data || data.length === 0) {
    throw new Error("شما اجازهٔ حذف این گفتگو را ندارید.");
  }
  clearAppCachePrefix("community:");
}

export async function adminUpdateForumPostFlags(
  postId: string,
  patch: { readonly is_pinned?: boolean; readonly is_closed?: boolean }
): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("forum_posts")
    .update(patch)
    .eq("id", postId)
    .select("id");

  if (error) {
    throw new Error(error.message);
  }
  if (!data || data.length === 0) {
    throw new Error("شما اجازهٔ تغییر وضعیت این گفتگو را ندارید.");
  }
  clearAppCachePrefix("community:");
}

export async function submitForumAnswer(input: {
  readonly postId: string;
  readonly body: string;
  readonly leanCode: string | null;
}): Promise<ForumAnswerDetailRow> {
  const response = await fetch("/api/community/answers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const payload = (await response.json().catch(() => null)) as
    | { answer?: ForumAnswerDetailRow; error?: string }
    | null;

  if (!response.ok || !payload?.answer) {
    throw new Error(payload?.error ?? "ارسال پاسخ ناموفق بود.");
  }

  clearAppCachePrefix("community:");
  return payload.answer;
}

export async function editForumAnswer(
  answerId: string,
  input: { readonly body: string; readonly leanCode: string | null }
): Promise<ForumAnswerDetailRow> {
  const response = await fetch(`/api/community/answers/${answerId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const payload = (await response.json().catch(() => null)) as
    | { answer?: ForumAnswerDetailRow; error?: string }
    | null;

  if (!response.ok || !payload?.answer) {
    throw new Error(payload?.error ?? "ویرایش پاسخ ناموفق بود.");
  }

  clearAppCachePrefix("community:");
  return payload.answer;
}

export async function deleteForumAnswer(answerId: string): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("forum_answers")
    .delete()
    .eq("id", answerId)
    .select("id");

  if (error) {
    throw new Error(error.message);
  }
  if (!data || data.length === 0) {
    throw new Error("شما اجازهٔ حذف این پاسخ را ندارید.");
  }
  clearAppCachePrefix("community:");
}

export async function toggleForumVote(
  targetType: ForumTargetType,
  targetId: string
): Promise<ForumVoteRpcRow> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("toggle_forum_vote", {
    p_target_type: targetType,
    p_target_id: targetId,
  });

  if (error) {
    throw new Error(error.message);
  }

  const row = data?.[0];
  if (!row) {
    throw new Error("پاسخ نامعتبر از سرور.");
  }

  clearAppCachePrefix("community:");
  return row;
}

export async function acceptForumAnswer(
  postId: string,
  answerId: string | null
): Promise<AcceptForumAnswerRpcRow> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("accept_forum_answer", {
    p_post_id: postId,
    p_answer_id: answerId,
  });

  if (error) {
    throw new Error(error.message);
  }

  const row = data?.[0];
  if (!row) {
    throw new Error("پاسخ نامعتبر از سرور.");
  }

  clearAppCachePrefix("community:");
  clearAppCachePrefix("leaderboard:");
  return row;
}

export async function submitForumReport(input: {
  readonly reporterId: string;
  readonly targetType: ForumTargetType;
  readonly targetId: string;
  readonly reason: string;
}): Promise<void> {
  const response = await fetch("/api/community/reports", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      targetType: input.targetType,
      targetId: input.targetId,
      reason: input.reason.trim(),
    }),
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(payload?.error ?? "ثبت گزارش ناموفق بود.");
  }
}

export function sortForumAnswers(
  answers: readonly ForumAnswerDetailRow[],
  acceptedAnswerId: string | null
): ForumAnswerDetailRow[] {
  return [...answers].sort((a, b) => {
    const aAcc = a.id === acceptedAnswerId ? 1 : 0;
    const bAcc = b.id === acceptedAnswerId ? 1 : 0;
    if (aAcc !== bAcc) return bAcc - aAcc;

    const aVer = a.is_proof_verified ? 1 : 0;
    const bVer = b.is_proof_verified ? 1 : 0;
    if (aVer !== bVer) return bVer - aVer;

    if (a.upvotes_count !== b.upvotes_count) {
      return b.upvotes_count - a.upvotes_count;
    }

    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });
}

