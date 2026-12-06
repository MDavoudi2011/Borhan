"use client";

import { useState } from "react";
import { MarkdownLeanEditor } from "@/components/community/markdown-lean-editor";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/modal-dialog";
import {
  COMMUNITY_COPY,
  FORUM_POST_TYPES,
  FORUM_TAGS,
} from "@/data/community";
import { sanitizeLeanCode, updatePostSchema } from "@/engine/community-schema";
import { updateForumPost } from "@/lib/community";
import type {
  ForumPostDetailRow,
  ForumPostType,
  ForumTagSlug,
} from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export interface PostEditModalProps {
  open: boolean;
  post: ForumPostDetailRow;
  onClose: () => void;
  onSaved: () => void;
}

export function PostEditModal({
  open,
  post,
  onClose,
  onSaved,
}: PostEditModalProps) {
  const [title, setTitle] = useState(post.title);
  const [body, setBody] = useState(post.body);
  const [postType, setPostType] = useState<ForumPostType>(post.post_type);
  const [tags, setTags] = useState<ForumTagSlug[]>(
    post.tags.filter((t): t is ForumTagSlug =>
      FORUM_TAGS.some((item) => item.slug === t)
    )
  );
  const [codeEnabled, setCodeEnabled] = useState(Boolean(post.lean_code));
  const [leanCode, setLeanCode] = useState(post.lean_code ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleTag(slug: ForumTagSlug): void {
    setTags((prev) => {
      if (prev.includes(slug)) return prev.filter((t) => t !== slug);
      if (prev.length >= 3) return prev;
      return [...prev, slug];
    });
  }

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    const cleanCode = codeEnabled ? sanitizeLeanCode(leanCode) : null;
    const parsed = updatePostSchema.safeParse({
      title,
      body,
      leanCode: cleanCode,
      postType,
      tags,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "اطلاعات واردشده نامعتبر است.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await updateForumPost(post.id, {
        title: parsed.data.title,
        body: parsed.data.body,
        leanCode: cleanCode,
        postType: parsed.data.postType,
        tags: parsed.data.tags,
      });
      onSaved();
      onClose();
    } catch {
      setError("ذخیرهٔ تغییرات ناموفق بود. لطفاً دوباره تلاش کنید.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      title={COMMUNITY_COPY.detail.editLabel}
      size="lg"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-1.5">
          {FORUM_POST_TYPES.map((item) => {
            const active = postType === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setPostType(item.value)}
                className={cn(
                  "min-h-[40px] rounded-xl border px-2 text-xs font-semibold transition-colors",
                  active
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={140}
          placeholder={COMMUNITY_COPY.composer.titlePlaceholder}
          className="min-h-[44px] w-full rounded-xl border border-input bg-background px-3.5 text-sm font-medium text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25"
        />

        <MarkdownLeanEditor
          body={body}
          onBodyChange={setBody}
          bodyPlaceholder={COMMUNITY_COPY.composer.bodyPlaceholder}
          bodyMinRows={4}
          leanCode={leanCode}
          codeEnabled={codeEnabled}
          onCodeEnabledChange={setCodeEnabled}
          onLeanCodeChange={setLeanCode}
        />

        <div className="flex flex-wrap gap-2">
          {FORUM_TAGS.map((tag) => {
            const active = tags.includes(tag.slug);
            const disabled = !active && tags.length >= 3;
            return (
              <button
                key={tag.slug}
                type="button"
                disabled={disabled}
                onClick={() => toggleTag(tag.slug)}
                className={cn(
                  "inline-flex min-h-[38px] items-center gap-0.5 rounded-xl px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45",
                  active
                    ? "bg-primary/12 text-primary ring-1 ring-primary/30"
                    : "bg-secondary/70 text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <span aria-hidden="true" className="opacity-60">
                  #
                </span>
                <span>{tag.label}</span>
              </button>
            );
          })}
        </div>

        {error ? (
          <p role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            {COMMUNITY_COPY.detail.cancelLabel}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving
              ? COMMUNITY_COPY.detail.savingLabel
              : COMMUNITY_COPY.detail.saveChangesLabel}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
