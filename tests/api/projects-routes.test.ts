import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GET as projectsGET, POST as projectsPOST } from "@/app/api/projects/route";
import { DELETE as projectDELETE, GET as projectGET, PATCH as projectPATCH } from "@/app/api/projects/[id]/route";
import { apiRequest, readJson, routeContext } from "../helpers/api";
import { createMockSupabase, type MockOp } from "../helpers/supabase";
import { makeUser, stubServerDeps } from "../helpers/server-deps";

const PID = "55555555-5555-4555-8555-555555555555";
const OWNER_ID = "66666666-6666-4666-8666-666666666666";
const VIEWER_ID = "77777777-7777-4777-8777-777777777777";
const NOW = "2025-01-01T00:00:00.000Z";

const projectRow = {
  id: PID, owner_id: OWNER_ID, slug: "my-project", title: "My Project", summary: "s",
  notes_md: "notes", visibility: "public", tags: ["logic"], forked_from_id: null,
  is_verified: true, last_verified_engine: "kernel", stars_count: 3, forks_count: 1,
  comments_count: 0, files_count: 1, declarations_count: 1, created_at: NOW, updated_at: NOW,
};
const fileRow = { id: "f1", project_id: PID, name: "Main.lean", content: "theorem t : True := by trivial", order_index: 0, created_at: NOW, updated_at: NOW };
const commentRow = { id: "c1", project_id: PID, author_id: OWNER_ID, body: "nice", created_at: NOW, updated_at: NOW };
const discussionRow = { id: "d1", title: "Help", post_type: "question", author_id: OWNER_ID, upvotes_count: 1, answers_count: 2, accepted_answer_id: null, created_at: NOW };
const ownerProfile = { id: OWNER_ID, display_name: "Ali", avatar_url: null, reputation: 5, role: "user" };

interface MockConfig {
  project?: any;
  projectResolveError?: any;
  viewerRole?: string;
  listRows?: any[];
  listError?: any;
  insertProject?: any;
  insertProjectError?: any;
  filesError?: any;
  filesRows?: any[];
  commentsError?: any;
  commentsCount?: number;
  discussions?: any[];
  starRows?: any[];
  starsError?: any;
  viewerStar?: any;
  forkSource?: any;
  forkOwner?: any;
  ownerRows?: any[];
  reconcileResult?: any;
  reconcileError?: any;
  updateError?: any;
  deleteError?: any;
}

function projectMock(config: MockConfig = {}) {
  const updates: any[] = [];
  const deletes: number[] = [];
  const upserts: any[] = [];
  const inserts: Array<{ table: string; data: any }> = [];
  const { client, fromLog } = createMockSupabase({
    from: {
      projects: (ops: readonly MockOp[]) => {
        if (ops.some((o) => o.op === "insert")) {
          inserts.push({ table: "projects", data: ops.find((o) => o.op === "insert")!.args[0] });
          return { data: "insertProject" in config ? config.insertProject : { id: PID, slug: "new-slug" }, error: config.insertProjectError ?? null };
        }
        if (ops.some((o) => o.op === "update")) {
          updates.push(ops.find((o) => o.op === "update")!.args[0]);
          return { error: config.updateError ?? null };
        }
        if (ops.some((o) => o.op === "delete")) {
          deletes.push(1);
          return { error: config.deleteError ?? null };
        }
        const cols = String(ops[0]?.args[0] ?? "");
        if (cols === "*" || cols === "id, slug, title, owner_id, visibility") {
          if (cols === "*") {
            return { data: "project" in config ? config.project : projectRow, error: config.projectResolveError ?? null };
          }
          return { data: "forkSource" in config ? config.forkSource : null, error: null };
        }
        return { data: config.listRows ?? [projectRow], error: config.listError ?? null };
      },
      profiles: (ops: readonly MockOp[]) => {
        if (ops[0]?.op === "upsert") {
          upserts.push(ops[0].args[0]);
          return { error: null };
        }
        const cols = String(ops[0]?.args[0] ?? "");
        if (cols === "role") return { data: { role: config.viewerRole ?? "user" }, error: null };
        if (cols === "display_name") return { data: config.forkOwner ?? { display_name: "Source Owner" }, error: null };
        return { data: config.ownerRows ?? [ownerProfile], error: null };
      },
      project_files: (ops: readonly MockOp[]) => {
        if (ops.some((o) => o.op === "insert")) {
          inserts.push({ table: "project_files", data: ops.find((o) => o.op === "insert")!.args[0] });
          return { error: config.filesError ?? null };
        }
        return { data: config.filesRows ?? [fileRow], error: null };
      },
      project_comments: () => ({
        data: config.commentsError ? null : [commentRow],
        error: config.commentsError ?? null,
        count: config.commentsCount ?? 1,
      }),
      forum_posts: () => ({ data: config.discussions ?? [discussionRow], error: null }),
      project_stars: (ops: readonly MockOp[]) => {
        if (ops.some((o) => o.op === "in")) return { data: config.starRows ?? [], error: null };
        const eqs = ops.filter((o) => o.op === "eq");
        if (eqs.length >= 2) return { data: config.viewerStar ?? null, error: null };
        return { data: config.starRows ?? [], error: config.starsError ?? null };
      },
    },
    rpc: {
      reconcile_project_files: { data: config.reconcileResult ?? true, error: config.reconcileError ?? null },
    },
  });
  return { client, fromLog, updates, deletes, upserts, inserts };
}

