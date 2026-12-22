"use client";

import { useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileCode2,
  FilePlus2,
  GitBranch,
  Pencil,
  Trash2,
} from "lucide-react";
import { PROJECTS_COPY } from "@/data/projects";
import { toPersianDigits } from "@/lib/format";
import { MAX_PROJECT_FILES, projectFileNameSchema } from "@/lib/projects/schemas";
import type {
  ProjectFileDraft,
  ProofDeclarationNode,
} from "@/lib/projects/types";
import { cn } from "@/lib/utils";

export interface ProjectExplorerProps {
  files: readonly ProjectFileDraft[];
  selectedTarget: "notes" | string;
  canEdit: boolean;
  errorFileIds: ReadonlySet<string>;
  outlineNodes: readonly ProofDeclarationNode[];
  onSelectNotes: () => void;
  onSelectFile: (fileId: string) => void;
  onAddFile: (name: string) => void;
  onRenameFile: (fileId: string, nextName: string) => void;
  onDeleteFile: (fileId: string) => void;
  onMoveFile: (fileId: string, direction: "up" | "down") => void;
  onJumpToNode: (node: ProofDeclarationNode) => void;
}

export function ProjectExplorer({
  files,
  selectedTarget,
  canEdit,
  errorFileIds,
  outlineNodes,
  onSelectNotes,
  onSelectFile,
  onAddFile,
  onRenameFile,
  onDeleteFile,
  onMoveFile,
  onJumpToNode,
}: ProjectExplorerProps) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);

  function submitAdd(e: React.FormEvent): void {
    e.preventDefault();
    const candidate = newName.trim().endsWith(".lean")
      ? newName.trim()
      : `${newName.trim()}.lean`;
    const check = projectFileNameSchema.safeParse(candidate);
    if (!check.success) {
      setFileError(check.error.issues[0]?.message ?? "نام فایل نامعتبر است.");
      return;
    }
    if (files.some((f) => f.name.toLowerCase() === check.data.toLowerCase())) {
      setFileError("فایلی با این نام وجود دارد.");
      return;
    }
    onAddFile(check.data);
    setNewName("");
    setAdding(false);
    setFileError(null);
  }

  function submitRename(fileId: string): void {
    const candidate = renameValue.trim().endsWith(".lean")
      ? renameValue.trim()
      : `${renameValue.trim()}.lean`;
    const check = projectFileNameSchema.safeParse(candidate);
    if (!check.success) {
      setFileError(check.error.issues[0]?.message ?? "نام فایل نامعتبر است.");
      return;
    }
    if (
      files.some(
        (f) => f.id !== fileId && f.name.toLowerCase() === check.data.toLowerCase()
      )
    ) {
      setFileError("فایلی با این نام وجود دارد.");
      return;
    }
    onRenameFile(fileId, check.data);
    setRenamingId(null);
    setFileError(null);
  }

  return (
    <div className="flex h-full flex-col divide-y divide-border overflow-hidden bg-card">
      <div className="flex flex-col gap-1.5 p-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-[11px] font-bold text-muted-foreground">
            {PROJECTS_COPY.workspace.explorerFilesTitle}
          </span>
          {canEdit && files.length < MAX_PROJECT_FILES ? (
            <button
              type="button"
              onClick={() => {
                setAdding((prev) => !prev);
                setFileError(null);
              }}
              aria-label={PROJECTS_COPY.workspace.addFileAria}
              title={PROJECTS_COPY.workspace.addFileAria}
              className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
            >
              <FilePlus2 aria-hidden="true" strokeWidth={1.9} className="size-3.5" />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onSelectNotes}
          className={cn(
            "flex min-h-[44px] items-center gap-2 rounded-lg px-2.5 text-start text-xs transition-colors",
            selectedTarget === "notes"
              ? "bg-primary/10 font-bold text-primary"
              : "font-medium text-foreground hover:bg-muted"
          )}
        >
          <BookOpen
            aria-hidden="true"
            strokeWidth={1.85}
            className="size-3.5 shrink-0"
          />
          <span className="truncate">{PROJECTS_COPY.workspace.notesItemLabel}</span>
        </button>

        <div className="flex flex-col gap-0.5">
          {files.map((file, fileIdx) => {
            const active = selectedTarget === file.id;
            const hasErr = errorFileIds.has(file.id);
            const isRenaming = renamingId === file.id;

            if (isRenaming) {
              return (
                <div key={file.id} className="flex items-center gap-1 px-1">
                  <input
                    dir="ltr"
                    type="text"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        submitRename(file.id);
                      } else if (e.key === "Escape") {
                        setRenamingId(null);
                      }
                    }}
                    onBlur={() => submitRename(file.id)}
                    autoFocus
                    className="h-11 min-w-0 flex-1 rounded-md border border-primary bg-background px-2 font-mono text-xs text-foreground outline-none"
                  />
                </div>
              );
            }

            return (
              <div
                key={file.id}
                className={cn(
                  "group flex min-h-[44px] items-center justify-between gap-1 rounded-lg px-2 transition-colors",
                  active ? "bg-primary/10" : "hover:bg-muted"
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectFile(file.id)}
                  className="flex min-w-0 flex-1 self-stretch items-center gap-1.5 py-1 text-start"
                >
                  <FileCode2
                    aria-hidden="true"
                    strokeWidth={1.85}
                    className={cn(
                      "size-3.5 shrink-0",
                      active ? "text-primary" : "text-muted-foreground"
                    )}
                  />
                  <span
                    dir="ltr"
                    className={cn(
                      "truncate font-mono text-xs",
                      active ? "font-bold text-primary" : "text-foreground"
                    )}
                  >
                    {file.name}
                  </span>
                  {hasErr ? (
                    <span
                      aria-label="دارای خطا"
                      className="size-1.5 shrink-0 rounded-full bg-destructive"
                    />
                  ) : null}
                </button>

                {canEdit ? (
                  <div className="flex shrink-0 items-center gap-0.5 opacity-100 pointer-fine:sm:opacity-0 pointer-fine:sm:transition-opacity pointer-fine:sm:group-hover:opacity-100 pointer-fine:sm:group-focus-within:opacity-100">
                    {files.length > 1 ? (
                      <>
                        <button
                          type="button"
                          disabled={fileIdx === 0}
                          onClick={() => onMoveFile(file.id, "up")}
                          aria-label="انتقال فایل به بالا"
                          title="بالا"
                          className="inline-flex size-11 items-center justify-center rounded text-muted-foreground hover:bg-background hover:text-foreground disabled:opacity-30"
                        >
                          <ChevronUp aria-hidden="true" strokeWidth={2} className="size-3" />
                        </button>
                        <button
                          type="button"
                          disabled={fileIdx === files.length - 1}
                          onClick={() => onMoveFile(file.id, "down")}
                          aria-label="انتقال فایل به پایین"
                          title="پایین"
                          className="inline-flex size-11 items-center justify-center rounded text-muted-foreground hover:bg-background hover:text-foreground disabled:opacity-30"
                        >
                          <ChevronDown aria-hidden="true" strokeWidth={2} className="size-3" />
                        </button>
                      </>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingId(file.id);
                        setRenameValue(file.name);
                        setFileError(null);
                      }}
                      aria-label={PROJECTS_COPY.workspace.renameFileAria}
                      className="inline-flex size-11 items-center justify-center rounded text-muted-foreground hover:bg-background hover:text-foreground"
                    >
                      <Pencil aria-hidden="true" strokeWidth={1.8} className="size-3" />
                    </button>
                    {files.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => onDeleteFile(file.id)}
                        aria-label={PROJECTS_COPY.workspace.deleteFileAria}
                        className="inline-flex size-11 items-center justify-center rounded text-muted-foreground hover:bg-destructive-surface hover:text-destructive"
                      >
                        <Trash2 aria-hidden="true" strokeWidth={1.8} className="size-3" />
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        {adding ? (
          <form onSubmit={submitAdd} className="mt-1 flex flex-col gap-1.5 px-1">
            <input
              dir="ltr"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={PROJECTS_COPY.workspace.addFilePlaceholder}
              autoFocus
              className="h-11 w-full rounded-md border border-input bg-background px-2 font-mono text-xs text-foreground outline-none focus:border-primary"
            />
            <div className="flex items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  setNewName("");
                  setFileError(null);
                }}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted"
              >
                {PROJECTS_COPY.directory.cancel}
              </button>
              <button
                type="submit"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded bg-primary px-2 py-1 text-[11px] font-bold text-primary-foreground hover:bg-primary-hover"
              >
                افزودن
              </button>
            </div>
          </form>
        ) : null}

        {fileError ? (
          <p role="alert" className="px-1 text-[11px] text-destructive">
            {fileError}
          </p>
        ) : null}
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold text-muted-foreground">
            {PROJECTS_COPY.workspace.explorerOutlineTitle}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {toPersianDigits(outlineNodes.length)}
          </span>
        </div>

        {outlineNodes.length === 0 ? (
          <p className="px-1 text-[11px] leading-[1.7] text-muted-foreground">
            {PROJECTS_COPY.workspace.outlineEmpty}
          </p>
        ) : (
          <div className="flex flex-col gap-0.5">
            {outlineNodes.map((node) => {
              const isDef =
                node.kind === "def" ||
                node.kind === "inductive" ||
                node.kind === "structure";
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => onJumpToNode(node)}
                  className="flex min-h-[44px] items-center justify-between gap-2 rounded-lg px-2 py-1 text-start transition-colors hover:bg-muted"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {isDef ? (
                      <Box
                        aria-hidden="true"
                        strokeWidth={1.85}
                        className="size-3 shrink-0 text-fork"
                      />
                    ) : (
                      <GitBranch
                        aria-hidden="true"
                        strokeWidth={1.85}
                        className={cn(
                          "size-3 shrink-0",
                          node.kind === "lemma"
                            ? "text-accent-foreground"
                            : "text-primary"
                        )}
                      />
                    )}
                    <span dir="ltr" className="truncate font-mono text-[11.5px] text-foreground">
                      {node.name}
                    </span>
                  </span>

                  {node.hasSorry ? (
                    <AlertCircle
                      aria-hidden="true"
                      strokeWidth={2}
                      className="size-3 shrink-0 text-hint"
                    />
                  ) : (
                    <CheckCircle2
                      aria-hidden="true"
                      strokeWidth={2}
                      className="size-3 shrink-0 text-success"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
