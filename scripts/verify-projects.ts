import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { PROJECT_TEMPLATES } from "@/data/projects";
import { validateLeanSubmission } from "@/lib/lean/signature-guard";
import { verifyHybrid } from "@/lib/lean/verify-hybrid";
import {
  bundleProjectFiles,
  mapDiagnosticLineToFile,
} from "@/lib/projects/lean-bundler";
import { analyzeProjectProofs } from "@/lib/projects/proof-analyzer";
import {
  generateProjectSlug,
  hasDuplicateFileNames,
  projectFileNameSchema,
} from "@/lib/projects/schemas";

function loadEnvLocalQuietly(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    if (process.env[key] !== undefined) continue;
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    process.env[key] = val;
  }
}

function testBundlerAndLineMapping(): void {
  const files = [
    {
      id: "main",
      name: "Main.lean",
      order_index: 0,
      content: "theorem second : helper = 1 := by\n  rfl\n\ntheorem third : 2 = 2 := by\n  rfl",
    },
    {
      id: "defs",
      name: "Defs.lean",
      order_index: 0,
      content: "def helper : Nat := 1\n\ntheorem first : helper = 1 := by\n  rfl",
    },
  ];

  const { bundledCode, fileLineRanges } = bundleProjectFiles(files);
  assert.equal(fileLineRanges.length, 2);
  assert.equal(fileLineRanges[0].fileName, "Defs.lean");
  assert.equal(fileLineRanges[1].fileName, "Main.lean");

  const lines = bundledCode.split("\n");
  assert.equal(lines[fileLineRanges[0].headerLine - 1], "-- [borhan-file: Defs.lean]");
  assert.equal(lines[fileLineRanges[1].headerLine - 1], "-- [borhan-file: Main.lean]");

  const mDefs = mapDiagnosticLineToFile(fileLineRanges[0].startLine + 2, fileLineRanges);
  assert.equal(mDefs.fileName, "Defs.lean");
  assert.equal(mDefs.localLine, 3);

  const mMain = mapDiagnosticLineToFile(fileLineRanges[1].startLine + 3, fileLineRanges);
  assert.equal(mMain.fileName, "Main.lean");
  assert.equal(mMain.localLine, 4);

  const mHeader = mapDiagnosticLineToFile(fileLineRanges[1].headerLine, fileLineRanges);
  assert.equal(mHeader.fileName, "Main.lean");
  assert.equal(mHeader.localLine, 1);

  const mPastEof = mapDiagnosticLineToFile(999, fileLineRanges);
  assert.equal(mPastEof.fileName, "Main.lean");
  assert.equal(mPastEof.localLine, 5);

  console.log("PASS [lean-bundler] ordering, header line offsets, and diagnostic mapping");
}

function testProofAnalyzerAndSchemas(): void {
  assert.equal(projectFileNameSchema.safeParse("Main.lean").success, true);
  assert.equal(projectFileNameSchema.safeParse("bad space.lean").success, false);
  assert.equal(projectFileNameSchema.safeParse("script.ts").success, false);
  assert.equal(
    hasDuplicateFileNames([{ name: "Main.lean" }, { name: "main.lean" }]),
    true
  );
  assert.match(generateProjectSlug("اثبات نظریه اعداد"), /^[a-z0-9][a-z0-9-]+[a-z0-9]$/);

  const files = [
    {
      id: "f1",
      name: "Defs.lean",
      order_index: 0,
      content: `inductive MyNat : Type where
  | z : MyNat

def baseVal : Nat := 2

structure Pair where
  a : Nat`,
    },
    {
      id: "f2",
      name: "Main.lean",
      order_index: 1,
      content: `lemma base_eq : baseVal = 2 := by
  rfl

theorem pending_thm : baseVal = 2 := by
  -- sorry inside comment should be ignored
  exact base_eq

theorem todo_thm : baseVal + 1 = 3 := by
  sorry

example : 1 = 1 := by
  rfl`,
    },
  ];

  const graph = analyzeProjectProofs(files);
  assert.equal(graph.nodes.length, 7);
  assert.equal(graph.summary.defs, 3);
  assert.equal(graph.summary.lemmas, 1);
  assert.equal(graph.summary.theorems, 3);
  assert.equal(graph.summary.withSorry, 1);

  const todoNode = graph.nodes.find((n) => n.name === "todo_thm");
  const pendingNode = graph.nodes.find((n) => n.name === "pending_thm");
  assert.equal(todoNode?.hasSorry, true);
  assert.equal(pendingNode?.hasSorry, false);
  assert.ok(graph.edges.length >= 3);
  assert.ok(graph.width >= 420 && graph.height >= 260);
  for (const node of graph.nodes) {
    assert.ok(Number.isFinite(node.x) && Number.isFinite(node.y));
  }

  console.log("PASS [proof-analyzer] declarations, comment-safe sorry detection, DAG edges & layout");
}

