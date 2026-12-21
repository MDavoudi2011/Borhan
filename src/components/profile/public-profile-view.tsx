"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  FolderGit2,
  Heart,
  MessageSquare,
  MessagesSquare,
  Settings,
  Shield,
  Star,
  Zap,
} from "lucide-react";
import type { PublicProfileBundle } from "@/app/api/users/[id]/route";
import { useAuth } from "@/components/auth/auth-provider";
import { PostTypeBadge } from "@/components/community/forum-badges";
import { ProjectCard } from "@/components/projects/project-card";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { RetryErrorCard } from "@/components/ui/retry-error-card";
import { UserAvatar } from "@/components/ui/user-avatar";
import { PROJECTS_COPY } from "@/data/projects";
import { formatRelativePersianTime } from "@/engine/community-schema";
import { toPersianDigits } from "@/lib/format";
import { toggleProjectStar } from "@/lib/projects/client";
import type { ProjectListItem } from "@/lib/projects/types";
import { cn } from "@/lib/utils";

function formatPersianMonthYear(iso: string): string {
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "long",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export interface PublicProfileViewProps {
  userId: string;
}

export function PublicProfileView({ userId }: PublicProfileViewProps) {
  const { user } = useAuth();
  const [data, setData] = useState<PublicProfileBundle | null>(null);
  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [starringId, setStarringId] = useState<string | null>(null);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/users/${encodeURIComponent(userId)}`, { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 404) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        if (!res.ok) {
          setError(true);
          setLoading(false);
          return;
        }
        const json = (await res.json()) as PublicProfileBundle;
        if (!active) return;
        setData(json);
        setProjects([...json.projects]);
        setNotFound(false);
        setError(false);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(true);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, reloadTick]);

  async function handleStar(projectId: string): Promise<void> {
    if (!user) {
      setLoginPromptOpen(true);
      return;
    }
    setStarringId(projectId);
    try {
      const res = await toggleProjectStar(projectId);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                viewer_starred: res.starred,
                stars_count: res.stars_count,
              }
            : p
        )
      );
    } catch {
      // Ignore transient star failures safely
    } finally {
      setStarringId(null);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
        <div
          aria-busy="true"
          className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[296px_minmax(0,1fr)]"
        >
          <div className="h-[340px] animate-pulse rounded-2xl border border-border bg-card" />
          <div className="flex flex-col gap-4">
            <div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />
            <div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-12">
        <RetryErrorCard
          title="خطا در بارگذاری پروفایل"
          description="در دریافت اطلاعات این کاربر خطایی رخ داد."
          backHref="/projects"
          backLabel={PROJECTS_COPY.publicProfile.backToProjects}
          onRetry={() => {
            setError(false);
            setLoading(true);
            setReloadTick((p) => p + 1);
          }}
        />
      </main>
    );
  }

  if (notFound || !data) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <h1 className="text-lg font-bold text-foreground">
          {PROJECTS_COPY.publicProfile.notFoundTitle}
        </h1>
        <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
          {PROJECTS_COPY.publicProfile.notFoundDescription}
        </p>
        <Button render={<Link href="/projects" />} nativeButton={false}>
          {PROJECTS_COPY.publicProfile.backToProjects}
        </Button>
      </main>
    );
  }

  const { profile, stats, recent_posts } = data;
  const displayName =
    profile.display_name || PROJECTS_COPY.directory.fallbackOwner;
  const joinedLabel = formatPersianMonthYear(profile.created_at);
  const isSelf = Boolean(user && user.id === profile.id);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-6 pb-14 sm:px-6 sm:pt-8 lg:px-8">
      <div className="animate-page-enter grid grid-cols-1 items-start gap-6 lg:grid-cols-[296px_minmax(0,1fr)]">
        {/* Sticky Identity Sidebar (RTL start / right) */}
        <aside className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 lg:sticky lg:top-[84px]">
          <div className="flex flex-col items-center gap-3 text-center">
            <UserAvatar
              src={profile.avatar_url}
              name={displayName}
              size="lg"
              className="size-20 ring-2 ring-border"
            />
            <div className="flex flex-col items-center gap-1">
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <h1 className="text-lg font-bold text-foreground">
                  {displayName}
                </h1>
                {profile.role === "admin" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-bold text-primary">
                    <Shield aria-hidden="true" strokeWidth={2} className="size-3" />
                    <span>{PROJECTS_COPY.publicProfile.adminBadge}</span>
                  </span>
                ) : null}
              </div>

              {joinedLabel ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar aria-hidden="true" strokeWidth={1.85} className="size-3.5" />
                  <span>
                    {PROJECTS_COPY.publicProfile.joinedPrefix} {joinedLabel}
                  </span>
                </span>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-4">
            <div className="flex flex-col gap-0.5 rounded-xl bg-secondary/45 p-3">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <Zap aria-hidden="true" strokeWidth={1.9} className="size-3.5 text-primary" />
                <span>{PROJECTS_COPY.publicProfile.statXp}</span>
              </span>
              <span className="text-base font-bold text-foreground tabular-nums">
                {toPersianDigits(profile.xp)}
              </span>
            </div>

            <div className="flex flex-col gap-0.5 rounded-xl bg-secondary/45 p-3">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <Award aria-hidden="true" strokeWidth={1.9} className="size-3.5 text-primary" />
                <span>{PROJECTS_COPY.publicProfile.statReputation}</span>
              </span>
              <span className="text-base font-bold text-foreground tabular-nums">
                {toPersianDigits(profile.reputation)}
              </span>
            </div>

            <div className="flex flex-col gap-0.5 rounded-xl bg-secondary/45 p-3">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <Star aria-hidden="true" strokeWidth={1.9} className="size-3.5 text-star" />
                <span>{PROJECTS_COPY.publicProfile.statStars}</span>
              </span>
              <span className="text-base font-bold text-foreground tabular-nums">
                {toPersianDigits(stats.total_stars)}
              </span>
            </div>

            <div className="flex flex-col gap-0.5 rounded-xl bg-secondary/45 p-3">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                <FolderGit2 aria-hidden="true" strokeWidth={1.9} className="size-3.5 text-fork" />
                <span>{PROJECTS_COPY.publicProfile.statProjects}</span>
              </span>
              <span className="text-base font-bold text-foreground tabular-nums">
                {toPersianDigits(stats.projects_count)}
              </span>
            </div>
          </div>

          {isSelf ? (
            <Button
              variant="outline"
              render={<Link href="/profile" />}
              nativeButton={false}
              className="w-full"
            >
              <Settings aria-hidden="true" strokeWidth={1.9} data-icon="inline-start" />
              <span>{PROJECTS_COPY.publicProfile.settingsCta}</span>
            </Button>
          ) : null}
        </aside>

        {/* Main Column: Public Projects + Recent Community Discussions */}
        <div className="flex min-w-0 flex-col gap-6">
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-base font-bold text-foreground">
                <FolderGit2
                  aria-hidden="true"
                  strokeWidth={1.9}
                  className="size-4 text-primary"
                />
                <span>{PROJECTS_COPY.publicProfile.publicProjectsHeading}</span>
              </h2>
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-foreground tabular-nums">
                {toPersianDigits(stats.projects_count)}
              </span>
            </div>

            {projects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/60 px-5 py-10 text-center text-xs text-muted-foreground sm:text-sm">
                {PROJECTS_COPY.publicProfile.publicProjectsEmpty}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {projects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    starring={starringId === project.id}
                    onStar={(id) => void handleStar(id)}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-base font-bold text-foreground">
                <MessagesSquare
                  aria-hidden="true"
                  strokeWidth={1.9}
                  className="size-4 text-primary"
                />
                <span>{PROJECTS_COPY.publicProfile.recentDiscussionsHeading}</span>
              </h2>
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-foreground tabular-nums">
                {toPersianDigits(stats.posts_count)}
              </span>
            </div>

            {recent_posts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/60 px-5 py-8 text-center text-xs text-muted-foreground sm:text-sm">
                {PROJECTS_COPY.publicProfile.recentDiscussionsEmpty}
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {recent_posts.map((post) => {
                  const solved = Boolean(post.accepted_answer_id);
                  return (
                    <Link
                      key={post.id}
                      href={`/community/${post.id}`}
                      className="group flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                          <BidiText text={post.title} />
                        </span>
                        <PostTypeBadge type={post.post_type} />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock aria-hidden="true" strokeWidth={1.85} className="size-3" />
                          <span>{formatRelativePersianTime(post.created_at)}</span>
                        </span>

                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1 text-like">
                            <Heart aria-hidden="true" strokeWidth={2} className="size-3.5" />
                            <span className="tabular-nums">
                              {toPersianDigits(post.upvotes_count)}
                            </span>
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1",
                              solved && "font-semibold text-success"
                            )}
                          >
                            {solved ? (
                              <CheckCircle2
                                aria-hidden="true"
                                strokeWidth={2}
                                className="size-3.5"
                              />
                            ) : (
                              <MessageSquare
                                aria-hidden="true"
                                strokeWidth={1.85}
                                className="size-3.5"
                              />
                            )}
                            <span className="tabular-nums">
                              {toPersianDigits(post.answers_count)}
                            </span>
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      <ModalDialog
        open={loginPromptOpen}
        title={PROJECTS_COPY.directory.loginPromptTitle}
        onClose={() => setLoginPromptOpen(false)}
      >
        <div className="flex flex-col gap-4">
          <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
            {PROJECTS_COPY.directory.loginPromptDescription}
          </p>
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setLoginPromptOpen(false)}
            >
              {PROJECTS_COPY.directory.cancel}
            </Button>
            <Button
              render={<Link href={`/login?next=/u/${userId}`} />}
              nativeButton={false}
            >
              {PROJECTS_COPY.directory.loginCta}
            </Button>
          </div>
        </div>
      </ModalDialog>
    </main>
  );
}

