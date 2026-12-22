"use client";

import { useState } from "react";
import { Check, CheckCircle2, Flag, Share2 } from "lucide-react";
import {
  AuthorMeta,
  VerifiedProofBadge,
} from "@/components/community/forum-badges";
import { ForumLeanRunner } from "@/components/community/forum-lean-runner";
import { LikeButton } from "@/components/community/like-button";
import { MarkdownLeanEditor } from "@/components/community/markdown-lean-editor";
import { PostActionsMenu } from "@/components/community/post-actions-menu";
import { Button } from "@/components/ui/button";
import { LazyMathText } from "@/components/ui/lazy-math-text";
import { COMMUNITY_COPY } from "@/data/community";
import { sanitizeLeanCode, updateAnswerSchema } from "@/engine/community-schema";
import { editForumAnswer, shareCommunityUrl } from "@/lib/community";
import type { ForumAnswerDetailRow } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export interface ForumAnswerCardProps {
  postId: string;
  answer: ForumAnswerDetailRow;
  isAccepted: boolean;
  canAccept: boolean;
  viewerId: string | null;
  isAdmin: boolean;
  voting: boolean;
  accepting: boolean;
  onVote: () => void;
  onToggleAccept: () => void;
  onUpdated: (next: ForumAnswerDetailRow) => void;
  onDelete: () => void;
  onReport: () => void;
}