function deps(client: any, user: any = null) {
  return stubServerDeps({
    createAdminClient: () => client as never,
    getAuthenticatedUser: async () => user,
  });
}

describe("GET /api/projects", () => {
  it("lists public projects with owner, viewer stars and default sorting", async () => {
    const mock = projectMock({ starRows: [{ project_id: PID }], ownerRows: [ownerProfile] });
    const restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const res = await projectsGET(apiRequest("/api/projects"));
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      const body = await readJson<any>(res);
      assert.equal(body.projects.length, 1);
      assert.equal(body.projects[0].id, PID);
      assert.equal(body.projects[0].owner.display_name, "Ali");
      assert.equal(body.projects[0].viewer_starred, true);
      const query = mock.fromLog.find((e) => e.table === "projects")!.query;
      assert.ok(query.ops.some((o) => o.op === "eq" && o.args[0] === "visibility" && o.args[1] === "public"));
      assert.ok(query.ops.some((o) => o.op === "order" && o.args[0] === "stars_count"));
      assert.ok(query.ops.some((o) => o.op === "range" && o.args[0] === 0 && o.args[1] === 29));
    } finally { restore(); }
  });

  it("returns empty list for guests requesting mine/starred scopes", async () => {
    const mock = projectMock();
    const restore = deps(mock.client, null);
    try {
      for (const scope of ["mine", "starred"]) {
        const res = await projectsGET(apiRequest(`/api/projects?scope=${scope}`));
        assert.equal(res.status, 200);
        assert.deepEqual(await readJson(res), { projects: [] });
      }
      assert.equal(mock.fromLog.length, 0);
    } finally { restore(); }
  });

  it("validates search length and offset bounds", async () => {
    const mock = projectMock();
    const restore = deps(mock.client, null);
    try {
      const longSearch = await projectsGET(apiRequest(`/api/projects?search=${"a".repeat(500)}`));
      assert.equal(longSearch.status, 400);
      const bigOffset = await projectsGET(apiRequest("/api/projects?offset=999999999"));
      assert.equal(bigOffset.status, 400);
    } finally { restore(); }
  });

  it("applies filters, tag, verified, sort and limit normalization", async () => {
    const mock = projectMock({ starRows: [{ project_id: PID }] });
    const restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const res = await projectsGET(apiRequest("/api/projects?tag=logic&verified=true&sort=forks&limit=500&offset=5&search=hello"));
      assert.equal(res.status, 200);
      const query = mock.fromLog.find((e) => e.table === "projects")!.query;
      assert.ok(query.ops.some((o) => o.op === "eq" && o.args[0] === "is_verified" && o.args[1] === true));
      assert.ok(query.ops.some((o) => o.op === "contains" && o.args[0] === "tags" && (o.args[1] as any)[0] === "logic"));
      assert.ok(query.ops.some((o) => o.op === "or" && String(o.args[0]).includes("ilike")));
      assert.ok(query.ops.some((o) => o.op === "order" && o.args[0] === "forks_count"));
      assert.ok(query.ops.some((o) => o.op === "range" && o.args[0] === 5 && o.args[1] === 64));

      const badTag = await projectsGET(apiRequest("/api/projects?tag=unknown&sort=bogus&limit=-3"));
      assert.equal(badTag.status, 200);
      const q2 = mock.fromLog.filter((e) => e.table === "projects")[1].query;
      assert.ok(!q2.ops.some((o) => o.op === "contains"));
      assert.ok(q2.ops.some((o) => o.op === "order" && o.args[0] === "stars_count"));
      assert.ok(q2.ops.some((o) => o.op === "range" && o.args[0] === 0 && o.args[1] === 0));
    } finally { restore(); }
  });

  it("supports mine and starred scopes and their error paths", async () => {
    const mine = projectMock({ starRows: [] });
    let restore = deps(mine.client, makeUser(VIEWER_ID));
    try {
      const res = await projectsGET(apiRequest("/api/projects?scope=mine&sort=newest"));
      assert.equal(res.status, 200);
      const q = mine.fromLog.find((e) => e.table === "projects")!.query;
      assert.ok(q.ops.some((o) => o.op === "eq" && o.args[0] === "owner_id" && o.args[1] === VIEWER_ID));
      assert.ok(q.ops.some((o) => o.op === "order" && o.args[0] === "created_at"));
    } finally { restore(); }

    const starredEmpty = projectMock({ starRows: [] });
    restore = deps(starredEmpty.client, makeUser(VIEWER_ID));
    try {
      const res = await projectsGET(apiRequest("/api/projects?scope=starred"));
      assert.deepEqual(await readJson(res), { projects: [] });
      assert.ok(!starredEmpty.fromLog.some((e) => e.table === "projects"));
    } finally { restore(); }

    const starred = projectMock({ starRows: [{ project_id: PID }] });
    restore = deps(starred.client, makeUser(VIEWER_ID));
    try {
      const res = await projectsGET(apiRequest("/api/projects?scope=starred&sort=updated"));
      assert.equal(res.status, 200);
      const q = starred.fromLog.find((e) => e.table === "projects")!.query;
      assert.ok(q.ops.some((o) => o.op === "in" && o.args[0] === "id"));
      assert.ok(q.ops.some((o) => o.op === "or" && String(o.args[0]).includes("visibility.eq.public")));
      assert.ok(q.ops.some((o) => o.op === "order" && o.args[0] === "updated_at"));
    } finally { restore(); }

    const starsError = projectMock({ starsError: { message: "secret-stars" } });
    restore = deps(starsError.client, makeUser(VIEWER_ID));
    try {
      const res = await projectsGET(apiRequest("/api/projects?scope=starred"));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret-stars"));
    } finally { restore(); }
  });

  it("handles empty results and Supabase errors", async () => {
    let mock = projectMock({ listRows: [] });
    let restore = deps(mock.client, null);
    try {
      const res = await projectsGET(apiRequest("/api/projects"));
      assert.deepEqual(await readJson(res), { projects: [] });
    } finally { restore(); }

    mock = projectMock({ listError: { message: "secret-list" } });
    restore = deps(mock.client, null);
    try {
      const res = await projectsGET(apiRequest("/api/projects"));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret-list"));
    } finally { restore(); }
  });
});

