import { stripLeanCommentsPreservingLines } from "@/lib/lean/signature-guard";
import { sortProjectFilesForBundle } from "@/lib/projects/lean-bundler";
import type {
  ProofBlueprintGraph,
  ProofDeclarationKind,
  ProofDeclarationNode,
  ProofDependencyEdge,
} from "@/lib/projects/types";

export interface AnalyzableProjectFile {
  readonly id: string;
  readonly name: string;
  readonly content: string;
  readonly order_index: number;
}

interface RawDeclaration {
  readonly id: string;
  readonly name: string;
  readonly kind: ProofDeclarationKind;
  readonly signature: string;
  readonly fileId: string;
  readonly fileName: string;
  readonly localLine: number;
  readonly bodyStripped: string;
  readonly hasSorry: boolean;
}

const DECL_START_RE =
  /^(theorem|lemma|def|inductive|structure|example)(?:\s+([A-Za-z_][A-Za-z0-9_']*))?/;

const SORRY_RE = /\bsorry\b|\badmit\b/;

const NODE_W = 188;
const NODE_H = 62;
const COL_GAP = 42;
const ROW_GAP = 64;
const PAD_X = 48;
const PAD_Y = 40;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildSignaturePreview(lines: readonly string[], startIdx: number): string {
  const first = (lines[startIdx] ?? "").trim();
  const next = lines[startIdx + 1]?.trim() ?? "";
  let combined = first;
  if (
    next &&
    !first.includes(":= by") &&
    !first.includes(":=") &&
    !first.includes("where")
  ) {
    combined = `${first} ${next}`;
  }
  const withoutBody = combined.split(":=")[0]?.trim() ?? combined;
  const collapsed = withoutBody.replace(/\s+/g, " ");
  if (collapsed.length <= 68) return collapsed;
  return `${collapsed.slice(0, 65)}...`;
}

function extractDeclarationsFromFile(
  file: AnalyzableProjectFile,
  exampleCounter: { value: number }
): RawDeclaration[] {
  const rawLines = file.content.replace(/\r\n/g, "\n").split("\n");
  const strippedLines = stripLeanCommentsPreservingLines(file.content).split(
    "\n"
  );

  const starts: { lineIdx: number; kind: ProofDeclarationKind; name: string }[] =
    [];

  for (let i = 0; i < strippedLines.length; i++) {
    const line = strippedLines[i] ?? "";
    const match = DECL_START_RE.exec(line);
    if (!match) continue;
    const kind = match[1] as ProofDeclarationKind;
    const rawName = match[2];
    const name =
      kind === "example"
        ? `example_${++exampleCounter.value}`
        : rawName || `${kind}_${i + 1}`;

    starts.push({ lineIdx: i, kind, name });
  }

  return starts.map((decl, idx) => {
    const endIdx = starts[idx + 1]?.lineIdx ?? strippedLines.length;
    const bodyStripped = strippedLines.slice(decl.lineIdx, endIdx).join("\n");
    const signature = buildSignaturePreview(rawLines, decl.lineIdx);
    const id = `${file.name}:${decl.lineIdx + 1}:${decl.name}`;

    return {
      id,
      name: decl.name,
      kind: decl.kind,
      signature,
      fileId: file.id,
      fileName: file.name,
      localLine: decl.lineIdx + 1,
      bodyStripped,
      hasSorry: SORRY_RE.test(bodyStripped),
    };
  });
}

function computeTopologicalDepths(
  nodes: readonly RawDeclaration[],
  depsById: ReadonlyMap<string, readonly string[]>
): Map<string, number> {
  const nodeIds = new Set(nodes.map((n) => n.id));
  const inDegree = new Map<string, number>();
  const childrenById = new Map<string, string[]>();

  for (const node of nodes) {
    inDegree.set(node.id, 0);
    childrenById.set(node.id, []);
  }

  for (const [toId, deps] of depsById) {
    for (const fromId of deps) {
      if (!nodeIds.has(fromId) || fromId === toId) continue;
      inDegree.set(toId, (inDegree.get(toId) ?? 0) + 1);
      childrenById.get(fromId)?.push(toId);
    }
  }

  const depths = new Map<string, number>();
  const queue: string[] = [];

  for (const node of nodes) {
    if ((inDegree.get(node.id) ?? 0) === 0) {
      depths.set(node.id, 0);
      queue.push(node.id);
    }
  }

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentDepth = depths.get(current) ?? 0;
    for (const childId of childrenById.get(current) ?? []) {
      const nextDepth = Math.max(depths.get(childId) ?? 0, currentDepth + 1);
      depths.set(childId, nextDepth);
      const remaining = (inDegree.get(childId) ?? 1) - 1;
      inDegree.set(childId, remaining);
      if (remaining === 0) {
        queue.push(childId);
      }
    }
  }

  for (const node of nodes) {
    if (!depths.has(node.id)) {
      depths.set(node.id, 0);
    }
  }

  return depths;
}

export function analyzeProjectProofs(
  files: readonly AnalyzableProjectFile[]
): ProofBlueprintGraph {
  const sorted = sortProjectFilesForBundle(files);
  const exampleCounter = { value: 0 };
  const rawDeclarations: RawDeclaration[] = [];

  for (const file of sorted) {
    rawDeclarations.push(...extractDeclarationsFromFile(file, exampleCounter));
  }

  const nameToId = new Map<string, string>();
  for (const decl of rawDeclarations) {
    if (decl.kind !== "example" && !nameToId.has(decl.name)) {
      nameToId.set(decl.name, decl.id);
    }
  }

  const regexByName = new Map<string, RegExp>();
  for (const name of nameToId.keys()) {
    regexByName.set(
      name,
      new RegExp(`(?<![A-Za-z0-9_'])${escapeRegExp(name)}(?![A-Za-z0-9_'])`)
    );
  }

  const depsById = new Map<string, string[]>();
  const dependentsById = new Map<string, string[]>();
  const edges: ProofDependencyEdge[] = [];

  for (const decl of rawDeclarations) {
    depsById.set(decl.id, []);
    dependentsById.set(decl.id, []);
  }

  for (const decl of rawDeclarations) {
    const bodyAfterHeader = decl.bodyStripped.replace(
      new RegExp(`^(?:theorem|lemma|def|inductive|structure|example)\\s+${escapeRegExp(decl.name)}\\b`),
      ""
    );
    const deps: string[] = [];

    for (const [candidateName, candidateId] of nameToId) {
      if (candidateId === decl.id) continue;
      const re = regexByName.get(candidateName);
      if (re && re.test(bodyAfterHeader)) {
        deps.push(candidateId);
        edges.push({ fromId: candidateId, toId: decl.id });
        dependentsById.get(candidateId)?.push(decl.id);
      }
    }

    depsById.set(decl.id, deps);
  }

  const depths = computeTopologicalDepths(rawDeclarations, depsById);
  const layers = new Map<number, RawDeclaration[]>();
  let maxDepth = 0;

  for (const decl of rawDeclarations) {
    const d = depths.get(decl.id) ?? 0;
    if (d > maxDepth) maxDepth = d;
    const list = layers.get(d) ?? [];
    list.push(decl);
    layers.set(d, list);
  }

  let maxCols = 1;
  for (const layer of layers.values()) {
    if (layer.length > maxCols) maxCols = layer.length;
  }

  const width = Math.max(
    420,
    PAD_X * 2 + maxCols * NODE_W + Math.max(0, maxCols - 1) * COL_GAP
  );
  const numLayers = rawDeclarations.length > 0 ? maxDepth + 1 : 1;
  const height = Math.max(
    260,
    PAD_Y * 2 + numLayers * NODE_H + Math.max(0, numLayers - 1) * ROW_GAP
  );

  const posById = new Map<string, { x: number; y: number }>();
  for (let d = 0; d <= maxDepth; d++) {
    const layer = layers.get(d) ?? [];
    const layerWidth =
      layer.length * NODE_W + Math.max(0, layer.length - 1) * COL_GAP;
    const startX = (width - layerWidth) / 2;
    const y = PAD_Y + d * (NODE_H + ROW_GAP);

    layer.forEach((decl, colIdx) => {
      posById.set(decl.id, {
        x: Math.round(startX + colIdx * (NODE_W + COL_GAP)),
        y: Math.round(y),
      });
    });
  }

  let theorems = 0;
  let lemmas = 0;
  let defs = 0;
  let withSorry = 0;

  const nodes: ProofDeclarationNode[] = rawDeclarations.map((decl) => {
    if (decl.kind === "theorem" || decl.kind === "example") theorems++;
    else if (decl.kind === "lemma") lemmas++;
    else defs++;
    if (decl.hasSorry) withSorry++;

    const pos = posById.get(decl.id) ?? { x: PAD_X, y: PAD_Y };
    return {
      id: decl.id,
      name: decl.name,
      kind: decl.kind,
      signature: decl.signature,
      fileId: decl.fileId,
      fileName: decl.fileName,
      localLine: decl.localLine,
      hasSorry: decl.hasSorry,
      dependencies: depsById.get(decl.id) ?? [],
      dependents: dependentsById.get(decl.id) ?? [],
      depth: depths.get(decl.id) ?? 0,
      x: pos.x,
      y: pos.y,
    };
  });

  return {
    nodes,
    edges,
    width,
    height,
    summary: {
      total: nodes.length,
      theorems,
      lemmas,
      defs,
      withSorry,
    },
  };
}