export function ForumAnswerCard({
  postId,
  answer,
  isAccepted,
  canAccept,
  viewerId,
  isAdmin,
  voting,
  accepting,
  onVote,
  onToggleAccept,
  onUpdated,
  onDelete,
  onReport,
}: ForumAnswerCardProps) {
  const isAuthor = Boolean(viewerId && viewerId === answer.author_id);
  const canModify = isAuthor || isAdmin;

  const [editing, setEditing] = useState(false);
  const [editBody, setEditBody] = useState(answer.body);
  const [editCodeEnabled, setEditCodeEnabled] = useState(
    Boolean(answer.lean_code)
  );
  const [editCode, setEditCode] = useState(answer.lean_code ?? "");
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [shared, setShared] = useState(false);

  function handleStartEdit(): void {
    setEditBody(answer.body);
    setEditCodeEnabled(Boolean(answer.lean_code));
    setEditCode(answer.lean_code ?? "");
    setEditError(null);
    setEditing(true);
  }

  async function handleShare(): Promise<void> {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/community/${postId}#answer-${answer.id}`;
    const outcome = await shareCommunityUrl({
      title: COMMUNITY_COPY.meta.detailTitle,
      url,
    });
    if (outcome === "shared" || outcome === "copied") {
      setShared(true);
      window.setTimeout(() => setShared(false), 1800);
    }
  }

  async function handleSaveEdit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    const cleanCode = editCodeEnabled ? sanitizeLeanCode(editCode) : null;
    const parsed = updateAnswerSchema.safeParse({
      body: editBody,
      leanCode: cleanCode,
    });
    if (!parsed.success) {
      setEditError(parsed.error.issues[0]?.message ?? "متن پاسخ نامعتبر است.");
      return;
    }

    setSaving(true);
    setEditError(null);
    try {
      const updated = await editForumAnswer(answer.id, {
        body: parsed.data.body,
        leanCode: cleanCode,
      });
      onUpdated({ ...updated, viewer_voted: answer.viewer_voted });
      setEditing(false);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "ذخیرهٔ ویرایش ناموفق بود."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <article
      id={`answer-${answer.id}`}
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border bg-card transition-colors",
        isAccepted ? "border-success-border" : "border-border"
      )}
    >
      {isAccepted ? (
        <div className="flex items-center gap-1.5 border-b border-success-border/60 bg-success-surface/85 px-5 py-2 text-xs font-bold text-success-foreground sm:px-6">
          <CheckCircle2
            aria-hidden="true"
            strokeWidth={2.2}
            className="size-4 text-success"
          />
          <span>{COMMUNITY_COPY.detail.acceptedBadge}</span>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <AuthorMeta
            layout="stacked"
            name={answer.author_name}
            avatarUrl={answer.author_avatar_url}
            reputation={answer.author_reputation}
            role={answer.author_role}
            createdAt={answer.created_at}
            showReputation
          />

          {answer.is_proof_verified ? <VerifiedProofBadge /> : null}
        </div>

        {editing ? (
          <form onSubmit={handleSaveEdit} className="flex flex-col gap-3">
            <MarkdownLeanEditor
              body={editBody}
              onBodyChange={setEditBody}
              bodyPlaceholder={COMMUNITY_COPY.composer.answerPlaceholder}
              bodyMinRows={5}
              leanCode={editCode}
              codeEnabled={editCodeEnabled}
              onCodeEnabledChange={setEditCodeEnabled}
              onLeanCodeChange={setEditCode}
              showVerifiedPreviewHint
            />
            {editError ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {editError}
              </p>
            ) : null}
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setEditing(false);
                  setEditBody(answer.body);
                  setEditCodeEnabled(Boolean(answer.lean_code));
                  setEditCode(answer.lean_code ?? "");
                  setEditError(null);
                }}
              >
                {COMMUNITY_COPY.detail.cancelLabel}
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving
                  ? COMMUNITY_COPY.detail.savingLabel
                  : COMMUNITY_COPY.detail.saveChangesLabel}
              </Button>
            </div>
          </form>
        ) : (
          <>
            <LazyMathText
              text={answer.body}
              className="text-sm leading-[1.95] text-foreground sm:text-[0.9375rem]"
            />

            {answer.lean_code ? (
              <ForumLeanRunner code={answer.lean_code} />
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <LikeButton
                  size="md"
                  count={answer.upvotes_count}
                  liked={answer.viewer_voted}
                  disabled={voting || isAuthor}
                  title={isAuthor ? COMMUNITY_COPY.detail.ownVoteHint : undefined}
                  ariaLabel={COMMUNITY_COPY.detail.likeAriaLabel}
                  onClick={onVote}
                />

                {canAccept ? (
                  <button
                    type="button"
                    disabled={accepting}
                    onClick={onToggleAccept}
                    className={cn(
                      "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isAccepted
                        ? "bg-success-surface text-success-foreground ring-1 ring-success-border hover:bg-success-surface/80"
                        : "bg-secondary/75 text-foreground hover:bg-success-surface/60 hover:text-success-foreground"
                    )}
                  >
                    <CheckCircle2
                      aria-hidden="true"
                      strokeWidth={2}
                      className="size-4 text-success"
                    />
                    <span>
                      {isAccepted
                        ? COMMUNITY_COPY.detail.unacceptButton
                        : COMMUNITY_COPY.detail.acceptButton}
                    </span>
                  </button>
                ) : null}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  aria-label={
                    shared
                      ? COMMUNITY_COPY.detail.shareCopiedLabel
                      : COMMUNITY_COPY.detail.shareLabel
                  }
                  title={
                    shared
                      ? COMMUNITY_COPY.detail.shareCopiedLabel
                      : COMMUNITY_COPY.detail.shareLabel
                  }
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {shared ? (
                    <Check
                      aria-hidden="true"
                      strokeWidth={2.2}
                      className="size-4 text-success"
                    />
                  ) : (
                    <Share2
                      aria-hidden="true"
                      strokeWidth={1.85}
                      className="size-4"
                    />
                  )}
                </button>

                {!isAuthor ? (
                  <button
                    type="button"
                    onClick={onReport}
                    aria-label={COMMUNITY_COPY.detail.reportActionLabel}
                    title={COMMUNITY_COPY.detail.reportActionLabel}
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Flag
                      aria-hidden="true"
                      strokeWidth={1.85}
                      className="size-4"
                    />
                  </button>
                ) : null}

                <PostActionsMenu
                  canModify={canModify}
                  onEdit={handleStartEdit}
                  onDelete={onDelete}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </article>
  );
}
