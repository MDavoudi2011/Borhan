import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_PROJECT_SEARCH_LENGTH,
  sanitizeProjectSearch,
} from "../src/lib/projects/search-query";

test("strips PostgREST filter syntax characters from project search", () => {
  assert.equal(sanitizeProjectSearch(")(a:b,\\%_"), "a b");
  assert.equal(sanitizeProjectSearch("  logic   proof  "), "logic proof");
  assert.equal(sanitizeProjectSearch("قضیه اصلی"), "قضیه اصلی");
});

test("caps search length", () => {
  const long = "a".repeat(MAX_PROJECT_SEARCH_LENGTH + 20);
  assert.equal(sanitizeProjectSearch(long).length, MAX_PROJECT_SEARCH_LENGTH);
});
