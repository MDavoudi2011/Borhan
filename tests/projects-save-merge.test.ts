import test from "node:test";
import assert from "node:assert/strict";
import { mergeDraftFilesAfterSave } from "../src/lib/projects/save-merge";
import type { ProjectFileDraft } from "../src/lib/projects/types";

const file = (
  id: string,
  name: string,
  content: string,
  order_index = 0
): ProjectFileDraft => ({ id, name, content, order_index });

test("clean save adopts server-synced files", () => {
  const submitted = [file("temp-1", "Main.lean", "a")];
  const synced = [file("real-1", "Main.lean", "a")];
  assert.deepEqual(mergeDraftFilesAfterSave(submitted, submitted, synced), synced);
});

test("edits typed during save are preserved and temp ids are mapped", () => {
  const submitted = [file("temp-1", "Main.lean", "before")];
  const synced = [file("real-1", "Main.lean", "before")];
  const current = [file("temp-1", "Main.lean", "typed during save")];

  const merged = mergeDraftFilesAfterSave(current, submitted, synced);
  assert.deepEqual(merged, [
    file("real-1", "Main.lean", "typed during save"),
  ]);
});

test("files added or deleted during save are preserved", () => {
  const submitted = [file("id-1", "Main.lean", "a")];
  const synced = [file("id-1", "Main.lean", "a")];
  const current = [file("temp-2", "New.lean", "b", 0)];

  assert.deepEqual(mergeDraftFilesAfterSave(current, submitted, synced), current);
});
