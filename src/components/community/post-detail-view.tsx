"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageSquare } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import {
  AnswerComposer,
  type AnswerComposerHandle,
} from "@/components/community/answer-composer";
import { CommunityBreadcrumb } from "@/components/community/community-breadcrumb";
import { ForumAnswerCard } from "@/components/community/forum-answer-card";
import { ForumQuestionCard } from "@/components/community/forum-question-card";
import { PostDetailSidebar } from "@/components/community/post-detail-sidebar";
import { PostEditModal } from "@/components/community/post-edit-modal";
import { ReportModal } from "@/components/community/report-modal";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { CommunityDetailSkeleton } from "@/components/ui/page-skeletons";
import { RetryErrorCard } from "@/components/ui/retry-error-card";
import { COMMUNITY_COPY, FORUM_POST_TYPES } from "@/data/community";
import { getAppCache, setAppCache } from "@/lib/app-cache";
import {
  acceptForumAnswer,
  adminUpdateForumPostFlags,
  deleteForumAnswer,
  deleteForumPost,
  fetchForumPostDetail,
  fetchRelatedForumPosts,
  sortForumAnswers,
  toggleForumVote,
  type ForumPostDetailBundle,
} from "@/lib/community";
import { toPersianDigits } from "@/lib/format";
import { triggerLeanWarmup } from "@/lib/lean/client";
import type {
  ForumAnswerDetailRow,
  ForumFeedItemRow,
  ForumPostDetailRow,
  ForumTargetType,
} from "@/lib/supabase/types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface DeleteTarget {
  readonly type: ForumTargetType;
  readonly id: string;
}

interface ReportTarget {
  readonly type: ForumTargetType;
  readonly id: string;
}