describe("POST /api/projects", () => {
  it("rejects cross-origin, unauthenticated, bad JSON and invalid payloads", async () => {
    const mock = projectMock();
    let restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const foreign = await projectsPOST(apiRequest("/api/projects", { method: "POST", origin: "https://evil.test", body: { title: "My Project" } }));
      assert.equal(foreign.status, 403);
      const badJson = await projectsPOST(apiRequest("/api/projects", { method: "POST", rawBody: "{bad" }));
      assert.equal(badJson.status, 400);
      const big = await projectsPOST(apiRequest("/api/projects", { method: "POST", rawBody: "{}", headers: { "content-length": "999999" } }));
      assert.equal(big.status, 413);
      for (const payload of [{}, { title: "ab" }, { title: "My Project", tags: ["bad"] }, { title: "My Project", tags: ["logic", "algebra", "induction", "analysis"] }, { title: "My Project", templateId: "nope" }]) {
        const res = await projectsPOST(apiRequest("/api/projects", { method: "POST", body: payload }));
        assert.equal(res.status, 400, JSON.stringify(payload));
      }
    } finally { restore(); }

    restore = deps(mock.client, null);
    try {
      const unauth = await projectsPOST(apiRequest("/api/projects", { method: "POST", body: { title: "My Project" } }));
      assert.equal(unauth.status, 401);
    } finally { restore(); }
  });

  it("creates a project with template files and slug", async () => {
    const mock = projectMock();
    const restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const res = await projectsPOST(apiRequest("/api/projects", {
        method: "POST",
        body: { title: "My Project", summary: "Summary", visibility: "private", tags: ["logic"], templateId: "multi-file" },
      }));
      assert.equal(res.status, 201);
      const body = await readJson<any>(res);
      assert.equal(body.project.id, PID);
      assert.equal(mock.upserts.length, 1);
      const projectInsert = mock.inserts.find((i) => i.table === "projects")!;
      assert.equal(projectInsert.data.owner_id, VIEWER_ID);
      assert.equal(projectInsert.data.visibility, "private");
      assert.equal(projectInsert.data.is_verified, false);
      assert.ok(projectInsert.data.slug.startsWith("my-project-"));
      const filesInsert = mock.inserts.find((i) => i.table === "project_files")!;
      assert.equal(filesInsert.data.length, 2);
      assert.deepEqual(filesInsert.data.map((f: any) => f.name), ["Defs.lean", "Main.lean"]);
      assert.ok(filesInsert.data.every((f: any) => f.project_id === PID));
    } finally { restore(); }
  });

  it("uses default template, rolls back on file error and maps insert errors", async () => {
    const mock = projectMock({ filesError: { message: "secret-files" } });
    const restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const res = await projectsPOST(apiRequest("/api/projects", { method: "POST", body: { title: "My Project" } }));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret-files"));
      const projectInsert = mock.inserts.find((i) => i.table === "projects")!;
      assert.ok(projectInsert.data.notes_md.length > 0);
      assert.equal(mock.deletes.length, 1);
    } finally { restore(); }

    const broken = projectMock({ insertProjectError: { message: "secret-insert" } });
    const restore2 = deps(broken.client, makeUser(VIEWER_ID));
    try {
      const res = await projectsPOST(apiRequest("/api/projects", { method: "POST", body: { title: "My Project" } }));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret-insert"));
    } finally { restore2(); }
  });
});

