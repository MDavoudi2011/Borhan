import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

function read(relativePath: string): string {
  return readFileSync(path.resolve(process.cwd(), relativePath), "utf8");
}

describe("curriculum reads stay inside Suspense boundaries", () => {
  it("wraps the landing curriculum preview in Suspense", () => {
    const page = read("src/app/(marketing)/page.tsx");
    assert.match(page, /import \{ Suspense \} from "react";/);
    assert.match(
      page,
      /<Suspense fallback=\{<CurriculumPreviewFallback \/>\}>\s*<CurriculumPreviewSection \/>\s*<\/Suspense>/
    );
  });

  it("wraps the onboarding curriculum loader in Suspense", () => {
    const page = read("src/app/onboarding/page.tsx");
    assert.match(page, /import \{ Suspense \} from "react";/);
    assert.match(
      page,
      /<Suspense fallback=\{<OnboardingFallback \/>\}>\s*<OnboardingContent \/>\s*<\/Suspense>/
    );
  });
});
