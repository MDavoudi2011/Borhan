import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { collectContentErrors } from "../scripts/verify-content";

describe("content verification", () => {
  it("seeded lessons, alpha renaming checks and practice exercises have no errors", () => {
    const originalLog = console.log;
    console.log = () => {};
    try {
      assert.deepEqual(collectContentErrors(), []);
    } finally {
      console.log = originalLog;
    }
  });
});