describe("GET /api/projects/[id]", () => {
  it("returns a public project bundle resolved by slug", async () => {
    const mock = projectMock({ ownerRows: [ownerProfile] });
    const restore = deps(mock.client, null);
    try {
      const res = await projectGET(apiRequest("/api/projects/my-project"), routeContext({ id: "my-project" }));
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      const body = await readJson<any>(res);
      assert.equal(body.project.id, PID);
      assert.equal(body.project.owner.display_name, "Ali");
      assert.equal(body.project.viewer_starred, false);
      assert.equal(body.project.can_edit, false);
      assert.deepEqual(body.files.map((f: any) => f.name), ["Main.lean"]);
      assert.equal(body.comments.length, 1);
      assert.equal(body.comments_total, 1);
      assert.equal(body.discussions.length, 1);
      assert.equal(body.discussions[0].author_name, "Ali");
    } finally { restore(); }
  });

  it("allows owner and admin access to private projects, hides from guests", async () => {
    const privateRow = { ...projectRow, visibility: "private" };
    let mock = projectMock({ project: privateRow });
    let restore = deps(mock.client, null);
    try {
      const res = await projectGET(apiRequest(`/api/projects/${PID}`), routeContext({ id: PID }));
      assert.equal(res.status, 404);
    } finally { restore(); }

    mock = projectMock({ project: privateRow });
    restore = deps(mock.client, makeUser(OWNER_ID));
    try {
      const res = await projectGET(apiRequest(`/api/projects/${PID}`), routeContext({ id: PID }));
      assert.equal(res.status, 200);
      assert.equal((await readJson<any>(res)).project.can_edit, true);
    } finally { restore(); }

    mock = projectMock({ project: privateRow, viewerRole: "admin" });
    restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const res = await projectGET(apiRequest(`/api/projects/${PID}`), routeContext({ id: PID }));
      assert.equal(res.status, 200);
    } finally { restore(); }
  });

  it("returns 404 for missing projects and 500 when bundle loading fails", async () => {
    let mock = projectMock({ project: null });
    let restore = deps(mock.client, null);
    try {
      const res = await projectGET(apiRequest("/api/projects/missing"), routeContext({ id: "missing" }));
      assert.equal(res.status, 404);
    } finally { restore(); }

    mock = projectMock({ commentsError: { message: "secret-comments" } });
    restore = deps(mock.client, null);
    try {
      const res = await projectGET(apiRequest(`/api/projects/${PID}`), routeContext({ id: PID }));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret-comments"));
    } finally { restore(); }
  });
});

