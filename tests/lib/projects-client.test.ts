import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  createProject,
  createProjectComment,
  deleteProject,
  deleteProjectComment,
  downloadBundledLeanFile,
  fetchProjectComments,
  fetchProjectDetail,
  fetchProjects,
  forkProject,
  toggleProjectStar,
  updateProject,
  verifyProjectFiles,
} from "@/lib/projects/client";
import { clearAppCachePrefix, getAppCache, setAppCache } from "@/lib/app-cache";
import { setupDom } from "../setup/dom";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  clearAppCachePrefix("projects:");
});

function stubFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push({ url, init });
    return handler(url, init);
  }) as typeof fetch;
  return calls;
}

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("projects client list/detail", () => {
  it("composes list query strings and validates payloads", async () => {
    const calls = stubFetch(() => jsonResponse({ projects: [{ id: "p1" }] }));
    const projects = await fetchProjects({
      scope: "starred",
      tag: "logic",
      search: "  nat  ",
      sort: "stars",
      limit: 10,
      offset: 20,
    });
    assert.deepEqual(projects, [{ id: "p1" }]);
    assert.equal(calls[0].url, "/api/projects?scope=starred&tag=logic&search=nat&sort=stars&limit=10&offset=20");
    assert.equal(calls[0].init?.cache, "no-store");

    const bare = stubFetch(() => jsonResponse({ projects: [] }));
    await fetchProjects({ search: "   " });
    assert.equal(bare[0].url, "/api/projects?");

    stubFetch(() => jsonResponse({ error: "list failed" }, 500));
    await assert.rejects(() => fetchProjects(), /list failed/);
    stubFetch(() => jsonResponse({}, 200));
    await assert.rejects(() => fetchProjects(), /دریافت فهرست پروژه‌ها ناموفق بود/);
    stubFetch(() => new Response("bad", { status: 500 }));
    await assert.rejects(() => fetchProjects(), /دریافت فهرست پروژه‌ها ناموفق بود/);
  });

  it("fetches detail with 404 mapping and defaults", async () => {
    const calls = stubFetch(() =>
      jsonResponse({
        project: { id: "p1" },
        comments: [{ id: "c1" }],
      })
    );
    const detail = await fetchProjectDetail("my slug");
    assert.equal(calls[0].url, "/api/projects/my%20slug");
    assert.equal(detail.project.id, "p1");
    assert.deepEqual(detail.files, []);
    assert.deepEqual(detail.comments, [{ id: "c1" }]);
    assert.equal(detail.comments_next_cursor, null);
    assert.equal(detail.comments_total, 1);
    assert.deepEqual(detail.discussions, []);

    stubFetch(() => jsonResponse({ error: "missing" }, 404));
    await assert.rejects(() => fetchProjectDetail("nope"), /NOT_FOUND/);
    stubFetch(() => jsonResponse({ error: "boom" }, 500));
    await assert.rejects(() => fetchProjectDetail("x"), /boom/);
    stubFetch(() => jsonResponse({}, 200));
    await assert.rejects(() => fetchProjectDetail("x"), /دریافت اطلاعات پروژه ناموفق بود/);
  });

  it("fetches comments pages with optional cursor", async () => {
    const calls = stubFetch(() => jsonResponse({ comments: [{ id: "c1" }], next_cursor: "5", total: 6 }));
    const page = await fetchProjectComments("p-1", "10");
    assert.equal(calls[0].url, "/api/projects/p-1/comments?cursor=10");
    assert.deepEqual(page, { comments: [{ id: "c1" }], next_cursor: "5", total: 6 });

    await fetchProjectComments("p-1");
    assert.equal(calls[1].url, "/api/projects/p-1/comments");

    stubFetch(() => jsonResponse({ comments: [] }));
    const empty = await fetchProjectComments("p-1");
    assert.equal(empty.next_cursor, null);
    assert.equal(empty.total, 0);

    stubFetch(() => jsonResponse({ error: "comments failed" }, 500));
    await assert.rejects(() => fetchProjectComments("p-1"), /comments failed/);
    stubFetch(() => jsonResponse({}, 200));
    await assert.rejects(() => fetchProjectComments("p-1"), /دریافت نظرات ناموفق بود/);
  });
});

