import { CheckCircle2, GitFork, Globe, Lock } from "lucide-react";
import { PROJECT_TAG_LABELS, PROJECTS_COPY } from "@/data/projects";
import type { ProjectVisibility } from "@/lib/projects/types";
import { cn } from "@/lib/utils";

export function VerifiedProjectBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-success-surface px-2.5 py-0.5 text-[11px] font-bold text-success-foreground",
        className
      )}
    >
      <CheckCircle2
        aria-hidden="true"
        strokeWidth={2.2}
        className="size-3 shrink-0 text-success"
      />
      <span>{PROJECTS_COPY.workspace.verifiedBadge}</span>
    </span>
  );
}

export function VisibilityBadge({
  visibility,
  className,
}: {
  visibility: ProjectVisibility;
  className?: string;
}) {
  const isPrivate = visibility === "private";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-muted-foreground",
        className
      )}
    >
      {isPrivate ? (
        <Lock aria-hidden="true" strokeWidth={1.9} className="size-3" />
      ) : (
        <Globe aria-hidden="true" strokeWidth={1.9} className="size-3" />
      )}
      <span>
        {isPrivate
          ? PROJECTS_COPY.workspace.privateBadge
          : PROJECTS_COPY.workspace.publicBadge}
      </span>
    </span>
  );
}

export function ForkedBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-fork-surface px-2 py-0.5 text-[11px] font-semibold text-fork-foreground",
        className
      )}
    >
      <GitFork aria-hidden="true" strokeWidth={1.9} className="size-3 text-fork" />
      <span>{PROJECTS_COPY.workspace.forkedBadge}</span>
    </span>
  );
}

export interface ProjectTagChipProps {
  slug: string;
  active?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export function ProjectTagChip({
  slug,
  active = false,
  onClick,
}: ProjectTagChipProps) {
  const label = PROJECT_TAG_LABELS[slug] ?? slug;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cn(
          "inline-flex min-h-[28px] items-center gap-0.5 rounded-lg px-2 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
          active
            ? "bg-primary/12 font-semibold text-primary"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        <span aria-hidden="true" className="opacity-60">
          #
        </span>
        <span>{label}</span>
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground">
      <span aria-hidden="true" className="opacity-60">
        #
      </span>
      <span>{label}</span>
    </span>
  );
}