describe("PATCH /api/projects/[id]", () => {
  it("rejects cross-origin, unauthenticated, missing and non-owner edits", async () => {
    const mock = projectMock();
    let restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const foreign = await projectPATCH(apiRequest(`/api/projects/${PID}`, { method: "PATCH", origin: "https://evil.test", body: { title: "New Title" } }), routeContext({ id: PID }));
      assert.equal(foreign.status, 403);
      const forbidden = await projectPATCH(apiRequest(`/api/projects/${PID}`, { method: "PATCH", body: { title: "New Title" } }), routeContext({ id: PID }));
      assert.equal(forbidden.status, 403);
    } finally { restore(); }

    restore = deps(mock.client, makeUser(OWNER_ID));
    try {
      const badJson = await projectPATCH(apiRequest(`/api/projects/${PID}`, { method: "PATCH", rawBody: "{bad" }), routeContext({ id: PID }));
      assert.equal(badJson.status, 400);
      const badSchema = await projectPATCH(apiRequest(`/api/projects/${PID}`, { method: "PATCH", body: { title: "ab" } }), routeContext({ id: PID }));
      assert.equal(badSchema.status, 400);
    } finally { restore(); }

    restore = deps(mock.client, null);
    try {
      const unauth = await projectPATCH(apiRequest(`/api/projects/${PID}`, { method: "PATCH", body: { title: "New Title" } }), routeContext({ id: PID }));
      assert.equal(unauth.status, 401);
    } finally { restore(); }

    const missing = projectMock({ project: null });
    restore = deps(missing.client, makeUser(OWNER_ID));
    try {
      const res = await projectPATCH(apiRequest("/api/projects/missing", { method: "PATCH", body: { title: "New Title" } }), routeContext({ id: "missing" }));
      assert.equal(res.status, 404);
    } finally { restore(); }
  });

  it("updates metadata and resets verification when files change", async () => {
    const mock = projectMock({ reconcileResult: true });
    const restore = deps(mock.client, makeUser(OWNER_ID));
    try {
      const res = await projectPATCH(apiRequest(`/api/projects/${PID}`, {
        method: "PATCH",
        body: {
          title: "New Title", summary: "New", notes_md: "notes", visibility: "private", tags: ["algebra"],
          files: [{ id: "f1", name: "Main.lean", content: "theorem t : True := by trivial", order_index: 0 }],
        },
      }), routeContext({ id: PID }));
      assert.equal(res.status, 200);
      const body = await readJson<any>(res);
      assert.ok(body.project);
      assert.ok(Array.isArray(body.files));
      assert.equal(mock.updates.length, 1);
      const patch = mock.updates[0];
      assert.equal(patch.title, "New Title");
      assert.equal(patch.visibility, "private");
      assert.deepEqual(patch.tags, ["algebra"]);
      assert.equal(patch.is_verified, false);
      assert.equal(patch.last_verified_engine, null);
    } finally { restore(); }
  });

  it("keeps verification when files are unchanged and rejects duplicate names", async () => {
    const mock = projectMock({ reconcileResult: false });
    const restore = deps(mock.client, makeUser(OWNER_ID));
    try {
      const res = await projectPATCH(apiRequest(`/api/projects/${PID}`, {
        method: "PATCH",
        body: { files: [{ id: "f1", name: "Main.lean", content: "theorem t : True := by trivial", order_index: 0 }] },
      }), routeContext({ id: PID }));
      assert.equal(res.status, 200);
      assert.equal(mock.updates[0].is_verified, undefined);

      const dup = await projectPATCH(apiRequest(`/api/projects/${PID}`, {
        method: "PATCH",
        body: { files: [
          { id: "f1", name: "Main.lean", content: "a", order_index: 0 },
          { id: "f2", name: "main.lean", content: "b", order_index: 1 },
        ] },
      }), routeContext({ id: PID }));
      assert.equal(dup.status, 400);
    } finally { restore(); }
  });

  it("maps reconcile and update failures to 500 without leaks", async () => {
    let mock = projectMock({ reconcileError: { message: "secret-rpc" } });
    let restore = deps(mock.client, makeUser(OWNER_ID));
    try {
      const res = await projectPATCH(apiRequest(`/api/projects/${PID}`, {
        method: "PATCH",
        body: { files: [{ id: "f1", name: "Main.lean", content: "a", order_index: 0 }] },
      }), routeContext({ id: PID }));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret-rpc"));
    } finally { restore(); }

    mock = projectMock({ updateError: { message: "secret-update" } });
    restore = deps(mock.client, makeUser(OWNER_ID));
    try {
      const res = await projectPATCH(apiRequest(`/api/projects/${PID}`, { method: "PATCH", body: { title: "New Title" } }), routeContext({ id: PID }));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret-update"));
    } finally { restore(); }
  });
});

