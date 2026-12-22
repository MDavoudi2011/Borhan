import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";

function readSource(relativePath: string): string {
  return readFileSync(path.resolve(process.cwd(), relativePath), "utf8");
}

const projectsRoute = readSource("src/app/api/projects/route.ts");
const userRoute = readSource("src/app/api/users/[id]/route.ts");

for (const [name, source] of [
  ["GET /api/projects", projectsRoute],
  ["GET /api/users/[id]", userRoute],
] as const) {
  assert.equal(
    /\.from\("project_files"\)\s*\.select\(/.test(source),
    false,
    `${name} must not query project_files for list counts`
  );
  assert.equal(
    source.includes("id, project_id, name, content, order_index"),
    false,
    `${name} must not select project file contents`
  );
  assert.equal(
    source.includes("analyzeProjectProofs"),
    false,
    `${name} must not regex-parse file contents for list counts`
  );
  assert.match(source, /files_count:\s*row\.files_count/);
  assert.match(source, /declarations_count:\s*row\.declarations_count/);
  assert.match(source, /\bfiles_count\b[^"]*declarations_count|declarations_count\b[^"]*files_count/);
}

console.log("PASS [project-list-counts] list routes use stored metadata counts only");
