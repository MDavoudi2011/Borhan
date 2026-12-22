import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

function read(relativePath: string): string {
  return readFileSync(path.resolve(process.cwd(), relativePath), "utf8");
}

describe("practice workspace reset on identity change", () => {
  it("keys loaders on slug and workspaces on entity id", () => {
    const page = read("src/app/practice/[slug]/page.tsx");
    const loader = read("src/components/practice/exercise-loader.tsx");
    const dailyLoader = read("src/components/practice/daily-challenge-loader.tsx");
    assert.match(page, /<ExerciseLoader key=\{slug\} slug=\{slug\} \/>/);
    assert.match(loader, /<CodeWorkspace\s+key=\{exercise\.id\}/);
    assert.match(dailyLoader, /<CodeWorkspace\s+key=\{challenge\.id\}/);
  });
});
