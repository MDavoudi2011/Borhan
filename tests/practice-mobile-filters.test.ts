import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

function read(relativePath: string): string {
  return readFileSync(path.resolve(process.cwd(), relativePath), "utf8");
}

describe("practice hub mobile filters", () => {
  it("exposes status filter, active chips and random picker below lg", () => {
    const bank = read("src/components/practice/exercise-bank.tsx");
    const sidebar = read(
      "src/components/practice/practice-filter-sidebar.tsx"
    );

    assert.match(bank, /<PracticeMobileFilters/);
    assert.match(bank, /aria-label=\{PRACTICE_COPY\.bank\.searchPlaceholder\}/);
    assert.doesNotMatch(bank, /className="hidden shrink-0 px-4 lg:inline-flex"/);
    assert.match(bank, /className="shrink-0 px-3 lg:px-4"/);
    assert.match(sidebar, /export function PracticeMobileFilters/);
    assert.match(sidebar, /lg:hidden/);
    assert.match(sidebar, /PRACTICE_COPY\.bank\.statusTitle/);
    assert.match(sidebar, /PRACTICE_COPY\.bank\.activeFiltersTitle/);
    assert.match(sidebar, /<PracticeActiveFilters/);
  });
});
