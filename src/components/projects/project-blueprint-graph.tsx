"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  GitBranch,
  Maximize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PROJECTS_COPY } from "@/data/projects";
import { toPersianDigits } from "@/lib/format";
import type {
  ProofBlueprintGraph,
  ProofDeclarationNode,
} from "@/lib/projects/types";
import { cn } from "@/lib/utils";

const NODE_W = 188;
const NODE_H = 62;
const MIN_ZOOM = 0.45;
const MAX_ZOOM = 2.2;

type KindFilter = "theorem" | "lemma" | "def" | null;

export interface ProjectBlueprintGraphProps {
  graph: ProofBlueprintGraph;
  onJumpToNode: (node: ProofDeclarationNode) => void;
}

function getKindGroup(kind: ProofDeclarationNode["kind"]): Exclude<KindFilter, null> {
  if (kind === "def" || kind === "inductive" || kind === "structure") {
    return "def";
  }
  if (kind === "lemma") return "lemma";
  return "theorem";
}

function getNodePalette(node: ProofDeclarationNode): {
  surfaceClass: string;
  strokeClass: string;
  badgeClass: string;
} {
  const group = getKindGroup(node.kind);
  if (group === "def") {
    return {
      surfaceClass: "fill-fork-surface",
      strokeClass: node.hasSorry ? "stroke-hint" : "stroke-fork-border",
      badgeClass: "bg-fork-surface text-fork-foreground",
    };
  }
  if (group === "lemma") {
    return {
      surfaceClass: "fill-accent",
      strokeClass: node.hasSorry ? "stroke-hint" : "stroke-accent-border",
      badgeClass: "bg-accent text-accent-foreground",
    };
  }
  return {
    surfaceClass: "fill-card",
    strokeClass: node.hasSorry ? "stroke-hint" : "stroke-primary",
    badgeClass: "bg-primary/12 text-primary",
  };
}

function clampZoom(z: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(z.toFixed(3))));
}

