"use client";

import { useState } from "react";
import {
  GitFork,
  Loader2,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Save,
} from "lucide-react";
import { LeanCodeEditor } from "@/components/practice/lean-code-editor";
import { ProjectExplorer } from "@/components/projects/project-explorer";
import { ProjectNotesPanel } from "@/components/projects/project-notes-panel";
import { ProjectOutputPanel } from "@/components/projects/project-output-panel";
import { Button } from "@/components/ui/button";
import { PROJECTS_COPY } from "@/data/projects";
import type {
  MappedProjectDiagnostic,
  ProjectFileDraft,
  ProjectVerificationResponse,
  ProofDeclarationNode,
} from "@/lib/projects/types";
import { cn } from "@/lib/utils";

type MobileIdePane = "notes" | "code" | "files" | "output";

export interface ProjectIdeTabProps {
  files: readonly ProjectFileDraft[];
  selectedTarget: "notes" | string;
  notes: string;
  notesDirty: boolean;
  filesDirty: boolean;
  canEdit: boolean;
  savingNotes: boolean;
  savingFiles: boolean;
  verifying: boolean;
  verifyResult: ProjectVerificationResponse | null;
  verifyError: string | null;
  outlineNodes: readonly ProofDeclarationNode[];
  errorFileIds: ReadonlySet<string>;
  focusLine: { readonly line: number; readonly tick: number } | null;
  forking: boolean;
  onSelectTarget: (target: "notes" | string) => void;
  onNotesChange: (next: string) => void;
  onSaveNotes: () => void;
  onFileContentChange: (fileId: string, nextContent: string) => void;
  onResetCurrentFile: (fileId: string) => void;
  onAddFile: (name: string) => void;
  onRenameFile: (fileId: string, nextName: string) => void;
  onDeleteFile: (fileId: string) => void;
  onSaveFiles: () => void;
  onVerify: () => void;
  onForkToSave: () => void;
  onJumpToNode: (node: ProofDeclarationNode) => void;
  onJumpToDiagnostic: (diag: MappedProjectDiagnostic) => void;
}