describe("DELETE /api/projects/[id]", () => {
  it("enforces origin, auth, existence and ownership", async () => {
    const mock = projectMock();
    let restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const foreign = await projectDELETE(apiRequest(`/api/projects/${PID}`, { method: "DELETE", origin: "https://evil.test" }), routeContext({ id: PID }));
      assert.equal(foreign.status, 403);
      const forbidden = await projectDELETE(apiRequest(`/api/projects/${PID}`, { method: "DELETE" }), routeContext({ id: PID }));
      assert.equal(forbidden.status, 403);
    } finally { restore(); }

    restore = deps(mock.client, null);
    try {
      const unauth = await projectDELETE(apiRequest(`/api/projects/${PID}`, { method: "DELETE" }), routeContext({ id: PID }));
      assert.equal(unauth.status, 401);
    } finally { restore(); }

    const missing = projectMock({ project: null });
    restore = deps(missing.client, makeUser(OWNER_ID));
    try {
      const res = await projectDELETE(apiRequest("/api/projects/missing", { method: "DELETE" }), routeContext({ id: "missing" }));
      assert.equal(res.status, 404);
    } finally { restore(); }
  });

  it("deletes owned projects and maps backend failures", async () => {
    let mock = projectMock();
    let restore = deps(mock.client, makeUser(OWNER_ID));
    try {
      const res = await projectDELETE(apiRequest(`/api/projects/${PID}`, { method: "DELETE" }), routeContext({ id: PID }));
      assert.equal(res.status, 200);
      assert.deepEqual(await readJson(res), { deleted: true });
      assert.equal(mock.deletes.length, 1);
    } finally { restore(); }

    mock = projectMock({ deleteError: { message: "secret-delete" } });
    restore = deps(mock.client, makeUser(OWNER_ID));
    try {
      const res = await projectDELETE(apiRequest(`/api/projects/${PID}`, { method: "DELETE" }), routeContext({ id: PID }));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret-delete"));
    } finally { restore(); }
  });
});
