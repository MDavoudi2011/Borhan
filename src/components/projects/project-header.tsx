"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Download,
  GitFork,
  Loader2,
  Settings,
  Share2,
} from "lucide-react";
import { CommunityBreadcrumb } from "@/components/community/community-breadcrumb";
import {
  ProjectTagChip,
  VerifiedProjectBadge,
  VisibilityBadge,
} from "@/components/projects/project-badges";
import { StarButton } from "@/components/projects/star-button";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { PROJECTS_COPY } from "@/data/projects";
import { shareCommunityUrl } from "@/lib/community";
import { toPersianDigits } from "@/lib/format";
import type { ProjectDetail } from "@/lib/projects/types";

export interface ProjectHeaderProps {
  project: ProjectDetail;
  starring: boolean;
  forking: boolean;
  onStar: () => void;
  onFork: () => void;
  onDownload: () => void;
  onOpenSettings: () => void;
}

export function ProjectHeader({
  project,
  starring,
  forking,
  onStar,
  onFork,
  onDownload,
  onOpenSettings,
}: ProjectHeaderProps) {
  const [shared, setShared] = useState(false);

  async function handleShare(): Promise<void> {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}/projects/${project.slug}`;
    const outcome = await shareCommunityUrl({ title: project.title, url });
    if (outcome === "shared" || outcome === "copied") {
      setShared(true);
      window.setTimeout(() => setShared(false), 1800);
    }
  }

  return (
    <header className="flex flex-col gap-3">
      <CommunityBreadcrumb
        items={[
          { label: PROJECTS_COPY.breadcrumbHome, href: "/projects" },
          { label: project.title },
        ]}
      />

      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            {project.forked_from ? (
              <Link
                href={`/projects/${project.forked_from.slug}`}
                className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-fork transition-colors hover:underline"
              >
                <GitFork aria-hidden="true" strokeWidth={1.9} className="size-3.5" />
                <span>
                  {PROJECTS_COPY.workspace.forkedFromPrefix}{" "}
                  <BidiText text={project.forked_from.title} />
                </span>
              </Link>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg leading-snug font-bold text-foreground sm:text-2xl">
                <BidiText text={project.title} />
              </h1>

              {project.is_verified ? (
                <VerifiedProjectBadge />
              ) : (
                <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
                  {PROJECTS_COPY.workspace.inProgressBadge}
                </span>
              )}

              <VisibilityBadge visibility={project.visibility} />
            </div>

            {project.summary ? (
              <p className="max-w-2xl text-xs leading-[1.85] text-muted-foreground sm:text-sm">
                <BidiText text={project.summary} />
              </p>
            ) : null}

            {project.tags.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {project.tags.map((slug) => (
                  <ProjectTagChip key={slug} slug={slug} />
                ))}
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <StarButton
              size="md"
              showLabel
              label={PROJECTS_COPY.workspace.starLabel}
              count={project.stars_count}
              starred={project.viewer_starred}
              disabled={starring}
              ariaLabel={PROJECTS_COPY.directory.starAria}
              onClick={onStar}
            />

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={forking}
              onClick={onFork}
              className="min-h-[40px] px-3 text-xs font-semibold sm:text-sm"
            >
              {forking ? (
                <Loader2
                  aria-hidden="true"
                  strokeWidth={2}
                  className="size-4 animate-spin text-fork"
                />
              ) : (
                <GitFork
                  aria-hidden="true"
                  strokeWidth={1.9}
                  className="size-4 text-fork"
                />
              )}
              <span>
                {forking
                  ? PROJECTS_COPY.workspace.forkingLabel
                  : PROJECTS_COPY.workspace.forkLabel}
              </span>
              <span className="font-sans text-muted-foreground tabular-nums">
                {toPersianDigits(project.forks_count)}
              </span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void handleShare()}
              aria-label={
                shared
                  ? PROJECTS_COPY.workspace.shareCopied
                  : PROJECTS_COPY.workspace.shareLabel
              }
              title={
                shared
                  ? PROJECTS_COPY.workspace.shareCopied
                  : PROJECTS_COPY.workspace.shareLabel
              }
              className="size-10"
            >
              {shared ? (
                <Check aria-hidden="true" strokeWidth={2.2} className="size-4 text-success" />
              ) : (
                <Share2 aria-hidden="true" strokeWidth={1.85} className="size-4" />
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onDownload}
              aria-label={PROJECTS_COPY.workspace.downloadLabel}
              title={PROJECTS_COPY.workspace.downloadLabel}
              className="size-10"
            >
              <Download aria-hidden="true" strokeWidth={1.85} className="size-4" />
            </Button>

            {project.can_edit ? (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={onOpenSettings}
                aria-label={PROJECTS_COPY.workspace.settingsLabel}
                title={PROJECTS_COPY.workspace.settingsLabel}
                className="size-10"
              >
                <Settings aria-hidden="true" strokeWidth={1.85} className="size-4" />
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
