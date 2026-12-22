"use client";

import Link from "next/link";
import { Clock, GitFork, MessageSquare } from "lucide-react";
import {
  ForkedBadge,
  ProjectTagChip,
  VisibilityBadge,
} from "@/components/projects/project-badges";
import { StarButton } from "@/components/projects/star-button";
import { BidiText } from "@/components/ui/bidi-text";
import { LazyMathText } from "@/components/ui/lazy-math-text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { PROJECTS_COPY } from "@/data/projects";
import { formatRelativePersianTime } from "@/engine/community-schema";
import { toPersianDigits } from "@/lib/format";
import type { ProjectListItem, ProjectTagSlug } from "@/lib/projects/types";

export interface ProjectCardProps {
  project: ProjectListItem;
  starring: boolean;
  onStar: (projectId: string) => void;
  onSelectTag?: (slug: ProjectTagSlug) => void;
}

export function ProjectCard({
  project,
  starring,
  onStar,
  onSelectTag,
}: ProjectCardProps) {
  const ownerName =
    project.owner.display_name || PROJECTS_COPY.directory.fallbackOwner;
  const relTime = formatRelativePersianTime(project.updated_at);
  const showBadges =
    project.visibility === "private" || Boolean(project.forked_from_id);

  return (
    <article className="surface-interactive group relative flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 hover:border-primary/45 sm:p-5">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="min-w-0 flex-1 text-base leading-[1.5] font-bold text-foreground sm:text-[17px]">
            <Link
              href={`/projects/${project.slug}`}
              prefetch={true}
              className="transition-colors outline-none after:absolute after:inset-0 group-hover:text-primary focus-visible:text-primary"
            >
              <BidiText text={project.title} />
            </Link>
          </h2>

          {showBadges ? (
            <div className="flex shrink-0 items-center gap-1.5">
              {project.visibility === "private" ? (
                <VisibilityBadge visibility="private" />
              ) : null}
              {project.forked_from_id ? <ForkedBadge /> : null}
            </div>
          ) : null}
        </div>

        {project.summary ? (
          <LazyMathText
            text={project.summary}
            className="gap-0 text-xs leading-[1.85] text-muted-foreground sm:text-[13px] [&>p]:line-clamp-2"
          />
        ) : null}
      </div>

      {project.tags.length > 0 ? (
        <div className="relative z-10 flex flex-wrap items-center gap-1">
          {project.tags.slice(0, 3).map((slug) => (
            <ProjectTagChip
              key={slug}
              slug={slug}
              onClick={
                onSelectTag
                  ? (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onSelectTag(slug as ProjectTagSlug);
                    }
                  : undefined
              }
            />
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
        <div className="flex min-w-0 items-center gap-2.5 text-xs text-muted-foreground">
          <Link
            href={`/u/${project.owner_id}`}
            className="relative z-10 inline-flex min-w-0 items-center gap-2 transition-colors outline-none hover:text-primary focus-visible:underline"
          >
            <UserAvatar
              src={project.owner.avatar_url}
              name={ownerName}
              className="size-6 shrink-0"
            />
            <span className="max-w-[140px] truncate font-medium text-foreground">
              {ownerName}
            </span>
          </Link>
          {relTime ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Clock aria-hidden="true" strokeWidth={1.85} className="size-3" />
              <span>{relTime}</span>
            </span>
          ) : null}
        </div>

        <div className="relative z-10 flex shrink-0 items-center gap-2">
          <StarButton
            size="sm"
            count={project.stars_count}
            starred={project.viewer_starred}
            disabled={starring}
            ariaLabel={PROJECTS_COPY.directory.starAria}
            onClick={() => onStar(project.id)}
          />

          <span className="inline-flex min-h-[32px] items-center gap-1 px-1.5 text-xs font-medium text-muted-foreground">
            <GitFork
              aria-hidden="true"
              strokeWidth={1.85}
              className="size-3.5 text-fork"
            />
            <span className="tabular-nums">
              {toPersianDigits(project.forks_count)}
            </span>
          </span>

          <span className="inline-flex min-h-[32px] items-center gap-1 px-1.5 text-xs font-medium text-muted-foreground">
            <MessageSquare
              aria-hidden="true"
              strokeWidth={1.85}
              className="size-3.5"
            />
            <span className="tabular-nums">
              {toPersianDigits(project.comments_count)}
            </span>
          </span>
        </div>
      </div>
    </article>
  );
}
