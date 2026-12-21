"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronLeft,
  FolderGit2,
  Lock,
  Plus,
  Star,
} from "lucide-react";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { PROJECTS_COPY } from "@/data/projects";
import { getAppCache, setAppCache } from "@/lib/app-cache";
import { toPersianDigits } from "@/lib/format";
import { fetchProjects } from "@/lib/projects/client";
import type { ProjectListItem } from "@/lib/projects/types";

export interface ProfileProjectsCardProps {
  userId: string;
}

export function ProfileProjectsCard({ userId }: ProfileProjectsCardProps) {
  const cacheKey = `projects:profile:${userId}`;
  const cached = getAppCache<ProjectListItem[]>(cacheKey);

  const [projects, setProjects] = useState<ProjectListItem[]>(cached ?? []);
  const [loading, setLoading] = useState(!cached);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    fetchProjects({ scope: "mine", sort: "updated", limit: 4 })
      .then((items) => {
        if (!active) return;
        setAppCache(cacheKey, items);
        setProjects(items);
        setFailed(false);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        if (!cached) setFailed(true);
        setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  return (
    <section
      aria-label={PROJECTS_COPY.profile.sectionTitle}
      className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <FolderGit2
            aria-hidden="true"
            strokeWidth={1.9}
            className="size-4 text-primary"
          />
          <h2 className="text-sm font-bold text-foreground">
            {PROJECTS_COPY.profile.sectionTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/projects?scope=mine"
            className="inline-flex min-h-[32px] items-center gap-0.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            <span>{PROJECTS_COPY.profile.viewAll}</span>
            <ChevronLeft aria-hidden="true" strokeWidth={2} className="size-3.5" />
          </Link>

          <Button
            size="sm"
            variant="outline"
            render={<Link href="/projects/new" />}
            nativeButton={false}
            className="min-h-[34px] px-2.5 text-xs"
          >
            <Plus aria-hidden="true" strokeWidth={2} data-icon="inline-start" />
            <span>{PROJECTS_COPY.profile.newCta}</span>
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-2.5 p-4">
          <div className="h-12 animate-pulse rounded-xl bg-muted/55" />
          <div className="h-12 animate-pulse rounded-xl bg-muted/45" />
        </div>
      ) : failed || projects.length === 0 ? (
        <div className="flex flex-col items-start gap-2.5 px-4 py-5 sm:px-5">
          <p className="text-xs leading-[1.8] text-muted-foreground">
            {PROJECTS_COPY.profile.emptyText}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              render={<Link href="/projects/new" />}
              nativeButton={false}
            >
              <Plus aria-hidden="true" strokeWidth={2} data-icon="inline-start" />
              <span>{PROJECTS_COPY.profile.newCta}</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              render={<Link href="/projects" />}
              nativeButton={false}
            >
              <span>کاوش پروژه‌ها</span>
            </Button>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-border/70">
          {projects.map((proj) => (
            <li key={proj.id}>
              <Link
                href={`/projects/${proj.slug}`}
                className="flex min-h-[54px] items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-muted/45 sm:px-5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  {proj.visibility === "private" ? (
                    <Lock
                      aria-hidden="true"
                      strokeWidth={1.85}
                      className="size-3.5 shrink-0 text-muted-foreground"
                    />
                  ) : null}
                  <span className="truncate text-xs font-semibold text-foreground sm:text-sm">
                    <BidiText text={proj.title} />
                  </span>
                  {proj.is_verified ? (
                    <CheckCircle2
                      aria-hidden="true"
                      strokeWidth={2.1}
                      className="size-3.5 shrink-0 text-success"
                    />
                  ) : null}
                </div>

                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-star">
                  <Star aria-hidden="true" strokeWidth={2} className="size-3.5" />
                  <span>{toPersianDigits(proj.stars_count)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
