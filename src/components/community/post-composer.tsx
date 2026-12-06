"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, BookOpen, Send, Target, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { MarkdownLeanEditor } from "@/components/community/markdown-lean-editor";
import { Button } from "@/components/ui/button";
import { MathText } from "@/components/ui/math-text";
import {
  COMMUNITY_COPY,
  FORUM_POST_TYPES,
  FORUM_TAGS,
} from "@/data/community";
import {
  createPostSchema,
  isValidSlug,
  sanitizeLeanCode,
} from "@/engine/community-schema";
import { createForumPost } from "@/lib/community";
import type { ForumPostType, ForumTagSlug } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

export function PostComposer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();

  const initialLesson = searchParams.get("lesson");
  const initialExercise = searchParams.get("exercise");

  const [linkedLessonSlug, setLinkedLessonSlug] = useState<string | null>(
    isValidSlug(initialLesson) ? initialLesson.trim() : null
  );
  const [linkedExerciseSlug, setLinkedExerciseSlug] = useState<string | null>(
    isValidSlug(initialExercise) ? initialExercise.trim() : null
  );

  const [postType, setPostType] = useState<ForumPostType>("question");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [codeEnabled, setCodeEnabled] = useState<boolean>(
    Boolean(linkedExerciseSlug)
  );
  const [leanCode, setLeanCode] = useState<string>(
    linkedExerciseSlug ? COMMUNITY_COPY.composer.starterLeanTemplate : ""
  );
  const [tags, setTags] = useState<ForumTagSlug[]>(() => {
    if (linkedExerciseSlug) return ["tactics"];
    if (linkedLessonSlug) return ["basics"];
    return [];
  });
  const [submitting, setSubmitting] = useState(false);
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
    if (!user) return;

    const cleanCode = codeEnabled ? sanitizeLeanCode(leanCode) : null;
    const parsed = createPostSchema.safeParse({
      title,
      body,
      leanCode: cleanCode,
      postType,
      tags,
      linkedLessonSlug,
      linkedExerciseSlug,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "لطفاً اطلاعات را کامل وارد کنید.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const postId = await createForumPost({
        authorId: user.id,
        title: parsed.data.title,
        body: parsed.data.body,
        leanCode: cleanCode,
        postType: parsed.data.postType,
        tags: parsed.data.tags,
        linkedLessonSlug: parsed.data.linkedLessonSlug ?? null,
        linkedExerciseSlug: parsed.data.linkedExerciseSlug ?? null,
      });
      router.replace(`/community/${postId}`);
    } catch {
      setError("انتشار گفتگو ناموفق بود. لطفاً دوباره تلاش کنید.");
      setSubmitting(false);
    }
  }

  const nextUrl = linkedLessonSlug
    ? `/community/new?lesson=${encodeURIComponent(linkedLessonSlug)}`
    : linkedExerciseSlug
      ? `/community/new?exercise=${encodeURIComponent(linkedExerciseSlug)}`
      : "/community/new";

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 pt-5 pb-10 sm:px-6 sm:pt-7">
      <div className="flex flex-col gap-2">
        <Link
          href="/community"
          className="inline-flex min-h-[40px] w-fit items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowRight aria-hidden="true" strokeWidth={2} className="size-4" />
          <span>{COMMUNITY_COPY.detail.backToCommunity}</span>
        </Link>

        <h1 className="text-xl font-bold text-foreground sm:text-2xl">
          {COMMUNITY_COPY.composer.newPageTitle}
        </h1>
        <p className="text-xs leading-[1.8] text-muted-foreground sm:text-sm">
          <MathText text={COMMUNITY_COPY.composer.newPageSubtitle} />
        </p>
      </div>

      {!loading && !user ? (
        <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-base font-bold text-foreground">
              {COMMUNITY_COPY.composer.guestPromptTitle}
            </h2>
            <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
              {COMMUNITY_COPY.composer.guestPromptDescription}
            </p>
          </div>
          <Button
            render={<Link href={`/login?next=${encodeURIComponent(nextUrl)}`} />}
            nativeButton={false}
            className="w-full sm:w-fit sm:px-6"
          >
            {COMMUNITY_COPY.detail.loginCta}
          </Button>
        </section>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-4 sm:p-6"
        >
          {linkedLessonSlug || linkedExerciseSlug ? (
            <div className="flex flex-wrap items-center gap-2">
              {linkedLessonSlug ? (
                <span className="inline-flex min-h-[36px] items-center gap-2 rounded-xl border border-accent-border bg-accent px-3 text-xs font-semibold text-accent-foreground">
                  <BookOpen aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                  <span>{COMMUNITY_COPY.composer.contextLessonLabel}:</span>
                  <span dir="ltr" className="font-mono text-[11px]">
                    {linkedLessonSlug}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLinkedLessonSlug(null)}
                    aria-label={COMMUNITY_COPY.composer.clearContextLabel}
                    className="ms-1 rounded-md p-0.5 hover:bg-card/60"
                  >
                    <X aria-hidden="true" strokeWidth={2} className="size-3.5" />
                  </button>
                </span>
              ) : null}

              {linkedExerciseSlug ? (
                <span className="inline-flex min-h-[36px] items-center gap-2 rounded-xl border border-accent-border bg-accent px-3 text-xs font-semibold text-accent-foreground">
                  <Target aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                  <span>{COMMUNITY_COPY.composer.contextExerciseLabel}:</span>
                  <span dir="ltr" className="font-mono text-[11px]">
                    {linkedExerciseSlug}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLinkedExerciseSlug(null)}
                    aria-label={COMMUNITY_COPY.composer.clearContextLabel}
                    className="ms-1 rounded-md p-0.5 hover:bg-card/60"
                  >
                    <X aria-hidden="true" strokeWidth={2} className="size-3.5" />
                  </button>
                </span>
              ) : null}
            </div>
          ) : null}

          <fieldset className="flex flex-col gap-2">
            <legend className="text-xs font-bold text-foreground">
              {COMMUNITY_COPY.composer.typeLabel}
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {FORUM_POST_TYPES.map((item) => {
                const active = postType === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setPostType(item.value);
                      if (item.value === "theorem" && !tags.includes("free-theorem") && tags.length < 3) {
                        setTags((prev) => [...prev, "free-theorem"]);
                      }
                    }}
                    className={cn(
                      "flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "border-primary bg-accent text-accent-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="forum-post-title"
              className="text-xs font-bold text-foreground"
            >
              {COMMUNITY_COPY.composer.titleLabel}
            </label>
            <input
              id="forum-post-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={140}
              placeholder={COMMUNITY_COPY.composer.titlePlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-input bg-background px-3.5 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="forum-post-body"
              className="text-xs font-bold text-foreground"
            >
              {COMMUNITY_COPY.composer.bodyLabel}
            </label>
            <MarkdownLeanEditor
              bodyId="forum-post-body"
              body={body}
              onBodyChange={setBody}
              bodyPlaceholder={COMMUNITY_COPY.composer.bodyPlaceholder}
              bodyMinRows={6}
              leanCode={leanCode}
              codeEnabled={codeEnabled}
              onCodeEnabledChange={setCodeEnabled}
              onLeanCodeChange={setLeanCode}
            />
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="text-xs font-bold text-foreground">
              {COMMUNITY_COPY.composer.tagsLabel}
            </legend>
            <div className="flex flex-wrap gap-2">
              {FORUM_TAGS.map((tag) => {
                const active = tags.includes(tag.slug);
                const disabled = !active && tags.length >= 3;
                return (
                  <button
                    key={tag.slug}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => toggleTag(tag.slug)}
                    className={cn(
                      "inline-flex min-h-[40px] items-center rounded-full border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45",
                      active
                        ? "border-primary-border bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {tag.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-destructive-border bg-destructive-surface px-3.5 py-2.5 text-xs font-medium text-destructive-foreground"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
            <Button
              variant="ghost"
              render={<Link href="/community" />}
              nativeButton={false}
            >
              {COMMUNITY_COPY.detail.cancelLabel}
            </Button>
            <Button
              type="submit"
              disabled={submitting || !user}
              className="min-w-[140px]"
            >
              <Send aria-hidden="true" strokeWidth={2} data-icon="inline-start" />
              <span>
                {submitting
                  ? COMMUNITY_COPY.composer.submittingPostButton
                  : COMMUNITY_COPY.composer.submitPostButton}
              </span>
            </Button>
          </div>
        </form>
      )}
    </main>
  );
}

