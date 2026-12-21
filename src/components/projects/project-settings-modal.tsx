"use client";

import { useState } from "react";
import { Globe, Lock, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { PROJECT_TAGS, PROJECTS_COPY } from "@/data/projects";
import { deleteProject, updateProject } from "@/lib/projects/client";
import type {
  ProjectDetail,
  ProjectTagSlug,
  ProjectVisibility,
} from "@/lib/projects/types";
import { cn } from "@/lib/utils";

export interface ProjectSettingsModalProps {
  open: boolean;
  project: ProjectDetail;
  onClose: () => void;
  onUpdated: (project: ProjectDetail) => void;
  onDeleted: () => void;
}

export function ProjectSettingsModal({
  open,
  project,
  onClose,
  onUpdated,
  onDeleted,
}: ProjectSettingsModalProps) {
  const [title, setTitle] = useState(project.title);
  const [summary, setSummary] = useState(project.summary);
  const [visibility, setVisibility] = useState<ProjectVisibility>(
    project.visibility
  );
  const [tags, setTags] = useState<ProjectTagSlug[]>(
    project.tags as ProjectTagSlug[]
  );
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleTag(slug: ProjectTagSlug): void {
    setTags((prev) => {
      if (prev.includes(slug)) return prev.filter((t) => t !== slug);
      if (prev.length >= 3) return prev;
      return [...prev, slug];
    });
  }

  async function handleSave(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (title.trim().length < 3) {
      setError("عنوان پروژه باید دست‌کم ۳ کاراکتر باشد.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await updateProject(project.id, {
        title: title.trim(),
        summary: summary.trim(),
        visibility,
        tags,
      });
      onUpdated(res.project);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ذخیرهٔ تغییرات ناموفق بود.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(): Promise<void> {
    setDeleting(true);
    setError(null);
    try {
      await deleteProject(project.id);
      onDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : "حذف پروژه ناموفق بود.");
      setDeleting(false);
    }
  }

  return (
    <ModalDialog
      open={open}
      title={PROJECTS_COPY.settings.modalTitle}
      size="lg"
      onClose={onClose}
    >
      <form onSubmit={handleSave} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <label
            htmlFor="edit-project-title"
            className="text-xs font-bold text-foreground sm:text-sm"
          >
            {PROJECTS_COPY.newProject.titleLabel}
          </label>
          <input
            id="edit-project-title"
            type="text"
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="min-h-[44px] rounded-xl border border-input bg-background px-3.5 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="edit-project-summary"
            className="text-xs font-bold text-foreground sm:text-sm"
          >
            {PROJECTS_COPY.newProject.summaryLabel}
          </label>
          <textarea
            id="edit-project-summary"
            rows={2}
            maxLength={240}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold text-foreground sm:text-sm">
            {PROJECTS_COPY.newProject.visibilityLabel}
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                { value: "public" as const, label: "عمومی", Icon: Globe },
                { value: "private" as const, label: "خصوصی", Icon: Lock },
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
                    "flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-xs font-bold transition-colors sm:text-sm",
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:bg-muted"
                  )}
                >
                  <Icon aria-hidden="true" strokeWidth={1.9} className="size-4" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold text-foreground sm:text-sm">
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
                    "inline-flex min-h-[32px] items-center gap-0.5 rounded-lg px-2.5 text-xs font-semibold transition-colors disabled:opacity-45",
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
            className="rounded-xl border border-destructive-border bg-destructive-surface px-3.5 py-2.5 text-xs font-medium text-destructive-foreground"
          >
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>
            {PROJECTS_COPY.directory.cancel}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving
              ? PROJECTS_COPY.workspace.savingLabel
              : PROJECTS_COPY.settings.saveChanges}
          </Button>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-destructive-border/70 bg-destructive-surface/40 p-4">
          <div className="flex flex-col gap-1">
            <h3 className="text-xs font-bold text-destructive-foreground sm:text-sm">
              {PROJECTS_COPY.settings.dangerTitle}
            </h3>
            <p className="text-xs leading-[1.7] text-muted-foreground">
              {PROJECTS_COPY.settings.dangerBody}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!confirmDelete ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmDelete(true)}
                className="border-destructive-border text-destructive hover:bg-destructive-surface"
              >
                <Trash2 aria-hidden="true" strokeWidth={1.9} className="size-3.5" />
                <span>{PROJECTS_COPY.settings.deleteButton}</span>
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={deleting}
                  onClick={() => void handleDelete()}
                >
                  {deleting
                    ? "در حال حذف..."
                    : PROJECTS_COPY.settings.confirmDeleteButton}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmDelete(false)}
                >
                  {PROJECTS_COPY.directory.cancel}
                </Button>
              </>
            )}
          </div>
        </div>
      </form>
    </ModalDialog>
  );
}
