"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  Download,
  GitFork,
  Loader2,
  Settings,
  Share2,
  Star,
} from "lucide-react";
import { VisibilityBadge } from "@/components/projects/project-badges";
import { BidiText } from "@/components/ui/bidi-text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { PROJECT_TAG_LABELS, PROJECTS_COPY } from "@/data/projects";
import { formatRelativePersianTime } from "@/engine/community-schema";
import { shareCommunityUrl } from "@/lib/community";
import { toPersianDigits } from "@/lib/format";
import type { ProjectDetail } from "@/lib/projects/types";
import { cn } from "@/lib/utils";

export interface ProjectHeaderTabItem<T extends string = string> {
  readonly id: T;
  readonly label: string;
  readonly count?: number;
  readonly Icon: React.ComponentType<{
    className?: string;
    strokeWidth?: number;
    "aria-hidden"?: boolean | "true" | "false";
  }>;
}

export interface ProjectHeaderProps<T extends string = string> {
  project: ProjectDetail;
  tabs: readonly ProjectHeaderTabItem<T>[];
  activeTab: T;
  onTabChange: (tab: T) => void;
  starring: boolean;
  forking: boolean;
  onStar: () => void;
  onFork: () => void;
  onDownload: () => void;
  onOpenSettings: () => void;
}

const ACTION_BTN_BASE =
  "inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-input bg-background px-3 text-xs font-semibold text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-[36px]";

const ICON_BTN_BASE =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-input bg-background text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring lg:size-9";

export function ProjectHeader<T extends string>({
  project,
  tabs,
  activeTab,
  onTabChange,
  starring,
  forking,
  onStar,
  onFork,
  onDownload,
  onOpenSettings,
}: ProjectHeaderProps<T>) {
  const [shared, setShared] = useState(false);
  const ownerName =
    project.owner.display_name || PROJECTS_COPY.directory.fallbackOwner;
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
    <header className="w-full border-b border-border bg-card/65">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-3 px-4 pt-4 sm:px-6 sm:pt-5 lg:px-8">
        {/* Row 1: GitHub-style owner / repo breadcrumb + unified split-counter actions */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Link
                href={`/u/${project.owner_id}`}
                className="inline-flex min-w-0 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-primary hover:underline focus-visible:underline sm:text-base"
              >
                <UserAvatar
                  src={project.owner.avatar_url}
                  name={ownerName}
                  className="size-6 shrink-0"
                />
                <span className="max-w-[160px] truncate">{ownerName}</span>
              </Link>

              <span
                aria-hidden="true"
                className="select-none text-base text-muted-foreground/50"
              >
                /
              </span>

              <h1 className="min-w-0 truncate text-base font-bold text-foreground sm:text-xl">
                <BidiText text={project.title} />
              </h1>

              <VisibilityBadge visibility={project.visibility} />
            </div>

            {project.forked_from ? (
              <Link
                href={`/projects/${project.forked_from.slug}`}
                className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-fork transition-colors hover:underline"
              >
                <GitFork
                  aria-hidden="true"
                  strokeWidth={1.9}
                  className="size-3.5 shrink-0"
                />
                <span>
                  {PROJECTS_COPY.workspace.forkedFromPrefix}{" "}
                  {project.forked_from.owner_name
                    ? `${project.forked_from.owner_name} / `
                    : ""}
                  <BidiText text={project.forked_from.title} />
                </span>
              </Link>
            ) : null}
          </div>

          {/* Unified GitHub Split-Counter Action Bar */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={starring}
              aria-pressed={project.viewer_starred}
              aria-label={`${PROJECTS_COPY.directory.starAria} ${toPersianDigits(project.stars_count)}`}
              onClick={onStar}
              className={cn(
                ACTION_BTN_BASE,
                project.viewer_starred &&
                  "border-star-border bg-star-surface/55 text-star-foreground hover:bg-star-surface/80"
              )}
            >
              <Star
                aria-hidden="true"
                strokeWidth={2}
                className={cn(
                  "size-4 text-star",
                  project.viewer_starred && "fill-current"
                )}
              />
              <span>{PROJECTS_COPY.workspace.starLabel}</span>
              <span
                className={cn(
                  "ms-1 border-s ps-2 font-sans tabular-nums",
                  project.viewer_starred
                    ? "border-star-border text-star-foreground"
                    : "border-border text-muted-foreground"
                )}
              >
                {toPersianDigits(project.stars_count)}
              </span>
            </button>

            <button
              type="button"
              disabled={forking}
              onClick={onFork}
              className={ACTION_BTN_BASE}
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
              <span className="ms-1 border-s border-border ps-2 font-sans text-muted-foreground tabular-nums">
                {toPersianDigits(project.forks_count)}
              </span>
            </button>

            <button
              type="button"
              onClick={onDownload}
              aria-label={PROJECTS_COPY.workspace.downloadLabel}
              title={PROJECTS_COPY.workspace.downloadLabel}
              className={ICON_BTN_BASE}
            >
              <Download aria-hidden="true" strokeWidth={1.85} className="size-4" />
            </button>

            <button
              type="button"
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
              className={ICON_BTN_BASE}
            >
              {shared ? (
                <Check
                  aria-hidden="true"
                  strokeWidth={2.2}
                  className="size-4 text-success"
                />
              ) : (
                <Share2 aria-hidden="true" strokeWidth={1.85} className="size-4" />
              )}
            </button>

            {project.can_edit ? (
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label={PROJECTS_COPY.workspace.settingsLabel}
                title={PROJECTS_COPY.workspace.settingsLabel}
                className={ICON_BTN_BASE}
              >
                <Settings aria-hidden="true" strokeWidth={1.85} className="size-4" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Row 2: Summary + spaced clickable #tags + timestamp */}
        {project.summary || project.tags.length > 0 || relTime ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground sm:text-[13px]">
            {project.summary ? (
              <p className="max-w-3xl leading-[1.75]">
                <BidiText text={project.summary} />
              </p>
            ) : null}

            {project.tags.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {project.tags.map((slug) => (
                  <Link
                    key={slug}
                    href={`/projects?tag=${encodeURIComponent(slug)}`}
                    className="inline-flex items-center gap-0.5 rounded-md bg-secondary/65 px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:bg-primary/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span aria-hidden="true" className="opacity-60">
                      #
                    </span>
                    <span>{PROJECT_TAG_LABELS[slug] ?? slug}</span>
                  </Link>
                ))}
              </div>
            ) : null}

            {relTime ? (
              <span className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground">
                <Clock aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                <span>{relTime}</span>
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Row 3: Flush GitHub Underline Tabs */}
        <nav
          aria-label="بخش‌های پروژه"
          className="-mb-px flex items-center gap-1 overflow-x-auto pt-1"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-3.5 text-xs whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:text-sm",
                  active
                    ? "border-primary font-bold text-foreground"
                    : "border-transparent font-medium text-muted-foreground hover:border-border hover:text-foreground"
                )}
              >
                <Icon
                  aria-hidden="true"
                  strokeWidth={active ? 2.15 : 1.85}
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                />
                <span>{tab.label}</span>
                {tab.count !== undefined ? (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-secondary px-1.5 text-[11px] font-bold text-foreground tabular-nums">
                    {toPersianDigits(tab.count)}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