export function ProjectBlueprintGraph({
  graph,
  onJumpToNode,
}: ProjectBlueprintGraphProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    graph.nodes[graph.nodes.length - 1]?.id ?? null
  );
  const [kindFilter, setKindFilter] = useState<KindFilter>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 24, y: 24 });
  const [isDragging, setIsDragging] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
    moved: false,
  });

  const handleFitView = useCallback(() => {
    const el = canvasRef.current;
    if (!el || graph.width === 0 || graph.height === 0) {
      setZoom(1);
      setPan({ x: 24, y: 24 });
      return;
    }
    const cw = el.clientWidth;
    const ch = el.clientHeight;
    const pad = 40;
    const fitScale = clampZoom(
      Math.min((cw - pad) / graph.width, (ch - pad) / graph.height, 1.15)
    );
    const offsetX = Math.round((cw - graph.width * fitScale) / 2);
    const offsetY = Math.round((ch - graph.height * fitScale) / 2);
    setZoom(fitScale);
    setPan({ x: offsetX, y: Math.max(16, offsetY) });
  }, [graph.width, graph.height]);

  useEffect(() => {
    handleFitView();
  }, [handleFitView]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;

    function handleWheel(e: WheelEvent): void {
      const container = canvasRef.current;
      if (!container) return;
      e.preventDefault();
      const rect = container.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;

      setZoom((prevZoom) => {
        const nextZoom = clampZoom(prevZoom * factor);
        const ratio = nextZoom / prevZoom;
        setPan((prevPan) => ({
          x: cursorX - (cursorX - prevPan.x) * ratio,
          y: cursorY - (cursorY - prevPan.y) * ratio,
        }));
        return nextZoom;
      });
    }

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  function handleZoomButton(factor: number): void {
    const el = canvasRef.current;
    if (!el) {
      setZoom((z) => clampZoom(z * factor));
      return;
    }
    const cx = el.clientWidth / 2;
    const cy = el.clientHeight / 2;
    setZoom((prevZoom) => {
      const nextZoom = clampZoom(prevZoom * factor);
      const ratio = nextZoom / prevZoom;
      setPan((prevPan) => ({
        x: cx - (cx - prevPan.x) * ratio,
        y: cy - (cy - prevPan.y) * ratio,
      }));
      return nextZoom;
    });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>): void {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("[data-graph-controls='true']")) {
      return;
    }
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
      moved: false,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>): void {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      d.moved = true;
    }
    setPan({ x: d.origPanX + dx, y: d.origPanY + dy });
  }

  function handlePointerEnd(e: React.PointerEvent<HTMLDivElement>): void {
    if (dragRef.current.pointerId !== e.pointerId) return;
    dragRef.current.active = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));
  const effectiveSelectedId =
    selectedId && nodeById.has(selectedId)
      ? selectedId
      : (graph.nodes[graph.nodes.length - 1]?.id ?? null);
  const selectedNode = effectiveSelectedId
    ? nodeById.get(effectiveSelectedId) ?? null
    : null;
  const hasConnectedEdges = Boolean(
    selectedNode &&
      (selectedNode.dependencies.length > 0 ||
        selectedNode.dependents.length > 0)
  );
  const connectedIds = new Set<string>(
    selectedNode
      ? [
          selectedNode.id,
          ...selectedNode.dependencies,
          ...selectedNode.dependents,
        ]
      : []
  );

  const completeCount = graph.nodes.filter((n) => !n.hasSorry).length;
  const sorryCount = graph.nodes.filter((n) => n.hasSorry).length;

  if (graph.nodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
        <GitBranch
          aria-hidden="true"
          strokeWidth={1.6}
          className="size-8 text-muted-foreground/70"
        />
        <p className="text-sm font-bold text-foreground">
          {PROJECTS_COPY.graph.emptyTitle}
        </p>
        <p className="max-w-md text-xs leading-[1.85] text-muted-foreground">
          {PROJECTS_COPY.graph.emptyDescription}
        </p>
      </div>
    );
  }

  const filterChipClass = (active: boolean) =>
    cn(
      "inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
      active
        ? "border-primary/45 bg-primary/10 font-bold text-foreground"
        : "border-transparent bg-secondary/55 font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
    );

  return (
    <div className="flex flex-col gap-4">
      {/* Unified Legend + Counts Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={kindFilter === "theorem"}
            onClick={() =>
              setKindFilter((prev) => (prev === "theorem" ? null : "theorem"))
            }
            className={filterChipClass(kindFilter === "theorem")}
          >
            <span className="size-2.5 rounded-sm border border-primary bg-card" />
            <span>{PROJECTS_COPY.graph.legendTheorem}</span>
            <strong className="font-bold text-foreground tabular-nums">
              {toPersianDigits(graph.summary.theorems)}
            </strong>
          </button>

          <button
            type="button"
            aria-pressed={kindFilter === "lemma"}
            onClick={() =>
              setKindFilter((prev) => (prev === "lemma" ? null : "lemma"))
            }
            className={filterChipClass(kindFilter === "lemma")}
          >
            <span className="size-2.5 rounded-sm border border-accent-border bg-accent" />
            <span>{PROJECTS_COPY.graph.legendLemma}</span>
            <strong className="font-bold text-foreground tabular-nums">
              {toPersianDigits(graph.summary.lemmas)}
            </strong>
          </button>

          <button
            type="button"
            aria-pressed={kindFilter === "def"}
            onClick={() =>
              setKindFilter((prev) => (prev === "def" ? null : "def"))
            }
            className={filterChipClass(kindFilter === "def")}
          >
            <span className="size-2.5 rounded-sm border border-fork-border bg-fork-surface" />
            <span>{PROJECTS_COPY.graph.legendDef}</span>
            <strong className="font-bold text-foreground tabular-nums">
              {toPersianDigits(graph.summary.defs)}
            </strong>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-success" />
            <span>{PROJECTS_COPY.graph.legendVerified}</span>
            <strong className="font-bold text-foreground tabular-nums">
              {toPersianDigits(completeCount)}
            </strong>
          </span>

          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-hint" />
            <span>{PROJECTS_COPY.graph.legendSorry}</span>
            <strong className="font-bold text-foreground tabular-nums">
              {toPersianDigits(sorryCount)}
            </strong>
          </span>

          <span className="inline-flex items-center gap-1.5">
            <GitBranch
              aria-hidden="true"
              strokeWidth={1.85}
              className="size-3.5 text-muted-foreground"
            />
            <span>{PROJECTS_COPY.graph.statEdges}</span>
            <strong className="font-bold text-foreground tabular-nums">
              {toPersianDigits(graph.edges.length)}
            </strong>
          </span>
        </div>
      </div>

      {/* Interactive Pan/Zoom Graph Canvas + Inspector */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div
          ref={canvasRef}
          dir="ltr"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          style={{
            backgroundImage:
              "radial-gradient(color-mix(in srgb, var(--border) 85%, transparent) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
          className={cn(
            "relative h-[460px] touch-none overflow-hidden rounded-2xl border border-border bg-background select-none sm:h-[520px] lg:h-[560px]",
            isDragging ? "cursor-grabbing" : "cursor-grab"
          )}
        >
          <div
            style={{
              width: graph.width,
              height: graph.height,
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: "0 0",
            }}
            className="absolute start-0 top-0"
          >
            <svg
              viewBox={`0 0 ${graph.width} ${graph.height}`}
              width={graph.width}
              height={graph.height}
              className="block overflow-visible"
              role="img"
              aria-label="گراف وابستگی قضایا و تعاریف پروژه"
            >
              <defs>
                <marker
                  id="borhan-dag-arrow"
                  viewBox="0 0 10 10"
                  refX="8.5"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path
                    d="M 0 1 L 10 5 L 0 9 z"
                    className="fill-muted-foreground/70"
                  />
                </marker>
                <marker
                  id="borhan-dag-arrow-active"
                  viewBox="0 0 10 10"
                  refX="8.5"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" className="fill-primary" />
                </marker>
              </defs>

              {graph.edges.map((edge) => {
                const from = nodeById.get(edge.fromId);
                const to = nodeById.get(edge.toId);
                if (!from || !to) return null;

                const x1 = from.x + NODE_W / 2;
                const y1 = from.y + NODE_H;
                const x2 = to.x + NODE_W / 2;
                const y2 = to.y;
                const midY = (y1 + y2) / 2;
                const highlighted =
                  effectiveSelectedId === edge.fromId ||
                  effectiveSelectedId === edge.toId;
                const edgeMuted =
                  kindFilter !== null &&
                  getKindGroup(from.kind) !== kindFilter &&
                  getKindGroup(to.kind) !== kindFilter;

                return (
                  <path
                    key={`${edge.fromId}->${edge.toId}`}
                    d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2 - 2}`}
                    fill="none"
                    strokeWidth={highlighted ? 2.2 : 1.5}
                    markerEnd={
                      highlighted
                        ? "url(#borhan-dag-arrow-active)"
                        : "url(#borhan-dag-arrow)"
                    }
                    className={cn(
                      "transition-[stroke,opacity] duration-150",
                      highlighted ? "stroke-primary" : "stroke-border",
                      edgeMuted && "opacity-25"
                    )}
                  />
                );
              })}

              {graph.nodes.map((node) => {
                const palette = getNodePalette(node);
                const isSelected = effectiveSelectedId === node.id;
                const matchesKind =
                  kindFilter === null || getKindGroup(node.kind) === kindFilter;
                const isDimmed =
                  !matchesKind ||
                  (kindFilter === null &&
                    hasConnectedEdges &&
                    !connectedIds.has(node.id));

                return (
                  <g
                    key={node.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.kind} ${node.name}`}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => {
                      if (!dragRef.current.moved) {
                        setSelectedId(node.id);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedId(node.id);
                      }
                    }}
                    className={cn(
                      "cursor-pointer outline-none transition-opacity duration-150 focus-visible:opacity-100",
                      isDimmed && "opacity-35 hover:opacity-100"
                    )}
                  >
                    <rect
                      width={NODE_W}
                      height={NODE_H}
                      rx={12}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                      className={cn(
                        palette.surfaceClass,
                        isSelected ? "stroke-primary" : palette.strokeClass
                      )}
                    />
                    <circle
                      cx={NODE_W - 14}
                      cy={15}
                      r={4}
                      className={node.hasSorry ? "fill-hint" : "fill-success"}
                    />
                    <text
                      x={12}
                      y={19}
                      className="fill-muted-foreground font-mono text-[10px] font-semibold"
                    >
                      {node.kind}
                    </text>
                    <text
                      x={12}
                      y={40}
                      className="fill-foreground font-mono text-[12px] font-bold"
                    >
                      {node.name.length > 20
                        ? `${node.name.slice(0, 18)}…`
                        : node.name}
                    </text>
                    <text
                      x={12}
                      y={54}
                      className="fill-muted-foreground font-mono text-[9.5px]"
                    >
                      {node.fileName}:{node.localLine}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Floating bottom-end zoom & fit controls */}
          <div
            data-graph-controls="true"
            dir="rtl"
            className="absolute end-3 bottom-3 flex items-center gap-1 rounded-xl border border-border bg-card/95 p-1 backdrop-blur-sm"
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => handleZoomButton(1 / 1.2)}
              aria-label={PROJECTS_COPY.graph.zoomOutAria}
              className="size-8"
            >
              <ZoomOut aria-hidden="true" strokeWidth={1.9} className="size-4" />
            </Button>
            <span className="min-w-[44px] text-center text-xs font-semibold text-foreground tabular-nums">
              {toPersianDigits(Math.round(zoom * 100))}٪
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => handleZoomButton(1.2)}
              aria-label={PROJECTS_COPY.graph.zoomInAria}
              className="size-8"
            >
              <ZoomIn aria-hidden="true" strokeWidth={1.9} className="size-4" />
            </Button>
            <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleFitView}
              aria-label={PROJECTS_COPY.graph.fitViewAria}
              title={PROJECTS_COPY.graph.fitViewAria}
              className="size-8"
            >
              <Maximize2 aria-hidden="true" strokeWidth={1.9} className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => {
                setZoom(1);
                setPan({ x: 24, y: 24 });
              }}
              aria-label={PROJECTS_COPY.graph.resetZoomAria}
              title={PROJECTS_COPY.graph.resetZoomAria}
              className="size-8"
            >
              <RotateCcw aria-hidden="true" strokeWidth={1.9} className="size-3.5" />
            </Button>
          </div>

          {/* Subtle bottom-start interaction hint */}
          <div
            data-graph-controls="true"
            dir="rtl"
            className="pointer-events-none absolute start-3 bottom-3 hidden rounded-lg border border-border/70 bg-card/85 px-2.5 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur-sm sm:block"
          >
            {PROJECTS_COPY.graph.interactionHint}
          </div>
        </div>

        {/* Focused Node Inspector (legend moved to unified top bar!) */}
        <aside className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
          {selectedNode ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-1">
                  <span
                    dir="ltr"
                    className={cn(
                      "w-fit rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold",
                      getNodePalette(selectedNode).badgeClass
                    )}
                  >
                    {selectedNode.kind}
                  </span>
                  <h3
                    dir="ltr"
                    className="truncate text-left font-mono text-sm font-bold text-foreground"
                  >
                    {selectedNode.name}
                  </h3>
                </div>

                {selectedNode.hasSorry ? (
                  <AlertCircle
                    aria-hidden="true"
                    strokeWidth={2}
                    className="size-4 shrink-0 text-hint"
                  />
                ) : (
                  <CheckCircle2
                    aria-hidden="true"
                    strokeWidth={2}
                    className="size-4 shrink-0 text-success"
                  />
                )}
              </div>

              <div
                dir="ltr"
                className="overflow-x-auto rounded-xl border border-border bg-surface-code px-3 py-2 text-left font-mono text-[11.5px] leading-5 text-foreground"
              >
                {selectedNode.signature}
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span dir="ltr" className="font-mono">
                  {selectedNode.fileName}
                </span>
                <span>خط {toPersianDigits(selectedNode.localLine)}</span>
              </div>

              <div className="flex flex-col gap-1.5 border-t border-border pt-3 text-xs">
                <span className="font-bold text-muted-foreground">
                  {PROJECTS_COPY.graph.dependenciesLabel}:
                </span>
                {selectedNode.dependencies.length === 0 ? (
                  <span className="text-muted-foreground">
                    {PROJECTS_COPY.graph.noneLabel}
                  </span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {selectedNode.dependencies.map((depId) => {
                      const dep = nodeById.get(depId);
                      if (!dep) return null;
                      return (
                        <button
                          key={depId}
                          type="button"
                          dir="ltr"
                          onClick={() => setSelectedId(depId)}
                          className="rounded-md bg-secondary px-2 py-0.5 font-mono text-[11px] font-medium text-foreground hover:bg-muted"
                        >
                          {dep.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5 text-xs">
                <span className="font-bold text-muted-foreground">
                  {PROJECTS_COPY.graph.dependentsLabel}:
                </span>
                {selectedNode.dependents.length === 0 ? (
                  <span className="text-muted-foreground">
                    {PROJECTS_COPY.graph.noneLabel}
                  </span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {selectedNode.dependents.map((depId) => {
                      const dep = nodeById.get(depId);
                      if (!dep) return null;
                      return (
                        <button
                          key={depId}
                          type="button"
                          dir="ltr"
                          onClick={() => setSelectedId(depId)}
                          className="rounded-md bg-secondary px-2 py-0.5 font-mono text-[11px] font-medium text-foreground hover:bg-muted"
                        >
                          {dep.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <Button
                type="button"
                size="sm"
                onClick={() => onJumpToNode(selectedNode)}
                className="mt-1 min-h-[40px] w-full"
              >
                <Code2 aria-hidden="true" strokeWidth={2} data-icon="inline-start" />
                <span>{PROJECTS_COPY.graph.viewInCode}</span>
              </Button>
            </>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
