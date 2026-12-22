import assert from "node:assert/strict";
import {
  PROJECT_COMMENTS_PAGE_SIZE,
  computeProjectCommentsNextCursor,
  normalizeProjectCommentsLimit,
  parseProjectCommentsCursor,
  shiftProjectCommentsCursor,
} from "@/lib/projects/comments-pagination";

assert.equal(parseProjectCommentsCursor(null), 0);
assert.equal(parseProjectCommentsCursor(""), 0);
assert.equal(parseProjectCommentsCursor("20"), 20);
assert.equal(parseProjectCommentsCursor("-1"), null);
assert.equal(parseProjectCommentsCursor("abc"), null);
assert.equal(parseProjectCommentsCursor("1.5"), null);

assert.equal(normalizeProjectCommentsLimit(null), PROJECT_COMMENTS_PAGE_SIZE);
assert.equal(normalizeProjectCommentsLimit("5"), 5);
assert.equal(normalizeProjectCommentsLimit("500"), 50);
assert.equal(normalizeProjectCommentsLimit("0"), null);
assert.equal(normalizeProjectCommentsLimit("abc"), null);

assert.equal(computeProjectCommentsNextCursor(0, 20, 45), "20");
assert.equal(computeProjectCommentsNextCursor(40, 5, 45), null);
assert.equal(computeProjectCommentsNextCursor(0, 0, 0), null);
assert.equal(computeProjectCommentsNextCursor(0, 20, 20), null);

assert.equal(shiftProjectCommentsCursor(null, 1), null);
assert.equal(shiftProjectCommentsCursor("20", 1), "21");
assert.equal(shiftProjectCommentsCursor("20", -1), "19");
assert.equal(shiftProjectCommentsCursor("0", -1), "0");

console.log("PASS [comments-pagination] cursor, limit, next-cursor and shift rules");
