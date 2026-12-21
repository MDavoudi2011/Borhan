import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Heart,
  MessageSquare,
  Plus,
} from "lucide-react";
import { PostTypeBadge } from "@/components/community/forum-badges";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/user-avatar";
import { PROJECTS_COPY } from "@/data/projects";
import { formatRelativePersianTime } from "@/engine/community-schema";
import { toPersianDigits } from "@/lib/format";
import type { ProjectDiscussionItem } from "@/lib/projects/types";
import { cn } from "@/lib/utils";

export interface ProjectDiscussionsTabProps {
  projectSlug: string;
  discussions: readonly ProjectDiscussionItem[];
}

export function ProjectDiscussionsTab({
  projectSlug,
  discussions,
}: ProjectDiscussionsTabProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-foreground sm:text-base">
          {PROJECTS_COPY.discussions.heading}
        </h2>
        <Button
          size="sm"
          render={
            <Link
              href={`/community/new?project=${encodeURIComponent(projectSlug)}`}
            />
          }
          nativeButton={false}
        >
          <Plus aria-hidden="true" strokeWidth={2.2} data-icon="inline-start" />
          <span>{PROJECTS_COPY.discussions.createCta}</span>
        </Button>
      </div>

      {discussions.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
          <MessageSquare
            aria-hidden="true"
            strokeWidth={1.6}
            className="size-8 text-muted-foreground/70"
          />
          <p className="text-sm font-bold text-foreground">
            {PROJECTS_COPY.discussions.emptyTitle}
          </p>
          <p className="max-w-md text-xs leading-[1.85] text-muted-foreground">
            {PROJECTS_COPY.discussions.emptyDescription}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {discussions.map((post) => {
            const solved = Boolean(post.accepted_answer_id);
            const author = post.author_name || PROJECTS_COPY.directory.fallbackOwner;
            return (
              <Link
                key={post.id}
                href={`/community/${post.id}`}
                className="group flex flex-col gap-2.5 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground transition-colors group-hover:text-primary sm:text-base">
                    <BidiText text={post.title} />
                  </span>
                  <PostTypeBadge type={post.post_type} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <UserAvatar
                      src={post.author_avatar_url}
                      name={author}
                      className="size-5 shrink-0"
                    />
                    <span className="font-medium text-foreground">{author}</span>
                    <span className="inline-flex items-center gap-1 text-[11px]">
                      <Clock aria-hidden="true" strokeWidth={1.85} className="size-3" />
                      <span>{formatRelativePersianTime(post.created_at)}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-like">
                      <Heart aria-hidden="true" strokeWidth={2} className="size-3.5" />
                      <span>{toPersianDigits(post.upvotes_count)}</span>
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1",
                        solved && "font-semibold text-success"
                      )}
                    >
                      {solved ? (
                        <CheckCircle2 aria-hidden="true" strokeWidth={2} className="size-3.5" />
                      ) : (
                        <MessageSquare aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                      )}
                      <span>{toPersianDigits(post.answers_count)}</span>
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
