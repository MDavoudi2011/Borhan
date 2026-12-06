"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  HelpCircle,
  MessagesSquare,
  Send,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { CommunityBreadcrumb } from "@/components/community/community-breadcrumb";
import { MarkdownLeanEditor } from "@/components/community/markdown-lean-editor";
import { Button } from "@/components/ui/button";
import { MathText } from "@/components/ui/math-text";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { InlineCode } from "@/components/ui/proof-block";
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

const TYPE_META: Readonly<
  Record<
    ForumPostType,
    { activeClass: string; iconClass: string; Icon: typeof HelpCircle }
  >
> = {
  question: {
    activeClass: "border-primary bg-primary/10 text-primary",
    iconClass: "text-primary",
    Icon: HelpCircle,
  },
  theorem: {
    activeClass: "border-hint-border bg-hint-surface text-hint-foreground",
    iconClass: "text-hint",
    Icon: Sparkles,
  },
  discussion: {
    activeClass:
      "border-success-border bg-success-surface text-success-foreground",
    iconClass: "text-success",
    Icon: MessagesSquare,
  },
};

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
  const [guideOpen, setGuideOpen] = useState(false);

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
      setError(
        parsed.error.issues[0]?.message ?? "لطفاً اطلاعات را کامل وارد کنید."
      );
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
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 pt-6 pb-14 sm:px-6 sm:pt-8">
      <div className="flex flex-col gap-3">
        <CommunityBreadcrumb
          items={[
            { label: COMMUNITY_COPY.breadcrumb.homeLabel, href: "/community" },
            { label: COMMUNITY_COPY.composer.newPageTitle },
          ]}
        />

        <div className="flex items-center gap-2.5">
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">
            {COMMUNITY_COPY.composer.newPageTitle}
          </h1>

          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            aria-label={COMMUNITY_COPY.composer.guideButtonAria}
            title={COMMUNITY_COPY.composer.guideTitle}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <HelpCircle aria-hidden="true" strokeWidth={2.2} className="size-[18px]" />
          </button>
        </div>
      </div>

      {!loading && !user ? (
        <section className="flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-5 text-start sm:p-7">
          <div className="flex flex-col gap-2">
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
          className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-5 text-start sm:p-7"
        >
          {linkedLessonSlug || linkedExerciseSlug ? (
            <div className="flex flex-wrap items-center gap-2">
              {linkedLessonSlug ? (
                <span className="inline-flex min-h-[36px] items-center gap-2 rounded-xl bg-accent px-3 text-xs font-semibold text-accent-foreground">
                  <BookOpen
                    aria-hidden="true"
                    strokeWidth={1.85}
                    className="size-3.5"
                  />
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
                <span className="inline-flex min-h-[36px] items-center gap-2 rounded-xl bg-accent px-3 text-xs font-semibold text-accent-foreground">
                  <Target
                    aria-hidden="true"
                    strokeWidth={1.85}
                    className="size-3.5"
                  />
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

          <fieldset className="flex flex-col gap-2.5">
            <legend className="text-sm font-semibold text-foreground">
              {COMMUNITY_COPY.composer.typeLabel}
            </legend>
            <div className="grid grid-cols-3 gap-2.5">
              {FORUM_POST_TYPES.map((item) => {
                const active = postType === item.value;
                const meta = TYPE_META[item.value];
                const Icon = meta.Icon;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPostType(item.value)}
                    className={cn(
                      "flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-[13px]",
                      active
                        ? meta.activeClass
                        : "border-border bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      strokeWidth={2}
                      className={cn(
                        "size-4 shrink-0",
                        active ? meta.iconClass : "text-muted-foreground"
                      )}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-2.5">
            <label
              htmlFor="forum-post-title"
              className="text-sm font-semibold text-foreground"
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
              className="min-h-[48px] w-full rounded-xl border border-input bg-background px-4 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25 sm:text-base"
            />
          </div>

          <div className="flex flex-col gap-2.5">
            <label
              htmlFor="forum-post-body"
              className="text-sm font-semibold text-foreground"
            >
              {COMMUNITY_COPY.composer.bodyLabel}
            </label>
            <MarkdownLeanEditor
              bodyId="forum-post-body"
              body={body}
              onBodyChange={setBody}
              bodyPlaceholder={COMMUNITY_COPY.composer.bodyPlaceholder}
              bodyMinRows={7}
              leanCode={leanCode}
              codeEnabled={codeEnabled}
              onCodeEnabledChange={setCodeEnabled}
              onLeanCodeChange={setLeanCode}
            />
          </div>

          <fieldset className="flex flex-col gap-2.5">
            <legend className="text-sm font-semibold text-foreground">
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
                      "inline-flex min-h-[40px] items-center gap-0.5 rounded-xl px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45",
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
          </fieldset>

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-destructive-border bg-destructive-surface px-4 py-3 text-xs font-medium text-destructive-foreground"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-5">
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
              className="min-w-[152px]"
            >
              <Send
                aria-hidden="true"
                strokeWidth={2}
                data-icon="inline-start"
              />
              <span>
                {submitting
                  ? COMMUNITY_COPY.composer.submittingPostButton
                  : COMMUNITY_COPY.composer.submitPostButton}
              </span>
            </Button>
          </div>
        </form>
      )}

      <ModalDialog
        open={guideOpen}
        title={COMMUNITY_COPY.composer.guideTitle}
        onClose={() => setGuideOpen(false)}
      >
        <div className="flex flex-col gap-3.5 text-xs">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-secondary/55 px-3.5 py-2.5">
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold text-foreground">
                {COMMUNITY_COPY.composer.guideMathTitle}
              </span>
              <code dir="ltr" className="font-mono text-[11px] text-muted-foreground">
                {COMMUNITY_COPY.composer.guideMathSyntax}
              </code>
            </div>
            <MathText
              text={COMMUNITY_COPY.composer.guideMathPreview}
              className="text-sm font-medium text-foreground"
            />
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl bg-secondary/55 px-3.5 py-2.5">
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold text-foreground">
                {COMMUNITY_COPY.composer.guideCodeTitle}
              </span>
              <code dir="ltr" className="font-mono text-[11px] text-muted-foreground">
                {COMMUNITY_COPY.composer.guideCodeSyntax}
              </code>
            </div>
            <InlineCode>{COMMUNITY_COPY.composer.guideCodePreview}</InlineCode>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl bg-secondary/55 px-3.5 py-2.5">
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold text-foreground">
                {COMMUNITY_COPY.composer.guideBoldTitle}
              </span>
              <code dir="ltr" className="font-mono text-[11px] text-muted-foreground">
                {COMMUNITY_COPY.composer.guideBoldSyntax}
              </code>
            </div>
            <strong className="text-sm font-bold text-foreground">
              {COMMUNITY_COPY.composer.guideBoldPreview}
            </strong>
          </div>

          <div className="rounded-xl border border-border bg-card px-3.5 py-3">
            <p className="font-semibold text-foreground">
              {COMMUNITY_COPY.composer.guideLeanTitle}
            </p>
            <p className="mt-1 leading-[1.85] text-muted-foreground">
              {COMMUNITY_COPY.composer.guideLeanBody}
            </p>
          </div>
        </div>
      </ModalDialog>
    </main>
  );
}