function unescapeSqlE(raw: string): string {
  return raw
    .replace(/\\n/g, "\n")
    .replace(/\\t/g, "\t")
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, "\\");
}

function extractSeededProjectsFromMigration(): {
  projectId: string;
  files: { id: string; name: string; content: string; order_index: number }[];
}[] {
  const sql = readFileSync(
    path.resolve(
      process.cwd(),
      "supabase/migrations/20261221200000_projects_workspace.sql"
    ),
    "utf8"
  );

  const byProject = new Map<
    string,
    { id: string; name: string; content: string; order_index: number }[]
  >();

  const regex =
    /\(\s*'([0-9a-f-]+)',\s*'(22222222-2222-4222-8222-22222222220[1-3])',\s*'([^']+\.lean)',\s*E'((?:\\.|[^'])*)',\s*(\d+)\s*\)/g;

  for (const match of sql.matchAll(regex)) {
    const list = byProject.get(match[2]) ?? [];
    list.push({
      id: match[1],
      name: match[3],
      content: unescapeSqlE(match[4]),
      order_index: Number(match[5]),
    });
    byProject.set(match[2], list);
  }

  return [...byProject.entries()].map(([projectId, files]) => ({
    projectId,
    files,
  }));
}

async function testTemplatesAndSeededProjects(): Promise<boolean> {
  for (const tpl of PROJECT_TEMPLATES) {
    const draftFiles = tpl.files.map((f, idx) => ({
      id: `${tpl.id}-${idx}`,
      name: f.name,
      content: f.content,
      order_index: f.order_index,
    }));
    const { bundledCode } = bundleProjectFiles(draftFiles);
    const guard = validateLeanSubmission(bundledCode, "community");
    assert.equal(guard.ok, true, `Template ${tpl.id} failed guard: ${!guard.ok ? guard.messageFa : ""}`);

    const graph = analyzeProjectProofs(draftFiles);
    assert.ok(graph.nodes.length >= 1, `Template ${tpl.id} should have >= 1 declaration`);
  }
  console.log(`PASS [templates] all ${PROJECT_TEMPLATES.length} starter templates pass guard & proof graph`);

  const seeded = extractSeededProjectsFromMigration();
  assert.equal(seeded.length, 3, `Expected 3 seeded projects, found ${seeded.length}`);

  const hasRunnerCreds = Boolean(
    process.env.LEAN_RUNNER_URL?.trim() && process.env.LEAN_RUNNER_SECRET?.trim()
  );

  for (const proj of seeded) {
    const { bundledCode } = bundleProjectFiles(proj.files);
    const guard = validateLeanSubmission(bundledCode, "community");
    assert.equal(guard.ok, true, `Seeded ${proj.projectId} failed guard: ${!guard.ok ? guard.messageFa : ""}`);

    const graph = analyzeProjectProofs(proj.files);
    assert.ok(graph.nodes.length >= 4, `Seeded ${proj.projectId} should have >= 4 nodes`);
    assert.ok(graph.edges.length >= 2, `Seeded ${proj.projectId} should have >= 2 edges`);
    assert.equal(graph.summary.withSorry, 0, `Seeded ${proj.projectId} must have zero sorry`);

    if (hasRunnerCreds) {
      const check = await verifyHybrid(bundledCode, {
        mode: "community",
        timeoutMs: 45_000,
      });
      assert.equal(check.engine, "lean4-kernel", `Seeded ${proj.projectId} expected real kernel`);
      assert.equal(
        check.ok && check.accomplished,
        true,
        `Seeded ${proj.projectId} failed Lean 4 kernel: ${check.error?.messageFa ?? "unsolved goals"}`
      );
      console.log(
        `PASS [seeded-kernel] ${proj.projectId} (${graph.nodes.length} nodes, ${graph.edges.length} edges)`
      );
    } else {
      console.log(
        `PASS [seeded-static] ${proj.projectId} (${graph.nodes.length} nodes, ${graph.edges.length} edges)`
      );
    }
  }

  if (!hasRunnerCreds) {
    console.log(
      "SKIP [seeded-kernel] LEAN_RUNNER_URL / LEAN_RUNNER_SECRET not set locally; skipped live kernel verification of seeded bundles"
    );
  }

  return hasRunnerCreds;
}

async function main(): Promise<void> {
  loadEnvLocalQuietly();
  testBundlerAndLineMapping();
  testProofAnalyzerAndSchemas();
  const liveKernelRan = await testTemplatesAndSeededProjects();
  console.log(
    liveKernelRan
      ? "\nALL PHASE 14 PROJECT ENGINE VERIFICATION CHECKS PASSED!"
      : "\nALL PHASE 14 STATIC PROJECT ENGINE CHECKS PASSED (live kernel checks skipped)!"
  );
}

void main();