export function ProjectIdeTab({
  files,
  selectedTarget,
  notes,
  notesDirty,
  filesDirty,
  canEdit,
  savingNotes,
  savingFiles,
  verifying,
  verifyResult,
  verifyError,
  outlineNodes,
  errorFileIds,
  focusLine,
  forking,
  onSelectTarget,
  onNotesChange,
  onSaveNotes,
  onFileContentChange,
  onResetCurrentFile,
  onAddFile,
  onRenameFile,
  onDeleteFile,
  onSaveFiles,
  onVerify,
  onForkToSave,
  onJumpToNode,
  onJumpToDiagnostic,
}: ProjectIdeTabProps) {
  const [explorerOpen, setExplorerOpen] = useState(true);
  const [mobilePane, setMobilePane] = useState<MobileIdePane>(
    selectedTarget === "notes" ? "notes" : "code"
  );

  const activeFile =
    selectedTarget !== "notes"
      ? files.find((f) => f.id === selectedTarget) ?? files[0] ?? null
      : null;

  const activeFileErrorLine =
    activeFile && verifyResult?.error?.fileId === activeFile.id
      ? verifyResult.error.localLine
      : undefined;

  function handleSelectNotes(): void {
    onSelectTarget("notes");
    setMobilePane("notes");
  }

  function handleSelectFile(fileId: string): void {
    onSelectTarget(fileId);
    setMobilePane("code");
  }

  function handleJumpNode(node: ProofDeclarationNode): void {
    onJumpToNode(node);
    setMobilePane("code");
  }

  function handleJumpDiag(diag: MappedProjectDiagnostic): void {
    onJumpToDiagnostic(diag);
    setMobilePane("code");
  }

  function handleVerifyClick(): void {
    onVerify();
    setMobilePane("output");
  }

  const explorerNode = (
    <ProjectExplorer
      files={files}
      selectedTarget={selectedTarget}
      canEdit={canEdit}
      errorFileIds={errorFileIds}
      outlineNodes={outlineNodes}
      onSelectNotes={handleSelectNotes}
      onSelectFile={handleSelectFile}
      onAddFile={onAddFile}
      onRenameFile={onRenameFile}
      onDeleteFile={onDeleteFile}
      onJumpToNode={handleJumpNode}
    />
  );

  return (
    <div className="flex flex-col gap-3">
      {!canEdit && filesDirty ? (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-fork-border bg-fork-surface px-4 py-2.5 text-xs font-medium text-fork-foreground">
          <span>{PROJECTS_COPY.workspace.sandboxBanner}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={forking}
            onClick={onForkToSave}
            className="min-h-[34px] border-fork-border bg-card text-foreground"
          >
            <GitFork aria-hidden="true" strokeWidth={1.9} className="size-3.5 text-fork" />
            <span>{PROJECTS_COPY.workspace.forkToSaveCta}</span>
          </Button>
        </div>
      ) : null}

      {/* Mobile 4-mode compact pane switcher */}
      <div
        role="tablist"
        aria-label="نمای فضای کار"
        className="grid grid-cols-4 gap-1 rounded-xl border border-border bg-card p-1 lg:hidden"
      >
        {(
          [
            { id: "notes" as const, label: PROJECTS_COPY.workspace.mobileTabNotes },
            { id: "code" as const, label: PROJECTS_COPY.workspace.mobileTabCode },
            { id: "files" as const, label: "فایل‌ها" },
            { id: "output" as const, label: PROJECTS_COPY.workspace.mobileTabOutput },
          ]
        ).map((tab) => {
          const active = mobilePane === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobilePane(tab.id)}
              className={cn(
                "min-h-[40px] rounded-lg text-xs font-semibold transition-colors",
                active
                  ? "bg-primary/10 font-bold text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Workspace Frame */}
      <div
        className={cn(
          "grid min-h-[540px] overflow-hidden rounded-2xl border border-border bg-card",
          explorerOpen
            ? "lg:grid-cols-[232px_minmax(0,1fr)]"
            : "lg:grid-cols-[minmax(0,1fr)]"
        )}
      >
        {/* Desktop Collapsible Right Explorer */}
        {explorerOpen ? (
          <aside className="hidden min-h-0 border-e border-border lg:block">
            {explorerNode}
          </aside>
        ) : null}

        {/* Mobile Files & Outline Pane */}
        <div
          className={cn(
            "min-h-[380px] lg:hidden",
            mobilePane === "files" ? "block" : "hidden"
          )}
        >
          {explorerNode}
        </div>

        {/* Center + Output Column */}
        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-col divide-y divide-border lg:flex",
            mobilePane === "files" && "hidden"
          )}
        >
          {/* Top Action Bar */}
          <div className="flex min-h-[46px] shrink-0 flex-wrap items-center justify-between gap-2 bg-secondary/25 px-3 py-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setExplorerOpen((prev) => !prev)}
                aria-label={explorerOpen ? "بستن پنل فایل‌ها" : "باز کردن پنل فایل‌ها"}
                className="hidden size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:inline-flex"
              >
                {explorerOpen ? (
                  <PanelRightClose aria-hidden="true" strokeWidth={1.85} className="size-4" />
                ) : (
                  <PanelRightOpen aria-hidden="true" strokeWidth={1.85} className="size-4" />
                )}
              </button>

              {selectedTarget === "notes" ? (
                <span className="truncate text-xs font-bold text-foreground">
                  {PROJECTS_COPY.workspace.notesItemLabel}
                </span>
              ) : activeFile ? (
                <div className="flex min-w-0 items-center gap-2">
                  <span dir="ltr" className="truncate font-mono text-xs font-bold text-foreground">
                    {activeFile.name}
                  </span>
                  {filesDirty ? (
                    <span className="rounded-full bg-hint-surface px-2 py-0.5 text-[10.5px] font-semibold text-hint-foreground">
                      {PROJECTS_COPY.workspace.unsavedIndicator}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {canEdit && selectedTarget !== "notes" ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!filesDirty || savingFiles}
                  onClick={onSaveFiles}
                  className="min-h-[34px] px-3 text-xs font-semibold"
                >
                  {savingFiles ? (
                    <Loader2
                      aria-hidden="true"
                      strokeWidth={2}
                      className="size-3.5 animate-spin"
                    />
                  ) : (
                    <Save aria-hidden="true" strokeWidth={2} className="size-3.5" />
                  )}
                  <span>
                    {savingFiles
                      ? PROJECTS_COPY.workspace.savingLabel
                      : PROJECTS_COPY.workspace.saveLabel}
                  </span>
                </Button>
              ) : null}

              <Button
                type="button"
                size="sm"
                disabled={verifying}
                onClick={handleVerifyClick}
                className="min-h-[34px] px-3.5 text-xs font-bold"
              >
                {verifying ? (
                  <Loader2
                    aria-hidden="true"
                    strokeWidth={2.2}
                    className="size-3.5 animate-spin"
                  />
                ) : (
                  <Play aria-hidden="true" strokeWidth={2.2} className="size-3.5" />
                )}
                <span>
                  {verifying
                    ? PROJECTS_COPY.workspace.verifyingLabel
                    : PROJECTS_COPY.workspace.verifyProjectLabel}
                </span>
              </Button>
            </div>
          </div>

          {/* Notes or Code Stage */}
          <div
            className={cn(
              "min-h-[340px] flex-1 lg:block",
              selectedTarget === "notes"
                ? mobilePane === "notes"
                  ? "block"
                  : "hidden"
                : mobilePane === "code"
                  ? "block"
                  : "hidden"
            )}
          >
            {selectedTarget === "notes" ? (
              <ProjectNotesPanel
                notes={notes}
                canEdit={canEdit}
                isDirty={notesDirty}
                saving={savingNotes}
                onChange={onNotesChange}
                onSave={onSaveNotes}
              />
            ) : activeFile ? (
              <div className="flex h-[380px] flex-col lg:h-[400px]">
                <LeanCodeEditor
                  value={activeFile.content}
                  onChange={(next) => onFileContentChange(activeFile.id, next)}
                  onRun={handleVerifyClick}
                  onReset={() => onResetCurrentFile(activeFile.id)}
                  errorLine={activeFileErrorLine}
                  isRunning={verifying}
                  focusLine={focusLine}
                  hideRunButton
                />
              </div>
            ) : null}
          </div>

          {/* Output & Tactic State Panel */}
          <div
            className={cn(
              "min-h-[160px] lg:block",
              mobilePane === "output" ? "block" : "hidden"
            )}
          >
            <ProjectOutputPanel
              result={verifyResult}
              errorMessage={verifyError}
              onJumpToDiagnostic={handleJumpDiag}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
