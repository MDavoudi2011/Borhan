import { readdirSync, existsSync } from "node:fs";
import { join, resolve, relative } from "node:path";
import { spawnSync } from "node:child_process";

function collect(dir, out) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) collect(full, out);
    else if (/\.test\.tsx?$/.test(entry.name)) out.push(full);
  }
}

const root = resolve(process.cwd());
const testsDir = join(root, "tests");
const files = [];
collect(testsDir, files);
files.sort();
if (files.length === 0) {
  console.error("No test files found under tests/");
  process.exit(1);
}
const tsxCli = join(root, "node_modules", "tsx", "dist", "cli.mjs");
const args = [tsxCli, "--test", ...files.map((f) => relative(root, f))];
const result = spawnSync(process.execPath, args, { stdio: "inherit", cwd: root });
if (result.error) {
  console.error(result.error);
  process.exit(1);
}
process.exit(result.status ?? 1);
