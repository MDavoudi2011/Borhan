import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { resolveCompletionIds } from "@/engine/practice-completions";

describe("practice completion query failures", () => {
  it("uses fresh ids on success, cached ids on failure, and errors without cache", () => {
    assert.deepEqual(
      resolveCompletionIds({
        succeeded: true,
        queriedIds: ["a"],
        hasCachedValue: true,
        cachedIds: ["old"],
      }),
      { ok: true, ids: ["a"] }
    );
    assert.deepEqual(
      resolveCompletionIds({
        succeeded: false,
        queriedIds: [],
        hasCachedValue: true,
        cachedIds: ["kept"],
      }),
      { ok: true, ids: ["kept"] }
    );
    assert.deepEqual(
      resolveCompletionIds({
        succeeded: false,
        queriedIds: [],
        hasCachedValue: true,
        cachedIds: [],
      }),
      { ok: true, ids: [] }
    );
    assert.deepEqual(
      resolveCompletionIds({
        succeeded: false,
        queriedIds: [],
        hasCachedValue: false,
        cachedIds: [],
      }),
      { ok: false }
    );
  });

  it("checks both completion query errors and avoids caching empty results", () => {
    const source = readFileSync(
      path.resolve(process.cwd(), "src/components/practice/practice-hub.tsx"),
      "utf8"
    );
    assert.match(source, /if \(dailyCompRes\.error\)/);
    assert.match(source, /if \(exCompRes\.error\)/);
    assert.match(source, /resolveCompletionIds\(/);
    assert.match(source, /if \(!dailyCompletion\.ok \|\| !exerciseCompletion\.ok\)/);
  });
});
