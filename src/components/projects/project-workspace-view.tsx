"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  GitBranch,
  MessageSquare,
  MessagesSquare,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { ProjectBlueprintGraph } from "@/components/projects/project-blueprint-graph";
import { ProjectCommentsTab } from "@/components/projects/project-comments-tab";
import { ProjectDiscussionsTab } from "@/components/projects/project-discussions-tab";
import { ProjectHeader } from "@/components/projects/project-header";
import { ProjectIdeTab } from "@/components/projects/project-ide-tab";
import { ProjectSettingsModal } from "@/components/projects/project-settings-modal";
import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { ProjectWorkspaceSkeleton } from "@/components/ui/page-skeletons";
import { RetryErrorCard } from "@/components/ui/retry-error-card";
import { PROJECTS_COPY } from "@/data/projects";
import { triggerLeanWarmup } from "@/lib/lean/client";
import {
  downloadBundledLeanFile,
  fetchProjectComments,
  fetchProjectDetail,
  forkProject,
  toggleProjectStar,
  updateProject,
  verifyProjectFiles,
} from "@/lib/projects/client";
import { shiftProjectCommentsCursor } from "@/lib/projects/comments-pagination";
import { analyzeProjectProofs } from "@/lib/projects/proof-analyzer";
import { mergeDraftFilesAfterSave } from "@/lib/projects/save-merge";
import type {
  MappedProjectDiagnostic,
  ProjectCommentItem,
  ProjectDetail,
  ProjectDiscussionItem,
  ProjectFileDraft,
  ProjectVerificationResponse,
  ProofDeclarationNode,
} from "@/lib/projects/types";
import { cn } from "@/lib/utils";

type WorkspaceTab = "workspace" | "graph" | "comments" | "discussions";

export interface ProjectWorkspaceViewProps {
  slugOrId: string;
}

