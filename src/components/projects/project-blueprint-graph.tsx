"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  GitBranch,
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

export interface ProjectBlueprintGraphProps {
  graph: ProofBlueprintGraph;
  onJumpToNode: (node: ProofDeclarationNode) => void;
}

function getNodePalette(node: ProofDeclarationNode): {
  surfaceClass: string;
  strokeClass: string;
  badgeText: string;
  badgeClass: string;
} {
  if (
    node.kind === "def" ||
    node.kind === "inductive" ||
    node.kind === "structure"
  ) {
    return {
      surfaceClass: "fill-fork-surface",
      strokeClass: node.hasSorry ? "stroke-hint" : "stroke-fork-border",
      badgeText: node.kind,
      badgeClass: "bg-fork-surface text-fork-foreground",
    };
  }
  if (node.kind === "lemma") {
    return {
      surfaceClass: "fill-accent",
      strokeClass: node.hasSorry ? "stroke-hint" : "stroke-accent-border",
      badgeText: "lemma",
      badgeClass: "bg-accent text-accent-foreground",
    };
  }
  return {
    surfaceClass: "fill-card",
    strokeClass: node.hasSorry ? "stroke-hint" : "stroke-primary",
    badgeText: node.kind,
    badgeClass: "bg-primary/12 text-primary",
  };
}

export function ProjectBlueprintGraph({
  graph,
  onJumpToNode,
}: ProjectBlueprintGraphProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    graph.nodes[graph.nodes.length - 1]?.id ?? null
  );
  const [zoom, setZoom] = useState(1);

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

  return (
    <div className="flex flex-col gap-4">
      {/* Stats & Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span>
            {PROJECTS_COPY.graph.statTheorems}:{" "}
            <strong className="font-bold text-foreground">
              {toPersianDigits(graph.summary.theorems)}
            </strong>
          </span>
          <span>
            {PROJECTS_COPY.graph.statLemmas}:{" "}
            <strong className="font-bold text-foreground">
              {toPersianDigits(graph.summary.lemmas)}
            </strong>
          </span>
          <span>
            {PROJECTS_COPY.graph.statDefs}:{" "}
            <strong className="font-bold text-foreground">
              {toPersianDigits(graph.summary.defs)}
            </strong>
          </span>
          <span>
            {PROJECTS_COPY.graph.statEdges}:{" "}
            <strong className="font-bold text-foreground">
              {toPersianDigits(graph.edges.length)}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
            aria-label={PROJECTS_COPY.graph.zoomOutAria}
            className="size-9"
          >
            <ZoomOut aria-hidden="true" strokeWidth={1.9} className="size-4" />
          </Button>
          <span className="min-w-[44px] text-center text-xs font-semibold text-foreground">
            {toPersianDigits(Math.round(zoom * 100))}٪
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
            aria-label={PROJECTS_COPY.graph.zoomInAria}
            className="size-9"
          >
            <ZoomIn aria-hidden="true" strokeWidth={1.9} className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setZoom(1)}
            aria-label={PROJECTS_COPY.graph.resetZoomAria}
            className="size-9"
          >
            <RotateCcw aria-hidden="true" strokeWidth={1.9} className="size-4" />
          </Button>
        </div>
      </div>

      {/* Interactive Graph Canvas + Selected Node Inspector */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_288px]">
        <div className="overflow-auto rounded-2xl border border-border bg-background p-4">
          <div
            dir="ltr"
            style={{
              width: Math.round(graph.width * zoom),
              height: Math.round(graph.height * zoom),
            }}
            className="mx-auto"
          >
            <svg
              viewBox={`0 0 ${graph.width} ${graph.height}`}
              className="size-full select-none"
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
                  <path d="M 0 1 L 10 5 L 0 9 z" className="fill-muted-foreground/70" />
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
                    className={
                      highlighted
                        ? "stroke-primary transition-colors"
                        : "stroke-border transition-colors"
                    }
                  />
                );
              })}

              {graph.nodes.map((node) => {
                const palette = getNodePalette(node);
                const isSelected = effectiveSelectedId === node.id;
                const isDimmed = hasConnectedEdges && !connectedIds.has(node.id);

                return (
                  <g
                    key={node.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.kind} ${node.name}`}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => setSelectedId(node.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedId(node.id);
                      }
                    }}
                    className={cn(
                      "cursor-pointer outline-none transition-opacity duration-150 focus-visible:opacity-100",
                      isDimmed && "opacity-45 hover:opacity-100"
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
        </div>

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
                className="mt-1 w-full"
              >
                <Code2 aria-hidden="true" strokeWidth={2} data-icon="inline-start" />
                <span>{PROJECTS_COPY.graph.viewInCode}</span>
              </Button>
            </>
          ) : null}

          <div className="flex flex-wrap gap-x-3 gap-y-1.5 border-t border-border pt-3 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm border border-primary bg-card" />
              {PROJECTS_COPY.graph.legendTheorem}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm border border-accent-border bg-accent" />
              {PROJECTS_COPY.graph.legendLemma}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm border border-fork-border bg-fork-surface" />
              {PROJECTS_COPY.graph.legendDef}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-success" />
              {PROJECTS_COPY.graph.legendVerified}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-hint" />
              {PROJECTS_COPY.graph.legendSorry}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
