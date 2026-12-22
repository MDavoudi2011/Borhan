import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

function readSource(relativePath: string): string {
  return readFileSync(path.resolve(process.cwd(), relativePath), "utf8");
}

describe("lesson navigation state reset", () => {
  it("remounts the lesson player and proof player when the lesson changes", () => {
    const pageSource = readSource("src/app/learn/[slug]/page.tsx");
    assert.match(pageSource, /<LessonPlayer\s+key=\{result\.data\.lesson\.id\}/);

    const playerSource = readSource(
      "src/app/learn/[slug]/_components/lesson-player.tsx"
    );
    assert.match(playerSource, /<ProofPlayer\s+key=\{effectiveLesson\.id\}/);
  });
});