export function ProjectWorkspaceView({ slugOrId }: ProjectWorkspaceViewProps) {
  const router = useRouter();
  const { user } = useAuth();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [savedFiles, setSavedFiles] = useState<ProjectFileDraft[]>([]);
  const [draftFiles, setDraftFiles] = useState<ProjectFileDraft[]>([]);
  const [savedNotes, setSavedNotes] = useState("");
  const [draftNotes, setDraftNotes] = useState("");
  const [comments, setComments] = useState<ProjectCommentItem[]>([]);
  const [commentsNextCursor, setCommentsNextCursor] = useState<string | null>(
    null
  );
  const [commentsTotal, setCommentsTotal] = useState(0);
  const [loadingMoreComments, setLoadingMoreComments] = useState(false);
  const [discussions, setDiscussions] = useState<ProjectDiscussionItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("workspace");
  const [selectedTarget, setSelectedTarget] = useState<"notes" | string>("notes");
  const [focusLine, setFocusLine] = useState<{
    readonly line: number;
    readonly tick: number;
  } | null>(null);

  const [savingNotes, setSavingNotes] = useState(false);
  const [savingFiles, setSavingFiles] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] =
    useState<ProjectVerificationResponse | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [starring, setStarring] = useState(false);
  const [forking, setForking] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{
    readonly kind: "success" | "error";
    readonly message: string;
  } | null>(null);

  const abortVerifyRef = useRef<AbortController | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const showFeedback = useCallback(
    (kind: "success" | "error", message: string) => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
      setActionFeedback({ kind, message });
      if (kind === "success") {
        feedbackTimerRef.current = window.setTimeout(() => {
          setActionFeedback(null);
          feedbackTimerRef.current = null;
        }, 2600);
      }
    },
    []
  );

  useEffect(() => {
    triggerLeanWarmup();
    return () => {
      abortVerifyRef.current?.abort();
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!project) return;
    document.title = `${project.title} | برهان`;
    return () => {
      document.title = PROJECTS_COPY.meta.detailTitle;
    };
  }, [project]);

  useEffect(() => {
    let active = true;
    fetchProjectDetail(slugOrId)
      .then((bundle) => {
        if (!active) return;
        const drafts: ProjectFileDraft[] = bundle.files.map((f) => ({
          id: f.id,
          name: f.name,
          content: f.content,
          order_index: f.order_index,
        }));
        setProject(bundle.project);
        setSavedFiles(drafts);
        setDraftFiles(drafts);
        setSavedNotes(bundle.project.notes_md);
        setDraftNotes(bundle.project.notes_md);
        setComments([...bundle.comments]);
        setCommentsNextCursor(bundle.comments_next_cursor);
        setCommentsTotal(bundle.comments_total);
        setDiscussions([...bundle.discussions]);
        setSelectedTarget(
          bundle.project.notes_md.trim().length > 0
            ? "notes"
            : (drafts[0]?.id ?? "notes")
        );
        setNotFound(false);
        setError(false);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof Error && err.message === "NOT_FOUND") {
          setNotFound(true);
        } else {
          setError(true);
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slugOrId, reloadTick]);

  const proofGraph = useMemo(
    () => analyzeProjectProofs(draftFiles),
    [draftFiles]
  );

  const errorFileIds = useMemo(() => {
    const set = new Set<string>();
    if (!verifyResult || verifyResult.warmingUp) return set;
    for (const d of verifyResult.diagnostics) {
      if (d.fileId) set.add(d.fileId);
    }
    if (verifyResult.error?.fileId) set.add(verifyResult.error.fileId);
    return set;
  }, [verifyResult]);

  const notesDirty = draftNotes !== savedNotes;
  const filesDirty = useMemo(() => {
    if (draftFiles.length !== savedFiles.length) return true;
    return draftFiles.some((f, idx) => {
      const s = savedFiles[idx];
      return !s || s.id !== f.id || s.name !== f.name || s.content !== f.content;
    });
  }, [draftFiles, savedFiles]);

  const handleSaveNotes = useCallback(async () => {
    if (!project || !project.can_edit) return;
    const submittedNotes = draftNotes;
    setSavingNotes(true);
    try {
      const res = await updateProject(project.id, { notes_md: submittedNotes });
      setProject(res.project);
      setSavedNotes(res.project.notes_md);
      setDraftNotes((current) =>
        current === submittedNotes ? res.project.notes_md : current
      );
      showFeedback("success", PROJECTS_COPY.workspace.savedLabel);
    } catch (err) {
      showFeedback(
        "error",
        err instanceof Error ? err.message : "ذخیرهٔ یادداشت ناموفق بود."
      );
    } finally {
      setSavingNotes(false);
    }
  }, [project, draftNotes, showFeedback]);

  const handleSaveFiles = useCallback(async (): Promise<ProjectFileDraft[] | null> => {
    if (!project || !project.can_edit) return null;
    const submittedFiles = draftFiles;
    setSavingFiles(true);
    try {
      const res = await updateProject(project.id, {
        files: submittedFiles.map((f, idx) => ({ ...f, order_index: idx })),
      });
      const synced: ProjectFileDraft[] = res.files.map((f) => ({
        id: f.id,
        name: f.name,
        content: f.content,
        order_index: f.order_index,
      }));
      setProject(res.project);
      setSavedFiles(synced);
      setDraftFiles((current) =>
        mergeDraftFilesAfterSave(current, submittedFiles, synced)
      );
      if (selectedTarget !== "notes") {
        const submittedIndex = submittedFiles.findIndex(
          (f) => f.id === selectedTarget
        );
        const syncedId =
          submittedIndex >= 0 ? synced[submittedIndex]?.id : undefined;
        if (syncedId && syncedId !== selectedTarget) {
          setSelectedTarget(syncedId);
        }
      }
      showFeedback("success", PROJECTS_COPY.workspace.savedLabel);
      return synced;
    } catch (err) {
      showFeedback(
        "error",
        err instanceof Error ? err.message : "ذخیرهٔ فایل‌ها ناموفق بود."
      );
      return null;
    } finally {
      setSavingFiles(false);
    }
  }, [project, draftFiles, selectedTarget, showFeedback]);

  const handleLoadMoreComments = useCallback(async () => {
    if (!project || commentsNextCursor === null || loadingMoreComments) return;
    setLoadingMoreComments(true);
    try {
      const page = await fetchProjectComments(project.id, commentsNextCursor);
      setComments((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        const older = page.comments.filter((c) => !seen.has(c.id));
        return [...older, ...prev];
      });
      setCommentsNextCursor(page.next_cursor);
      setCommentsTotal(page.total);
    } catch (err) {
      showFeedback(
        "error",
        err instanceof Error ? err.message : "بارگذاری نظرات ناموفق بود."
      );
    } finally {
      setLoadingMoreComments(false);
    }
  }, [project, commentsNextCursor, loadingMoreComments, showFeedback]);

  const handleVerify = useCallback(async () => {
    if (!project || draftFiles.length === 0) return;
    abortVerifyRef.current?.abort();
    const controller = new AbortController();
    abortVerifyRef.current = controller;
    setVerifying(true);
    setVerifyError(null);

    try {
      let filesToCheck = draftFiles;
      if (project.can_edit && filesDirty) {
        const saved = await handleSaveFiles();
        if (!saved || controller.signal.aborted) {
          return;
        }
        filesToCheck = saved;
      }

      const res = await verifyProjectFiles(project.id, {
        files: filesToCheck,
        persist: project.can_edit,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setVerifyResult(res);
      if (res.persisted) {
        setProject((prev) =>
          prev
            ? {
                ...prev,
                is_verified: res.isVerified,
                last_verified_engine: res.engine,
              }
            : prev
        );
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setVerifyError(
        err instanceof Error ? err.message : "بررسی پروژه ناموفق بود."
      );
    } finally {
      if (abortVerifyRef.current === controller) {
        abortVerifyRef.current = null;
      }
      setVerifying(false);
    }
  }, [project, draftFiles, filesDirty, handleSaveFiles]);

  useEffect(() => {
    if (!project?.can_edit || (!notesDirty && !filesDirty)) return;
    function handleBeforeUnload(e: BeforeUnloadEvent): void {
      e.preventDefault();
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [project?.can_edit, notesDirty, filesDirty]);

  useEffect(() => {
    if (!project?.can_edit || activeTab !== "workspace") return;
    function handleKeyDown(e: KeyboardEvent): void {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (selectedTarget === "notes") {
          if (notesDirty && !savingNotes) void handleSaveNotes();
        } else if (filesDirty && !savingFiles) {
          void handleSaveFiles();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    project?.can_edit,
    activeTab,
    selectedTarget,
    notesDirty,
    filesDirty,
    savingNotes,
    savingFiles,
    handleSaveNotes,
    handleSaveFiles,
  ]);

  function handleMoveFile(fileId: string, direction: "up" | "down"): void {
    setDraftFiles((prev) => {
      const idx = prev.findIndex((f) => f.id === fileId);
      if (idx === -1) return prev;
      const swapIdx = direction === "up" ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= prev.length) return prev;
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[swapIdx];
      next[swapIdx] = temp;
      return next.map((f, i) => ({ ...f, order_index: i }));
    });
  }

  async function handleStar(): Promise<void> {
    if (!project) return;
    if (!user) {
      setLoginPromptOpen(true);
      return;
    }
    setStarring(true);
    try {
      const res = await toggleProjectStar(project.id);
      setProject((prev) =>
        prev
          ? { ...prev, viewer_starred: res.starred, stars_count: res.stars_count }
          : prev
      );
    } catch (err) {
      showFeedback(
        "error",
        err instanceof Error ? err.message : "ثبت ستاره ناموفق بود."
      );
    } finally {
      setStarring(false);
    }
  }

  async function handleFork(withDraftFiles = false): Promise<void> {
    if (!project) return;
    if (!user) {
      setLoginPromptOpen(true);
      return;
    }
    setForking(true);
    try {
      const forked = await forkProject(project.id);
      if (withDraftFiles && filesDirty) {
        await updateProject(forked.id, {
          files: draftFiles.map((f, idx) => ({
            id: `fork-${idx}`,
            name: f.name,
            content: f.content,
            order_index: idx,
          })),
        });
      }
      router.push(`/projects/${forked.slug}`);
    } catch (err) {
      showFeedback(
        "error",
        err instanceof Error ? err.message : "انشعاب‌گیری از پروژه ناموفق بود."
      );
      setForking(false);
    }
  }

  function handleJumpToNode(node: ProofDeclarationNode): void {
    setActiveTab("workspace");
    setSelectedTarget(node.fileId);
    setFocusLine({ line: node.localLine, tick: Date.now() });
  }

  function handleJumpToDiagnostic(diag: MappedProjectDiagnostic): void {
    if (!diag.fileId) return;
    setActiveTab("workspace");
    setSelectedTarget(diag.fileId);
    setFocusLine({ line: diag.localLine, tick: Date.now() });
  }

  if (loading) {
    return (
      <div className="flex flex-1 flex-col">
        <ProjectWorkspaceSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-12">
        <RetryErrorCard
          title="خطا در بارگذاری پروژه"
          description={PROJECTS_COPY.directory.loadErrorDescription}
          backHref="/projects"
          backLabel={PROJECTS_COPY.workspace.backToProjects}
          onRetry={() => {
            setError(false);
            setLoading(true);
            setReloadTick((p) => p + 1);
          }}
        />
      </main>
    );
  }

  if (notFound || !project) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <h1 className="text-lg font-bold text-foreground">
          {PROJECTS_COPY.workspace.notFoundTitle}
        </h1>
        <p className="text-xs leading-[1.85] text-muted-foreground sm:text-sm">
          {PROJECTS_COPY.workspace.notFoundDescription}
        </p>
        <Button render={<Link href="/projects" />} nativeButton={false}>
          {PROJECTS_COPY.workspace.backToProjects}
        </Button>
      </main>
    );
  }

  const tabs: readonly {
    id: WorkspaceTab;
    label: string;
    count?: number;
    Icon: typeof Code2;
  }[] = [
    { id: "workspace", label: PROJECTS_COPY.workspace.tabWorkspace, Icon: Code2 },
    {
      id: "graph",
      label: PROJECTS_COPY.workspace.tabGraph,
      count: proofGraph.summary.total,
      Icon: GitBranch,
    },
    {
      id: "comments",
      label: PROJECTS_COPY.workspace.tabComments,
      count: commentsTotal,
      Icon: MessageSquare,
    },
    {
      id: "discussions",
      label: PROJECTS_COPY.workspace.tabDiscussions,
      count: discussions.length,
      Icon: MessagesSquare,
    },
  ];

  return (
    <div className="flex flex-1 flex-col">
      <ProjectHeader
        project={project}
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        starring={starring}
        forking={forking}
        onStar={() => void handleStar()}
        onFork={() => void handleFork(false)}
        onDownload={() => downloadBundledLeanFile(project.slug, draftFiles)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8">
        {actionFeedback ? (
          <div
            role={actionFeedback.kind === "error" ? "alert" : "status"}
            className={cn(
              "animate-step-enter flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-semibold sm:text-sm",
              actionFeedback.kind === "success"
                ? "border-success-border bg-success-surface text-success-foreground"
                : "border-destructive-border bg-destructive-surface text-destructive-foreground"
            )}
          >
            <span className="inline-flex min-w-0 items-center gap-2">
              {actionFeedback.kind === "success" ? (
                <CheckCircle2
                  aria-hidden="true"
                  strokeWidth={2.2}
                  className="size-4 shrink-0 text-success"
                />
              ) : (
                <AlertCircle
                  aria-hidden="true"
                  strokeWidth={2.2}
                  className="size-4 shrink-0 text-destructive"
                />
              )}
              <span className="truncate">{actionFeedback.message}</span>
            </span>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              aria-label="بستن پیام"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg hover:bg-background/50"
            >
              <X aria-hidden="true" strokeWidth={2} className="size-3.5" />
            </button>
          </div>
        ) : null}

        <div className="animate-page-enter">
        {activeTab === "workspace" ? (
          <ProjectIdeTab
            files={draftFiles}
            selectedTarget={selectedTarget}
            notes={draftNotes}
            notesDirty={notesDirty}
            filesDirty={filesDirty}
            canEdit={project.can_edit}
            savingNotes={savingNotes}
            savingFiles={savingFiles}
            verifying={verifying}
            verifyResult={verifyResult}
            verifyError={verifyError}
            outlineNodes={proofGraph.nodes}
            errorFileIds={errorFileIds}
            focusLine={focusLine}
            forking={forking}
            onSelectTarget={setSelectedTarget}
            onNotesChange={setDraftNotes}
            onSaveNotes={() => void handleSaveNotes()}
            onFileContentChange={(fileId, next) =>
              setDraftFiles((prev) =>
                prev.map((f) => (f.id === fileId ? { ...f, content: next } : f))
              )
            }
            onResetCurrentFile={(fileId) => {
              const orig = savedFiles.find((f) => f.id === fileId);
              if (!orig) return;
              setDraftFiles((prev) =>
                prev.map((f) =>
                  f.id === fileId ? { ...f, content: orig.content } : f
                )
              );
            }}
            onAddFile={(name) => {
              const tempId = `temp-${Date.now()}`;
              setDraftFiles((prev) => [
                ...prev,
                {
                  id: tempId,
                  name,
                  content: `-- ${name}\n`,
                  order_index: prev.length,
                },
              ]);
              setSelectedTarget(tempId);
            }}
            onRenameFile={(fileId, nextName) =>
              setDraftFiles((prev) =>
                prev.map((f) => (f.id === fileId ? { ...f, name: nextName } : f))
              )
            }
            onDeleteFile={(fileId) => {
              setDraftFiles((prev) => prev.filter((f) => f.id !== fileId));
              if (selectedTarget === fileId) {
                setSelectedTarget("notes");
              }
            }}
            onMoveFile={handleMoveFile}
            onSaveFiles={() => void handleSaveFiles()}
            onVerify={() => void handleVerify()}
            onForkToSave={() => void handleFork(true)}
            onJumpToNode={handleJumpToNode}
            onJumpToDiagnostic={handleJumpToDiagnostic}
          />
        ) : activeTab === "graph" ? (
          <ProjectBlueprintGraph
            graph={proofGraph}
            onJumpToNode={handleJumpToNode}
          />
        ) : activeTab === "comments" ? (
          <div className="mx-auto w-full max-w-4xl">
            <ProjectCommentsTab
              projectId={project.id}
              projectSlug={project.slug}
              comments={comments}
              viewerId={user?.id ?? null}
              canModerate={project.can_edit}
              hasMore={commentsNextCursor !== null}
              loadingMore={loadingMoreComments}
              onLoadMore={() => void handleLoadMoreComments()}
              onCommentAdded={(created) => {
                setComments((prev) => [...prev, created]);
                setCommentsTotal((prev) => prev + 1);
                setCommentsNextCursor((prev) =>
                  shiftProjectCommentsCursor(prev, 1)
                );
                setProject((prev) =>
                  prev ? { ...prev, comments_count: prev.comments_count + 1 } : prev
                );
              }}
              onCommentDeleted={(commentId) => {
                setComments((prev) => prev.filter((c) => c.id !== commentId));
                setCommentsTotal((prev) => Math.max(0, prev - 1));
                setCommentsNextCursor((prev) =>
                  shiftProjectCommentsCursor(prev, -1)
                );
                setProject((prev) =>
                  prev
                    ? {
                        ...prev,
                        comments_count: Math.max(0, prev.comments_count - 1),
                      }
                    : prev
                );
              }}
            />
          </div>
        ) : (
          <div className="mx-auto w-full max-w-4xl">
            <ProjectDiscussionsTab
              projectSlug={project.slug}
              discussions={discussions}
            />
          </div>
        )}
      </div>

      {settingsOpen ? (
        <ProjectSettingsModal
          open={settingsOpen}
          project={project}
          onClose={() => setSettingsOpen(false)}
          onUpdated={(next) => setProject(next)}
          onDeleted={() => router.replace("/projects")}
        />
      ) : null}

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
              render={<Link href={`/login?next=/projects/${project.slug}`} />}
              nativeButton={false}
            >
              {PROJECTS_COPY.directory.loginCta}
            </Button>
          </div>
        </div>
      </ModalDialog>
      </main>
    </div>
  );
}
