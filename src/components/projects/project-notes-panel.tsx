"use client";

import { useState } from "react";
import { Eye, Loader2, Pencil, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MathText } from "@/components/ui/math-text";
import { PROJECTS_COPY } from "@/data/projects";
import { cn } from "@/lib/utils";

export interface ProjectNotesPanelProps {
  notes: string;
  canEdit: boolean;
  isDirty: boolean;
  saving: boolean;
  onChange: (next: string) => void;
  onSave: () => void;
}

export function ProjectNotesPanel({
  notes,
  canEdit,
  isDirty,
  saving,
  onChange,
  onSave,
}: ProjectNotesPanelProps) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="flex h-full min-h-[380px] flex-col overflow-hidden bg-card">
      <div className="flex min-h-[44px] shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/35 px-3.5 py-1.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-foreground">
            {PROJECTS_COPY.workspace.notesItemLabel}
          </span>
          {isDirty ? (
            <span className="rounded-full bg-hint-surface px-2 py-0.5 text-[10.5px] font-semibold text-hint-foreground">
              {PROJECTS_COPY.workspace.unsavedIndicator}
            </span>
          ) : null}
        </div>

        {canEdit ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing((prev) => !prev)}
              className={cn(
                "inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors",
                editing
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border bg-card text-foreground hover:bg-muted"
              )}
            >
              {editing ? (
                <Eye aria-hidden="true" strokeWidth={1.9} className="size-3.5" />
              ) : (
                <Pencil aria-hidden="true" strokeWidth={1.9} className="size-3.5" />
              )}
              <span>
                {editing
                  ? PROJECTS_COPY.workspace.previewNotesLabel
                  : PROJECTS_COPY.workspace.editNotesLabel}
              </span>
            </button>

            <Button
              type="button"
              size="sm"
              disabled={!isDirty || saving}
              onClick={onSave}
              className="min-h-[32px] px-3 text-xs"
            >
              {saving ? (
                <Loader2
                  aria-hidden="true"
                  strokeWidth={2}
                  className="size-3.5 animate-spin"
                />
              ) : (
                <Save aria-hidden="true" strokeWidth={2} className="size-3.5" />
              )}
              <span>
                {saving
                  ? PROJECTS_COPY.workspace.savingLabel
                  : PROJECTS_COPY.workspace.saveLabel}
              </span>
            </Button>
          </div>
        ) : null}
      </div>

      {canEdit && editing ? (
        <div className="grid min-h-0 flex-1 grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-x md:divide-x-reverse md:divide-y-0">
          <textarea
            value={notes}
            onChange={(e) => onChange(e.target.value)}
            placeholder={PROJECTS_COPY.workspace.notesPlaceholder}
            className="min-h-[280px] w-full resize-none bg-background p-4 text-sm leading-[1.9] text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <div className="min-h-[200px] overflow-y-auto p-5">
            {notes.trim() ? (
              <MathText
                text={notes}
                className="text-sm leading-[1.9] text-foreground"
              />
            ) : (
              <p className="text-xs text-muted-foreground">
                {PROJECTS_COPY.workspace.notesEmpty}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {notes.trim() ? (
            <MathText
              text={notes}
              className="max-w-3xl text-sm leading-[1.95] text-foreground"
            />
          ) : (
            <p className="text-xs text-muted-foreground sm:text-sm">
              {PROJECTS_COPY.workspace.notesEmpty}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
