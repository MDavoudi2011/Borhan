"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock, Eye, Loader2, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LazyMathText } from "@/components/ui/lazy-math-text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { PROJECTS_COPY } from "@/data/projects";
import { formatRelativePersianTime } from "@/engine/community-schema";
import {
  createProjectComment,
  deleteProjectComment,
} from "@/lib/projects/client";
import type { ProjectCommentItem } from "@/lib/projects/types";
import { cn } from "@/lib/utils";

export interface ProjectCommentsTabProps {
  projectId: string;
  projectSlug: string;
  comments: readonly ProjectCommentItem[];
  viewerId: string | null;
  canModerate: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onCommentAdded: (comment: ProjectCommentItem) => void;
  onCommentDeleted: (commentId: string) => void;
}

export function ProjectCommentsTab({
  projectId,
  projectSlug,
  comments,
  viewerId,
  canModerate,
  hasMore,
  loadingMore,
  onLoadMore,
  onCommentAdded,
  onCommentDeleted,
}: ProjectCommentsTabProps) {
  const [body, setBody] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (body.trim().length < 2) {
      setError("متن نظر باید دست‌کم ۲ کاراکتر باشد.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await createProjectComment(projectId, body.trim());
      setBody("");
      setShowPreview(false);
      onCommentAdded(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ثبت نظر ناموفق بود.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(commentId: string): Promise<void> {
    setDeletingId(commentId);
    try {
      await deleteProjectComment(projectId, commentId);
      onCommentDeleted(commentId);
    } catch {
      // Ignore safely
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3">
        {hasMore ? (
          <div className="flex justify-center">
            <Button
              type="button"
              variant="ghost"
              disabled={loadingMore}
              onClick={onLoadMore}
            >
              {loadingMore ? (
                <Loader2
                  aria-hidden="true"
                  strokeWidth={2}
                  data-icon="inline-start"
                  className="animate-spin"
                />
              ) : null}
              <span>
                {loadingMore
                  ? PROJECTS_COPY.comments.loadingMore
                  : PROJECTS_COPY.comments.loadMore}
              </span>
            </Button>
          </div>
        ) : null}
        {comments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/60 px-5 py-10 text-center">
            <p className="text-sm font-bold text-foreground">
              {PROJECTS_COPY.comments.emptyTitle}
            </p>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {PROJECTS_COPY.comments.emptyDescription}
            </p>
          </div>
        ) : (
          comments.map((comment) => {
            const name = comment.author_name || PROJECTS_COPY.directory.fallbackOwner;
            const canDelete = Boolean(
              viewerId && (viewerId === comment.author_id || canModerate)
            );
            return (
              <article
                key={comment.id}
                className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar
                      src={comment.author_avatar_url}
                      name={name}
                      className="size-8 shrink-0"
                    />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-xs font-bold text-foreground sm:text-sm">
                        {name}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Clock aria-hidden="true" strokeWidth={1.85} className="size-3" />
                        <span>{formatRelativePersianTime(comment.created_at)}</span>
                      </span>
                    </div>
                  </div>

                  {canDelete ? (
                    <button
                      type="button"
                      disabled={deletingId === comment.id}
                      onClick={() => void handleDelete(comment.id)}
                      aria-label={PROJECTS_COPY.comments.deleteAria}
                      className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive-surface hover:text-destructive disabled:opacity-50"
                    >
                      <Trash2 aria-hidden="true" strokeWidth={1.85} className="size-4" />
                    </button>
                  ) : null}
                </div>

                <LazyMathText
                  text={comment.body}
                  className="text-xs leading-[1.9] text-foreground sm:text-sm"
                />
              </article>
            );
          })
        )}
      </section>

      {!viewerId ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5">
          <p className="text-xs text-muted-foreground sm:text-sm">
            {PROJECTS_COPY.comments.loginHint}
          </p>
          <Button
            render={<Link href={`/login?next=/projects/${projectSlug}`} />}
            nativeButton={false}
          >
            {PROJECTS_COPY.directory.loginCta}
          </Button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-foreground">
              {PROJECTS_COPY.comments.heading}
            </span>
            <button
              type="button"
              onClick={() => setShowPreview((prev) => !prev)}
              aria-pressed={showPreview}
              className={cn(
                "inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors",
                showPreview
                  ? "bg-primary/12 text-primary"
                  : "bg-secondary text-foreground hover:bg-muted"
              )}
            >
              <Eye aria-hidden="true" strokeWidth={1.9} className="size-3.5" />
              <span>{PROJECTS_COPY.workspace.previewNotesLabel}</span>
            </button>
          </div>

          <div
            className={cn(
              "overflow-hidden rounded-xl border border-input bg-background",
              showPreview &&
                "grid grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-x md:divide-x-reverse md:divide-y-0"
            )}
          >
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={PROJECTS_COPY.comments.placeholder}
              className="w-full resize-y bg-transparent p-3.5 text-sm leading-[1.85] text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            {showPreview ? (
              <div className="min-h-[96px] bg-secondary/20 p-3.5 text-sm">
                {body.trim() ? (
                  <LazyMathText text={body} className="text-sm leading-[1.85]" />
                ) : (
                  <span className="text-xs text-muted-foreground">
                    متنی برای پیش‌نمایش وجود ندارد.
                  </span>
                )}
              </div>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end">
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <Loader2
                  aria-hidden="true"
                  strokeWidth={2}
                  data-icon="inline-start"
                  className="animate-spin"
                />
              ) : (
                <Send aria-hidden="true" strokeWidth={2} data-icon="inline-start" />
              )}
              <span>
                {submitting
                  ? PROJECTS_COPY.comments.submitting
                  : PROJECTS_COPY.comments.submit}
              </span>
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
