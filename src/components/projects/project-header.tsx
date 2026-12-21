"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  Download,
  FileCode2,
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
import { UserAvatar } from "@/components/ui/user-avatar";
import { PROJECTS_COPY } from "@/data/projects";
import { formatRelativePersianTime } from "@/engine/community-schema";
import { shareCommunityUrl } from "@/lib/community";
import { toPersianDigits } from "@/lib/format";
import type { ProjectDetail } from "@/lib/projects/types";

export interface ProjectHeaderProps {
  project: ProjectDetail;
  filesCount?: number;
  declarationsCount?: number;
  starring: boolean;
  forking: boolean;
  onStar: () => void;
  onFork: () => void;
  onDownload: () => void;
  onOpenSettings: () => void;
}

export function ProjectHeader({
  project,
  filesCount,
  declarationsCount,
  starring,
  forking,
  onStar,
  onFork,
  onDownload,
  onOpenSettings,
}: ProjectHeaderProps) {
  const [shared, setShared] = useState(false);
  const ownerName = project.owner.display_name || PROJECTS_COPY.directory.fallbackOwner;
  const relTime = formatRelativePersianTime(project.updated_at);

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

            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 pt-0.5 text-xs text-muted-foreground">
              <span className="inline-flex min-w-0 items-center gap-2">
                <UserAvatar
                  src={project.owner.avatar_url}
                  name={ownerName}
                  className="size-6 shrink-0"
                />
                <span className="max-w-[160px] truncate font-semibold text-foreground">
                  {ownerName}
                </span>
              </span>

              {relTime ? (
                <span className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground">
                  <Clock aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                  <span>{relTime}</span>
                </span>
              ) : null}

              {typeof filesCount === "number" && typeof declarationsCount === "number" ? (
                <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted-foreground">
                  <FileCode2
                    aria-hidden="true"
                    strokeWidth={1.85}
                    className="size-3.5 text-primary/80"
                  />
                  <span>
                    {toPersianDigits(declarationsCount)}{" "}
                    {PROJECTS_COPY.directory.theoremUnit}
                  </span>
                  <span aria-hidden="true" className="opacity-50">
                    /
                  </span>
                  <span>
                    {toPersianDigits(filesCount)}{" "}
                    {PROJECTS_COPY.directory.fileUnit}
                  </span>
                </span>
              ) : null}
            </div>

            {project.tags.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {project.tags.map((slug) => (
                  <Link
                    key={slug}
                    href={`/projects?tag=${encodeURIComponent(slug)}`}
                    className="inline-flex items-center rounded-md px-1 py-0.5 transition-colors outline-none hover:bg-muted hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ProjectTagChip slug={slug} />
                  </Link>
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
              className="min-h-[44px] px-3 text-xs font-semibold sm:text-sm"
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
              className="size-11"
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
              className="size-11"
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
                className="size-11"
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
