import fs from "node:fs";
import path from "node:path";

/**
 * Chunk guard: KaTeX must stay in a lazy chunk and must not be part of the
 * initial scripts of math-free list pages. Run after `next build`.
 */
const chunksDir = path.join(".next", "static", "chunks");
const katexChunks = fs
  .readdirSync(chunksDir)
  .filter((file) => {
    if (!file.endsWith(".js")) return false;
    return fs.readFileSync(path.join(chunksDir, file), "utf8").includes("KaTeX");
  });

if (katexChunks.length === 0) {
  console.error("No KaTeX chunk found in .next/static/chunks; run a production build first.");
  process.exit(1);
}

const pages = [
  "index.html",
  "projects.html",
  "community.html",
  "learn.html",
  "leaderboard.html",
  "profile.html",
];
let failed = false;

for (const page of pages) {
  const file = path.join(".next", "server", "app", page);
  if (!fs.existsSync(file)) {
    console.error("Missing prerendered HTML: " + file);
    failed = true;
    continue;
  }
  const html = fs.readFileSync(file, "utf8");
  const scripts = [...html.matchAll(/src="([^"]+\.js)"/g)].map((m) =>
    path.basename(m[1])
  );
  const leaked = scripts.filter((script) => katexChunks.includes(script));
  if (leaked.length > 0) {
    console.error(page + " references KaTeX chunk(s) in initial scripts: " + leaked.join(", "));
    failed = true;
  }
}

if (failed) process.exit(1);
console.log(
  "PASS [chunks] KaTeX chunk (" + katexChunks.join(", ") + ") is not referenced by initial scripts of math-free list pages."
);
