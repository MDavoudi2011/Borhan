"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileCode2,
  FolderGit2,
  Globe,
  Lock,
  Plus,
  Sigma,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { CommunityBreadcrumb } from "@/components/community/community-breadcrumb";
import { Button } from "@/components/ui/button";
import {
  PROJECT_TAGS,
  PROJECT_TEMPLATES,
  PROJECTS_COPY,
} from "@/data/projects";
import { createProject } from "@/lib/projects/client";
import { createProjectSchema } from "@/lib/projects/schemas";
import type {
  ProjectTagSlug,
  ProjectTemplateId,
  ProjectVisibility,
} from "@/lib/projects/types";
import { cn } from "@/lib/utils";

const TEMPLATE_ICONS: Readonly<Record<ProjectTemplateId, typeof FileCode2>> = {
  empty: FileCode2,
  "math-theorem": Sparkles,
  "multi-file": FolderGit2,
  "nat-induction": Sigma,
};

export function ProjectNewForm() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [templateId, setTemplateId] =
    useState<ProjectTemplateId>("math-theorem");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [visibility, setVisibility] = useState<ProjectVisibility>("public");
  const [tags, setTags] = useState<ProjectTagSlug[]>(["logic"]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSelectTemplate(id: ProjectTemplateId): void {
    setTemplateId(id);
    const tpl = PROJECT_TEMPLATES.find((t) => t.id === id);
    if (tpl) setTags([...tpl.defaultTags]);
  }

  function toggleTag(slug: ProjectTagSlug): void {
    setTags((prev) => {
      if (prev.includes(slug)) return prev.filter((t) => t !== slug);
      if (prev.length >= 3) return prev;
      return [...prev, slug];
    });
  }

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!user) return;

    const parsed = createProjectSchema.safeParse({
      title,
      summary,
      visibility,
      tags,
      templateId,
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
      const created = await createProject(parsed.data);
      router.replace(`/projects/${created.slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ساخت پروژه ناموفق بود.");
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 pt-6 pb-14 sm:px-6 sm:pt-8">
      <div className="flex flex-col gap-2">
        <CommunityBreadcrumb
          items={[
            { label: PROJECTS_COPY.breadcrumbHome, href: "/projects" },
            { label: PROJECTS_COPY.newProject.heading },
          ]}
        />
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">
          {PROJECTS_COPY.newProject.heading}
        </h1>
      </div>

      {!loading && !user ? (
        <section className="flex flex-col items-start gap-4 rounded-2xl border border-border bg-card p-6">
          <div className="flex flex-col gap-2">
            <h2 className="text-base font-bold text-foreground">
              {PROJECTS_COPY.newProject.guestTitle}
            </h2>
            <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
              {PROJECTS_COPY.newProject.guestDescription}
            </p>
          </div>
          <Button
            render={<Link href="/login?next=/projects/new" />}
            nativeButton={false}
          >
            {PROJECTS_COPY.directory.loginCta}
          </Button>
        </section>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="animate-page-enter flex flex-col gap-6 rounded-2xl border border-border bg-card p-5 sm:p-7"
        >
          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-semibold text-foreground">
              {PROJECTS_COPY.newProject.templateLabel}
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {PROJECT_TEMPLATES.map((tpl) => {
                const active = templateId === tpl.id;
                const Icon = TEMPLATE_ICONS[tpl.id];
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={cn(
                      "flex min-h-[76px] flex-col items-start gap-1.5 rounded-xl border p-3.5 text-start transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "border-primary bg-primary/8"
                        : "border-border bg-background hover:bg-muted/45"
                    )}
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-foreground sm:text-sm">
                      <Icon
                        aria-hidden="true"
                        strokeWidth={1.9}
                        className={cn(
                          "size-4",
                          active ? "text-primary" : "text-muted-foreground"
                        )}
                      />
                      <span>{tpl.label}</span>
                    </span>
                    <span className="text-[11px] leading-[1.65] text-muted-foreground">
                      {tpl.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <label
              htmlFor="project-title"
              className="text-sm font-semibold text-foreground"
            >
              {PROJECTS_COPY.newProject.titleLabel}
            </label>
            <input
              id="project-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder={PROJECTS_COPY.newProject.titlePlaceholder}
              className="min-h-[48px] w-full rounded-xl border border-input bg-background px-3.5 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
            />
          </div>

          <div className="flex flex-col gap-2.5">
            <label
              htmlFor="project-summary"
              className="text-sm font-semibold text-foreground"
            >
              {PROJECTS_COPY.newProject.summaryLabel}
            </label>
            <textarea
              id="project-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              maxLength={240}
              placeholder={PROJECTS_COPY.newProject.summaryPlaceholder}
              className="w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm leading-[1.75] text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
            />
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-semibold text-foreground">
              {PROJECTS_COPY.newProject.visibilityLabel}
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(
                [
                  {
                    value: "public" as const,
                    title: PROJECTS_COPY.newProject.publicTitle,
                    desc: PROJECTS_COPY.newProject.publicDesc,
                    Icon: Globe,
                  },
                  {
                    value: "private" as const,
                    title: PROJECTS_COPY.newProject.privateTitle,
                    desc: PROJECTS_COPY.newProject.privateDesc,
                    Icon: Lock,
                  },
                ]
              ).map((opt) => {
                const active = visibility === opt.value;
                const Icon = opt.Icon;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setVisibility(opt.value)}
                    className={cn(
                      "flex min-h-[68px] flex-col items-start gap-1 rounded-xl border p-3.5 text-start transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "border-primary bg-primary/8"
                        : "border-border bg-background hover:bg-muted/45"
                    )}
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-foreground sm:text-sm">
                      <Icon
                        aria-hidden="true"
                        strokeWidth={1.9}
                        className={cn(
                          "size-4",
                          active ? "text-primary" : "text-muted-foreground"
                        )}
                      />
                      <span>{opt.title}</span>
                    </span>
                    <span className="text-[11px] leading-[1.6] text-muted-foreground">
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-semibold text-foreground">
              {PROJECTS_COPY.newProject.tagsLabel}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PROJECT_TAGS.map((tag) => {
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
                      "inline-flex min-h-[34px] items-center gap-0.5 rounded-lg px-2.5 text-xs font-semibold transition-colors disabled:opacity-45",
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
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-destructive-border bg-destructive-surface px-4 py-3 text-xs font-medium text-destructive-foreground"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
            <Button
              variant="ghost"
              render={<Link href="/projects" />}
              nativeButton={false}
            >
              {PROJECTS_COPY.directory.cancel}
            </Button>
            <Button type="submit" disabled={submitting || !user}>
              <Plus aria-hidden="true" strokeWidth={2.2} data-icon="inline-start" />
              <span>
                {submitting
                  ? PROJECTS_COPY.newProject.submitting
                  : PROJECTS_COPY.newProject.submit}
              </span>
            </Button>
          </div>
        </form>
      )}
    </main>
  );
}
