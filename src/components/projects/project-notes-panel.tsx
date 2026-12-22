"use client";

import { LazyMathText } from "@/components/ui/lazy-math-text";
import { PROJECTS_COPY } from "@/data/projects";

export interface ProjectNotesPanelProps {
  notes: string;
  canEdit: boolean;
  editing: boolean;
  onChange: (next: string) => void;
}

export function ProjectNotesPanel({
  notes,
  canEdit,
  editing,
  onChange,
}: ProjectNotesPanelProps) {
  return (
    <div className="flex h-full min-h-[380px] flex-col overflow-hidden bg-card">
      {canEdit && editing ? (
        <div className="grid min-h-0 flex-1 grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-x md:divide-x-reverse md:divide-y-0">
          <textarea
            value={notes}
            onChange={(e) => onChange(e.target.value)}
            placeholder={PROJECTS_COPY.workspace.notesPlaceholder}
            aria-label={PROJECTS_COPY.workspace.notesItemLabel}
            className="min-h-[280px] w-full resize-none bg-background p-4 text-sm leading-[1.9] text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <div className="min-h-[200px] overflow-y-auto p-5">
            {notes.trim() ? (
              <LazyMathText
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
            <LazyMathText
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
