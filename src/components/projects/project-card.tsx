"use client";

import Link from "next/link";
import { Clock, FileCode2, GitFork, MessageSquare } from "lucide-react";
import {
  ForkedBadge,
  ProjectTagChip,
  VerifiedProjectBadge,
  VisibilityBadge,
} from "@/components/projects/project-badges";
import { StarButton } from "@/components/projects/star-button";
import { BidiText } from "@/components/ui/bidi-text";
import { MathText } from "@/components/ui/math-text";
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
  const ownerName = project.owner.display_name || PROJECTS_COPY.directory.fallbackOwner;
  const relTime = formatRelativePersianTime(project.updated_at);

  return (
    <article className="group flex flex-col justify-between gap-3.5 rounded-2xl border border-border bg-card p-4 transition-colors duration-150 hover:border-primary/40 sm:p-5">
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <Link
            href={`/projects/${project.slug}`}
            className="min-w-0 flex-1 text-base leading-snug font-bold text-foreground transition-colors outline-none group-hover:text-primary focus-visible:underline"
          >
            <BidiText text={project.title} />
          </Link>

          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {project.is_verified ? <VerifiedProjectBadge /> : null}
            {project.visibility === "private" ? (
              <VisibilityBadge visibility="private" />
            ) : null}
            {project.forked_from_id ? <ForkedBadge /> : null}
          </div>
        </div>

        {project.summary ? (
          <Link
            href={`/projects/${project.slug}`}
            className="overflow-hidden text-xs leading-[1.85] text-muted-foreground outline-none"
          >
            <MathText
              text={project.summary}
              className="gap-0 text-xs leading-[1.85] text-muted-foreground [&>p]:line-clamp-2"
            />
          </Link>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1 font-medium">
            <FileCode2
              aria-hidden="true"
              strokeWidth={1.85}
              className="size-3.5 text-primary/80"
            />
            <span>
              {toPersianDigits(project.declarations_count)}{" "}
              {PROJECTS_COPY.directory.theoremUnit}
            </span>
            <span aria-hidden="true" className="opacity-50">
              /
            </span>
            <span>
              {toPersianDigits(project.files_count)}{" "}
              {PROJECTS_COPY.directory.fileUnit}
            </span>
          </span>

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
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
        <div className="flex min-w-0 items-center gap-2.5 text-xs text-muted-foreground">
          <UserAvatar
            src={project.owner.avatar_url}
            name={ownerName}
            className="size-6 shrink-0"
          />
          <span className="max-w-[120px] truncate font-medium text-foreground">
            {ownerName}
          </span>
          {relTime ? (
            <span className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:inline-flex">
              <Clock aria-hidden="true" strokeWidth={1.85} className="size-3" />
              <span>{relTime}</span>
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <StarButton
            size="sm"
            count={project.stars_count}
            starred={project.viewer_starred}
            disabled={starring}
            ariaLabel={PROJECTS_COPY.directory.starAria}
            onClick={() => onStar(project.id)}
          />

          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <GitFork aria-hidden="true" strokeWidth={1.85} className="size-3.5 text-fork" />
            <span>{toPersianDigits(project.forks_count)}</span>
          </span>

          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <MessageSquare aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
            <span>{toPersianDigits(project.comments_count)}</span>
          </span>
        </div>
      </div>
    </article>
  );
}
