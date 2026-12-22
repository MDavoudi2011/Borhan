import test from "node:test";
import assert from "node:assert/strict";
import { isSameOriginRequest } from "../src/lib/http/same-origin";

test("rejects cross-origin Origin and Referer headers", () => {
  const crossOrigin = new Request("https://app.test/api/projects/1", {
    method: "POST",
    headers: { origin: "https://evil.test" },
  });
  assert.equal(isSameOriginRequest(crossOrigin), false);

  const nullOrigin = new Request("https://app.test/api/projects/1", {
    method: "POST",
    headers: { origin: "null" },
  });
  assert.equal(isSameOriginRequest(nullOrigin), false);

  const crossReferer = new Request("https://app.test/api/projects/1", {
    method: "POST",
    headers: { referer: "https://evil.test/page" },
  });
  assert.equal(isSameOriginRequest(crossReferer), false);

  const badReferer = new Request("https://app.test/api/projects/1", {
    method: "POST",
    headers: { referer: "not-a-url" },
  });
  assert.equal(isSameOriginRequest(badReferer), false);
});

test("accepts same-origin and headerless requests", () => {
  const sameOrigin = new Request("https://app.test/api/projects/1", {
    method: "POST",
    headers: { origin: "https://app.test" },
  });
  assert.equal(isSameOriginRequest(sameOrigin), true);

  const sameReferer = new Request("https://app.test/api/projects/1", {
    method: "POST",
    headers: { referer: "https://app.test/projects" },
  });
  assert.equal(isSameOriginRequest(sameReferer), true);

  const headerless = new Request("https://app.test/api/projects/1", { method: "POST" });
  assert.equal(isSameOriginRequest(headerless), true);
});