describe("projects client mutations", () => {
  it("creates, updates and deletes projects while clearing caches", async () => {
    const createCalls = stubFetch(() => jsonResponse({ project: { id: "p1", slug: "p-1" } }, 201));
    setAppCache("projects:list", 1);
    assert.deepEqual(
      await createProject({ title: "T", summary: "S", visibility: "public", tags: ["logic"], templateId: "empty" }),
      { id: "p1", slug: "p-1" }
    );
    assert.equal(getAppCache("projects:list"), null);
    assert.equal(createCalls[0].url, "/api/projects");
    assert.equal(createCalls[0].init?.method, "POST");

    const updateCalls = stubFetch(() => jsonResponse({ project: { id: "p1" }, files: [{ id: "f1" }] }));
    setAppCache("projects:list", 1);
    const updated = await updateProject("p-1", { title: "T2", files: [{ id: "f1", name: "Main.lean", content: "x", order_index: 0 }] } as never);
    assert.deepEqual(updated, { project: { id: "p1" }, files: [{ id: "f1" }] });
    assert.equal(updateCalls[0].url, "/api/projects/p-1");
    assert.equal(updateCalls[0].init?.method, "PATCH");
    assert.equal(getAppCache("projects:list"), null);

    const deleteCalls = stubFetch(() => new Response(null, { status: 204 }));
    setAppCache("projects:detail", 1);
    await deleteProject("p-1");
    assert.equal(deleteCalls[0].init?.method, "DELETE");
    assert.equal(getAppCache("projects:detail"), null);

    stubFetch(() => jsonResponse({ error: "create failed" }, 400));
    await assert.rejects(() => createProject({ title: "T", summary: "", visibility: "public", tags: [], templateId: "empty" }), /create failed/);
    stubFetch(() => jsonResponse({ error: "update failed" }, 400));
    await assert.rejects(() => updateProject("p-1", {}), /update failed/);
    stubFetch(() => jsonResponse({ error: "delete failed" }, 400));
    await assert.rejects(() => deleteProject("p-1"), /delete failed/);
    stubFetch(() => new Response("bad", { status: 500 }));
    await assert.rejects(() => deleteProject("p-1"), /حذف پروژه ناموفق بود/);
  });

  it("verifies files, toggles stars, forks and manages comments", async () => {
    const verifyCalls = stubFetch(() => jsonResponse({ ok: true, persisted: true }));
    setAppCache("projects:list", 1);
    const verified = await verifyProjectFiles("p-1", {
      files: [{ id: "f1", name: "Main.lean", content: "x", order_index: 0 }],
      persist: true,
    });
    assert.deepEqual(verified, { ok: true, persisted: true });
    assert.equal(verifyCalls[0].url, "/api/projects/p-1/verify");
    assert.deepEqual(JSON.parse(String(verifyCalls[0].init?.body)), {
      files: [{ id: "f1", name: "Main.lean", content: "x", order_index: 0 }],
      persist: true,
    });
    assert.equal(getAppCache("projects:list"), null);

    stubFetch(() => jsonResponse({ ok: true, persisted: false }));
    setAppCache("projects:list", 1);
    await verifyProjectFiles("p-1", { files: [], persist: false });
    assert.equal(getAppCache("projects:list"), 1);

    stubFetch(() => jsonResponse({ error: "verify failed" }, 500));
    await assert.rejects(() => verifyProjectFiles("p-1", { files: [], persist: false }), /verify failed/);
    stubFetch(() => new Response("bad", { status: 502 }));
    await assert.rejects(() => verifyProjectFiles("p-1", { files: [], persist: false }), /بررسی پروژه با خطا روبه‌رو شد/);

    const starCalls = stubFetch(() => jsonResponse({ starred: true, stars_count: 3 }));
    setAppCache("projects:list", 1);
    assert.deepEqual(await toggleProjectStar("p-1"), { starred: true, stars_count: 3 });
    assert.equal(starCalls[0].url, "/api/projects/p-1/star");
    assert.equal(getAppCache("projects:list"), null);
    stubFetch(() => jsonResponse({ starred: true }));
    assert.deepEqual(await toggleProjectStar("p-1"), { starred: true, stars_count: 0 });
    stubFetch(() => jsonResponse({ error: "star failed" }, 400));
    await assert.rejects(() => toggleProjectStar("p-1"), /star failed/);
    stubFetch(() => jsonResponse({ starred: "yes" }, 200));
    await assert.rejects(() => toggleProjectStar("p-1"), /ثبت ستاره ناموفق بود/);

    const forkCalls = stubFetch(() => jsonResponse({ id: "f1", slug: "fork-1" }, 201));
    assert.deepEqual(await forkProject("p-1"), { id: "f1", slug: "fork-1" });
    assert.equal(forkCalls[0].url, "/api/projects/p-1/fork");
    stubFetch(() => jsonResponse({ error: "fork failed" }, 400));
    await assert.rejects(() => forkProject("p-1"), /fork failed/);
    stubFetch(() => jsonResponse({ id: "f1" }, 201));
    await assert.rejects(() => forkProject("p-1"), /انشعاب‌گیری از پروژه ناموفق بود/);

    const commentCalls = stubFetch(() => jsonResponse({ comment: { id: "c1", body: "hi" } }, 201));
    assert.deepEqual(await createProjectComment("p-1", "hi"), { id: "c1", body: "hi" });
    assert.equal(commentCalls[0].url, "/api/projects/p-1/comments");
    assert.deepEqual(JSON.parse(String(commentCalls[0].init?.body)), { body: "hi" });
    stubFetch(() => jsonResponse({ error: "comment failed" }, 400));
    await assert.rejects(() => createProjectComment("p-1", "hi"), /comment failed/);

    const deleteCommentCalls = stubFetch(() => new Response(null, { status: 200 }));
    setAppCache("projects:list", 1);
    await deleteProjectComment("p-1", "c/1");
    assert.equal(deleteCommentCalls[0].url, "/api/projects/p-1/comments/c%2F1");
    assert.equal(getAppCache("projects:list"), null);
    stubFetch(() => jsonResponse({ error: "delete comment failed" }, 500));
    await assert.rejects(() => deleteProjectComment("p-1", "c1"), /delete comment failed/);
    stubFetch(() => new Response("bad", { status: 500 }));
    await assert.rejects(() => deleteProjectComment("p-1", "c1"), /حذف نظر ناموفق بود/);
  });

  it("downloads bundled Lean files", () => {
    setupDom();
    const created: string[] = [];
    const revoked: string[] = [];
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    URL.createObjectURL = ((blob: Blob) => {
      created.push(blob.type);
      return "blob:mock";
    }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = ((url: string) => {
      revoked.push(url);
    }) as typeof URL.revokeObjectURL;
    const clicks: string[] = [];
    const originalClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function click(this: HTMLAnchorElement) {
      clicks.push(`${this.download}:${this.href}`);
    };
    try {
      downloadBundledLeanFile("my-proj", [
        { id: "f1", name: "Main.lean", content: "theorem t : True := by\n  trivial", order_index: 0 },
      ]);
      assert.equal(created.length, 1);
      assert.match(created[0], /text\/plain/);
      assert.deepEqual(clicks, ["my-proj.lean:blob:mock"]);
      assert.deepEqual(revoked, ["blob:mock"]);
    } finally {
      URL.createObjectURL = originalCreate;
      URL.revokeObjectURL = originalRevoke;
      HTMLAnchorElement.prototype.click = originalClick;
    }
  });
});
