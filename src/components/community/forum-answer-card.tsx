"use client";

import { useState } from "react";
import { CheckCircle2, Flag, Pencil, ThumbsUp, Trash2 } from "lucide-react";
import {
  AcceptedAnswerBadge,
  AuthorMeta,
  VerifiedProofBadge,
} from "@/components/community/forum-badges";
import { ForumLeanRunner } from "@/components/community/forum-lean-runner";
import { MarkdownLeanEditor } from "@/components/community/markdown-lean-editor";
import { Button } from "@/components/ui/button";
import { MathText } from "@/components/ui/math-text";
import { COMMUNITY_COPY } from "@/data/community";
import { sanitizeLeanCode, updateAnswerSchema } from "@/engine/community-schema";
import { editForumAnswer } from "@/lib/community";
import { toPersianDigits } from "@/lib/format";
import type { ForumAnswerDetailRow } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export interface ForumAnswerCardProps {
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
  const [editCodeEnabled, setEditCodeEnabled] = useState(Boolean(answer.lean_code));
  const [editCode, setEditCode] = useState(answer.lean_code ?? "");
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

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
      className={cn(
        "flex flex-col gap-3.5 rounded-2xl border bg-card p-4 transition-colors sm:p-5",
        isAccepted ? "border-success-border ring-1 ring-success/20" : "border-border"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <AuthorMeta
          name={answer.author_name}
          avatarUrl={answer.author_avatar_url}
          reputation={answer.author_reputation}
          role={answer.author_role}
          createdAt={answer.created_at}
          showReputation
        />

        <div className="flex flex-wrap items-center gap-1.5">
          {isAccepted ? <AcceptedAnswerBadge /> : null}
          {answer.is_proof_verified ? <VerifiedProofBadge /> : null}
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSaveEdit} className="flex flex-col gap-3">
          <MarkdownLeanEditor
            body={editBody}
            onBodyChange={setEditBody}
            bodyPlaceholder={COMMUNITY_COPY.composer.answerPlaceholder}
            bodyMinRows={4}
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
          <MathText
            text={answer.body}
            className="text-sm leading-[1.9] text-foreground sm:text-[0.9375rem]"
          />

          {answer.lean_code ? (
            <ForumLeanRunner code={answer.lean_code} mode="answer" />
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={voting || isAuthor}
                title={isAuthor ? COMMUNITY_COPY.detail.ownVoteHint : undefined}
                onClick={onVote}
                aria-pressed={answer.viewer_voted}
                className={cn(
                  "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
                  answer.viewer_voted
                    ? "border-accent-border bg-accent text-accent-foreground"
                    : "border-input bg-background text-foreground hover:bg-muted"
                )}
              >
                <ThumbsUp aria-hidden="true" strokeWidth={1.9} className="size-3.5" />
                <span>{COMMUNITY_COPY.detail.helpfulButton}</span>
                <span className="rounded-md bg-card/80 px-1.5 py-0.5 text-xs font-bold">
                  {toPersianDigits(answer.upvotes_count)}
                </span>
              </button>

              {canAccept ? (
                <button
                  type="button"
                  disabled={accepting}
                  onClick={onToggleAccept}
                  className={cn(
                    "inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isAccepted
                      ? "border-success-border bg-success-surface text-success-foreground hover:bg-success-surface/80"
                      : "border-input bg-background text-foreground hover:border-success-border hover:bg-success-surface/50"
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
              {canModify ? (
                <>
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <Pencil aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                    <span>{COMMUNITY_COPY.detail.editLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDelete}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive-surface/60"
                  >
                    <Trash2 aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                    <span>{COMMUNITY_COPY.detail.deleteLabel}</span>
                  </button>
                </>
              ) : null}

              {!isAuthor ? (
                <button
                  type="button"
                  onClick={onReport}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Flag aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                  <span>{COMMUNITY_COPY.detail.reportLabel}</span>
                </button>
              ) : null}
            </div>
          </div>
        </>
      )}
    </article>
  );
}

