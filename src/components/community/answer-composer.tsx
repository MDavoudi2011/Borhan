"use client";

import { useImperativeHandle, useState, type Ref } from "react";
import Link from "next/link";
import { Lock, Send } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { MarkdownLeanEditor } from "@/components/community/markdown-lean-editor";
import { Button } from "@/components/ui/button";
import { COMMUNITY_COPY } from "@/data/community";
import { createAnswerSchema, sanitizeLeanCode } from "@/engine/community-schema";
import { submitForumAnswer } from "@/lib/community";
import type { ForumAnswerDetailRow } from "@/lib/supabase/types";

export interface AnswerComposerHandle {
  prefillLeanCode: (code: string) => void;
}

export interface AnswerComposerProps {
  ref?: Ref<AnswerComposerHandle>;
  postId: string;
  isClosed: boolean;
  defaultLeanTemplate?: string | null;
  onAnswerCreated: (answer: ForumAnswerDetailRow) => void;
}

export function AnswerComposer({
  ref,
  postId,
  isClosed,
  defaultLeanTemplate,
  onAnswerCreated,
}: AnswerComposerProps) {
  const { user, loading } = useAuth();
  const [body, setBody] = useState("");
  const [codeEnabled, setCodeEnabled] = useState(false);
  const [leanCode, setLeanCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      prefillLeanCode(code: string) {
        setCodeEnabled(true);
        setLeanCode(code);
      },
    }),
    []
  );

  if (isClosed) {
    return (
      <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-muted/60 px-4 py-3.5 text-xs font-medium text-muted-foreground">
        <Lock aria-hidden="true" strokeWidth={1.85} className="size-4 shrink-0" />
        <span>{COMMUNITY_COPY.detail.closedNotice}</span>
      </div>
    );
  }

  if (!loading && !user) {
    return (
      <section
        id="answer-composer"
        className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5"
      >
        <h2 className="text-base font-bold text-foreground">
          {COMMUNITY_COPY.composer.guestPromptTitle}
        </h2>
        <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
          {COMMUNITY_COPY.composer.guestPromptDescription}
        </p>
        <Button
          render={<Link href={`/login?next=/community/${postId}`} />}
          nativeButton={false}
          className="w-full sm:w-fit sm:px-6"
        >
          {COMMUNITY_COPY.detail.loginCta}
        </Button>
      </section>
    );
  }

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    const cleanCode = codeEnabled ? sanitizeLeanCode(leanCode) : null;
    const parsed = createAnswerSchema.safeParse({
      postId,
      body,
      leanCode: cleanCode,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "لطفاً متن پاسخ را وارد کنید.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await submitForumAnswer({
        postId,
        body: parsed.data.body,
        leanCode: cleanCode,
      });
      setBody("");
      setCodeEnabled(false);
      setLeanCode("");
      onAnswerCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ارسال پاسخ ناموفق بود.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="answer-composer"
      className="flex flex-col gap-3.5 rounded-2xl border border-border bg-card p-4 sm:p-5"
    >
      <h2 className="text-base font-bold text-foreground">
        {COMMUNITY_COPY.composer.answerHeading}
      </h2>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        <MarkdownLeanEditor
          body={body}
          onBodyChange={setBody}
          bodyPlaceholder={COMMUNITY_COPY.composer.answerPlaceholder}
          bodyMinRows={4}
          leanCode={leanCode}
          codeEnabled={codeEnabled}
          onCodeEnabledChange={setCodeEnabled}
          onLeanCodeChange={setLeanCode}
          defaultLeanTemplate={
            defaultLeanTemplate || COMMUNITY_COPY.composer.starterLeanTemplate
          }
          showVerifiedPreviewHint
        />

        {error ? (
          <p role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={submitting || !user}
            className="w-full sm:w-auto sm:px-6"
          >
            <Send aria-hidden="true" strokeWidth={2} data-icon="inline-start" />
            <span>
              {submitting
                ? COMMUNITY_COPY.composer.submittingAnswerButton
                : COMMUNITY_COPY.composer.submitAnswerButton}
            </span>
          </Button>
        </div>
      </form>
    </section>
  );
}