export function PostDetailView({ postId }: { postId: string }) {
  const router = useRouter();
  const { user, role } = useAuth();
  const isAdmin = role === "admin";
  const isValidUuid = UUID_RE.test(postId);
  const cacheKey = `community:post:${postId}`;
  const cachedInitial = isValidUuid
    ? getAppCache<ForumPostDetailBundle>(cacheKey)
    : null;

  const [post, setPost] = useState<ForumPostDetailRow | null>(
    cachedInitial?.post ?? null
  );
  const [answers, setAnswers] = useState<ForumAnswerDetailRow[]>(
    cachedInitial?.answers ?? []
  );
  const [loading, setLoading] = useState<boolean>(isValidUuid && !cachedInitial);
  const [error, setError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const [votingKey, setVotingKey] = useState<string | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [adminBusy, setAdminBusy] = useState(false);
  const [editPostOpen, setEditPostOpen] = useState(false);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const initialRelated = isValidUuid
    ? getAppCache<ForumFeedItemRow[]>(`community:related:${postId}`)
    : null;
  const [relatedPosts, setRelatedPosts] = useState<ForumFeedItemRow[]>(
    initialRelated ?? []
  );
  const [loadingRelated, setLoadingRelated] = useState(!initialRelated);
  const composerRef = useRef<AnswerComposerHandle>(null);

  useEffect(() => {
    triggerLeanWarmup();
  }, []);

  useEffect(() => {
    if (!isValidUuid) return;
    let active = true;
    const hasCached = Boolean(getAppCache<ForumPostDetailBundle>(cacheKey));

    async function load(): Promise<void> {
      try {
        const bundle = await fetchForumPostDetail(postId);
        if (!active) return;
        const sorted = bundle.post
          ? sortForumAnswers(bundle.answers, bundle.post.accepted_answer_id)
          : [];
        setPost(bundle.post);
        setAnswers(sorted);
        setAppCache(cacheKey, { post: bundle.post, answers: sorted });
        setError(false);
        setLoading(false);
      } catch {
        if (!active) return;
        if (!hasCached) setError(true);
        setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [postId, isValidUuid, cacheKey, reloadTick]);

  const postIdForRelated = post?.id ?? null;
  const postTypeForRelated = post?.post_type ?? null;
  const postTagsKey = post?.tags.join(",") ?? "";

  useEffect(() => {
    if (!postIdForRelated || !postTypeForRelated) return;
    const relatedCacheKey = `community:related:${postIdForRelated}`;
    let active = true;

    async function loadRelated(): Promise<void> {
      if (!postIdForRelated || !postTypeForRelated) return;
      try {
        const items = await fetchRelatedForumPosts({
          currentPostId: postIdForRelated,
          tags: postTagsKey ? postTagsKey.split(",") : [],
          postType: postTypeForRelated,
          limit: 4,
        });
        if (!active) return;
        setAppCache(relatedCacheKey, items);
        setRelatedPosts(items);
      } catch {
        // Non-critical sidebar data
      } finally {
        if (active) setLoadingRelated(false);
      }
    }

    void loadRelated();
    return () => {
      active = false;
    };
  }, [postIdForRelated, postTypeForRelated, postTagsKey]);

  const handleCompleteInAnswer = useCallback((code: string) => {
    composerRef.current?.prefillLeanCode(code);
    window.requestAnimationFrame(() => {
      document
        .getElementById("answer-composer")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, []);

  async function handleVote(
    targetType: ForumTargetType,
    targetId: string
  ): Promise<void> {
    if (!user) {
      setLoginPromptOpen(true);
      return;
    }
    const key = `${targetType}:${targetId}`;
    setActionError(null);
    setVotingKey(key);
    try {
      const res = await toggleForumVote(targetType, targetId);
      if (targetType === "post") {
        setPost((prev) => {
          const nextPost = prev
            ? {
                ...prev,
                viewer_voted: res.voted,
                upvotes_count: res.upvotes_count,
              }
            : prev;
          if (nextPost) setAppCache(cacheKey, { post: nextPost, answers });
          return nextPost;
        });
      } else {
        setAnswers((prev) => {
          const nextAnswers = sortForumAnswers(
            prev.map((a) =>
              a.id === targetId
                ? {
                    ...a,
                    viewer_voted: res.voted,
                    upvotes_count: res.upvotes_count,
                  }
                : a
            ),
            post?.accepted_answer_id ?? null
          );
          if (post) setAppCache(cacheKey, { post, answers: nextAnswers });
          return nextAnswers;
        });
      }
    } catch {
      setActionError("ثبت رأی ناموفق بود. لطفاً دوباره تلاش کنید.");
    } finally {
      setVotingKey(null);
    }
  }

  async function handleToggleAccept(answerId: string): Promise<void> {
    if (!post) return;
    setActionError(null);
    setAcceptingId(answerId);
    try {
      const nextTarget = post.accepted_answer_id === answerId ? null : answerId;
      const res = await acceptForumAnswer(post.id, nextTarget);
      const nextAcceptedId = res.accepted_answer_id;
      const nextPost = { ...post, accepted_answer_id: nextAcceptedId };
      const nextAnswers = sortForumAnswers(answers, nextAcceptedId);
      setPost(nextPost);
      setAnswers(nextAnswers);
      setAppCache(cacheKey, { post: nextPost, answers: nextAnswers });
    } catch {
      setActionError("ثبت پاسخ پذیرفته‌شده ناموفق بود. لطفاً دوباره تلاش کنید.");
    } finally {
      setAcceptingId(null);
    }
  }

  async function handleToggleAdminFlag(flag: "is_pinned" | "is_closed"): Promise<void> {
    if (!post || !isAdmin) return;
    setActionError(null);
    setAdminBusy(true);
    try {
      const nextVal = !post[flag];
      await adminUpdateForumPostFlags(post.id, { [flag]: nextVal });
      setPost((prev) => (prev ? { ...prev, [flag]: nextVal } : prev));
    } catch {
      setActionError("تغییر وضعیت گفتگو ناموفق بود. لطفاً دوباره تلاش کنید.");
    } finally {
      setAdminBusy(false);
    }
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget) return;
    setDeleteError(null);
    setDeleting(true);
    try {
      if (deleteTarget.type === "post") {
        await deleteForumPost(deleteTarget.id);
        router.replace("/community");
        return;
      }
      await deleteForumAnswer(deleteTarget.id);
      const nextAnswers = answers.filter((a) => a.id !== deleteTarget.id);
      const nextPost = post
        ? {
            ...post,
            answers_count: Math.max(0, post.answers_count - 1),
            accepted_answer_id:
              post.accepted_answer_id === deleteTarget.id
                ? null
                : post.accepted_answer_id,
          }
        : null;
      setAnswers(nextAnswers);
      setPost(nextPost);
      if (nextPost) {
        setAppCache(cacheKey, { post: nextPost, answers: nextAnswers });
      }
      setDeleteTarget(null);
    } catch {
      setDeleteError("حذف ناموفق بود. لطفاً دوباره تلاش کنید.");
    } finally {
      setDeleting(false);
    }
  }

  function handleOpenReport(type: ForumTargetType, id: string): void {
    if (!user) {
      setLoginPromptOpen(true);
      return;
    }
    setReportTarget({ type, id });
  }

  const handleScrollToComposer = useCallback(() => {
    document
      .getElementById("answer-composer")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
        <CommunityDetailSkeleton />
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-10">
        <RetryErrorCard
          title={COMMUNITY_COPY.detail.loadErrorTitle}
          description={COMMUNITY_COPY.detail.loadErrorDescription}
          backHref="/community"
          backLabel={COMMUNITY_COPY.detail.backToCommunity}
          onRetry={() => {
            setError(false);
            setLoading(true);
            setReloadTick((prev) => prev + 1);
          }}
        />
      </main>
    );
  }

  if (!post) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <h1 className="text-lg font-bold text-foreground">
          {COMMUNITY_COPY.detail.notFoundTitle}
        </h1>
        <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
          {COMMUNITY_COPY.detail.notFoundDescription}
        </p>
        <Button render={<Link href="/community" />} nativeButton={false}>
          {COMMUNITY_COPY.detail.backToCommunity}
        </Button>
      </main>
    );
  }

  const canAcceptAnswers = Boolean(
    user && (user.id === post.author_id || isAdmin)
  );
  const typePlural =
    FORUM_POST_TYPES.find((item) => item.value === post.post_type)
      ?.pluralLabel ?? COMMUNITY_COPY.feed.title;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
      <CommunityBreadcrumb
        items={[
          { label: COMMUNITY_COPY.breadcrumb.homeLabel, href: "/community" },
          { label: typePlural, href: `/community?type=${post.post_type}` },
        ]}
      />

      {actionError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-destructive sm:text-sm"
        >
          {actionError}
        </div>
      ) : null}

      <div className="animate-page-enter grid grid-cols-1 items-start gap-6 lg:grid-cols-[316px_minmax(0,1fr)]">
        <PostDetailSidebar
          post={post}
          answersCount={answers.length}
          relatedPosts={relatedPosts}
          loadingRelated={loadingRelated}
          onScrollToComposer={handleScrollToComposer}
        />

        <div className="order-1 flex min-w-0 flex-col gap-6 lg:order-2">
          <ForumQuestionCard
            post={post}
            viewerId={user?.id ?? null}
            isAdmin={isAdmin}
            voting={votingKey === `post:${post.id}`}
            adminBusy={adminBusy}
            onVote={() => void handleVote("post", post.id)}
            onEdit={() => setEditPostOpen(true)}
            onDelete={() => {
              setDeleteError(null);
              setDeleteTarget({ type: "post", id: post.id });
            }}
            onReport={() => handleOpenReport("post", post.id)}
            onTogglePin={() => void handleToggleAdminFlag("is_pinned")}
            onToggleClose={() => void handleToggleAdminFlag("is_closed")}
            onCompleteInAnswer={handleCompleteInAnswer}
          />

          <section
            aria-label={COMMUNITY_COPY.detail.answersHeading}
            className="flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <MessageSquare
                  aria-hidden="true"
                  strokeWidth={1.9}
                  className="size-4 text-primary"
                />
                <h2 className="text-base font-bold text-foreground">
                  {COMMUNITY_COPY.detail.answersHeading}
                </h2>
                <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-foreground">
                  {toPersianDigits(answers.length)}
                </span>
              </div>
            </div>

            {answers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/60 px-5 py-8 text-center">
                <p className="text-sm font-semibold text-foreground">
                  {COMMUNITY_COPY.detail.noAnswersTitle}
                </p>
                <p className="mt-1.5 text-xs leading-[1.85] text-muted-foreground">
                  {COMMUNITY_COPY.detail.noAnswersDescription}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                {answers.map((answer) => (
                  <ForumAnswerCard
                    key={answer.id}
                    postId={post.id}
                    answer={answer}
                    isAccepted={post.accepted_answer_id === answer.id}
                    canAccept={canAcceptAnswers}
                    viewerId={user?.id ?? null}
                    isAdmin={isAdmin}
                    voting={votingKey === `answer:${answer.id}`}
                    accepting={acceptingId === answer.id}
                    onVote={() => void handleVote("answer", answer.id)}
                    onToggleAccept={() => void handleToggleAccept(answer.id)}
                    onUpdated={(updated) => {
                      const nextAnswers = sortForumAnswers(
                        answers.map((a) => (a.id === updated.id ? updated : a)),
                        post.accepted_answer_id
                      );
                      setAnswers(nextAnswers);
                      setAppCache(cacheKey, { post, answers: nextAnswers });
                    }}
                    onDelete={() => {
                      setDeleteError(null);
                      setDeleteTarget({ type: "answer", id: answer.id });
                    }}
                    onReport={() => handleOpenReport("answer", answer.id)}
                  />
                ))}
              </div>
            )}
          </section>

          <AnswerComposer
            ref={composerRef}
            postId={post.id}
            isClosed={post.is_closed}
            defaultLeanTemplate={post.lean_code}
            onAnswerCreated={(created) => {
              const nextAnswers = sortForumAnswers(
                [...answers, created],
                post.accepted_answer_id
              );
              const nextPost = {
                ...post,
                answers_count: post.answers_count + 1,
              };
              setAnswers(nextAnswers);
              setPost(nextPost);
              setAppCache(cacheKey, { post: nextPost, answers: nextAnswers });
            }}
          />
        </div>
      </div>

      {editPostOpen ? (
        <PostEditModal
          open={editPostOpen}
          post={post}
          onClose={() => setEditPostOpen(false)}
          onSaved={() => setReloadTick((prev) => prev + 1)}
        />
      ) : null}

      <ModalDialog
        open={loginPromptOpen}
        title={COMMUNITY_COPY.detail.loginToInteractTitle}
        onClose={() => setLoginPromptOpen(false)}
      >
        <div className="flex flex-col gap-4">
          <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
            {COMMUNITY_COPY.detail.loginToInteractDescription}
          </p>
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setLoginPromptOpen(false)}
            >
              {COMMUNITY_COPY.detail.cancelLabel}
            </Button>
            <Button
              render={<Link href={`/login?next=/community/${post.id}`} />}
              nativeButton={false}
            >
              {COMMUNITY_COPY.detail.loginCta}
            </Button>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={deleteTarget !== null}
        title={
          deleteTarget?.type === "post"
            ? COMMUNITY_COPY.detail.confirmDeletePostTitle
            : COMMUNITY_COPY.detail.confirmDeleteAnswerTitle
        }
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError(null);
        }}
      >
        <div className="flex flex-col gap-4">
          <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
            {deleteTarget?.type === "post"
              ? COMMUNITY_COPY.detail.confirmDeletePostBody
              : COMMUNITY_COPY.detail.confirmDeleteAnswerBody}
          </p>
          {deleteError ? (
            <p role="alert" className="text-xs text-destructive sm:text-sm">
              {deleteError}
            </p>
          ) : null}
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={deleting}
              onClick={() => {
                setDeleteTarget(null);
                setDeleteError(null);
              }}
            >
              {COMMUNITY_COPY.detail.cancelLabel}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
            >
              {deleting
                ? COMMUNITY_COPY.detail.deletingLabel
                : COMMUNITY_COPY.detail.deleteLabel}
            </Button>
          </div>
        </div>
      </ModalDialog>

      {reportTarget ? (
        <ReportModal
          open={true}
          reporterId={user?.id ?? null}
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          onClose={() => setReportTarget(null)}
        />
      ) : null}
    </main>
  );
}
