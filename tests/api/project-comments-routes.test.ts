import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  GET as commentsGET,
  POST as commentsPOST,
} from "@/app/api/projects/[id]/comments/route";
import { DELETE as commentDELETE } from "@/app/api/projects/[id]/comments/[commentId]/route";
import { apiRequest, readJson, routeContext } from "../helpers/api";
import { createMockSupabase, type MockOp } from "../helpers/supabase";
import { makeUser, stubServerDeps } from "../helpers/server-deps";

const PID = "55555555-5555-4555-8555-555555555555";
const OWNER_ID = "66666666-6666-4666-8666-666666666666";
const VIEWER_ID = "77777777-7777-4777-8777-777777777777";
const CID = "88888888-8888-4888-8888-888888888888";
const NOW = "2025-01-01T00:00:00.000Z";

const projectRow = {
  id: PID, owner_id: OWNER_ID, slug: "my-project", title: "My Project", summary: "s",
  notes_md: "notes", visibility: "public", tags: ["logic"], forked_from_id: null,
  is_verified: true, last_verified_engine: "kernel", stars_count: 3, forks_count: 1,
  comments_count: 2, files_count: 1, declarations_count: 1, created_at: NOW, updated_at: NOW,
};
const olderComment = { id: "c1", project_id: PID, author_id: OWNER_ID, body: "older", created_at: NOW, updated_at: NOW };
const newerComment = { id: "c2", project_id: PID, author_id: VIEWER_ID, body: "newer", created_at: NOW, updated_at: NOW };
const ownerProfile = { id: OWNER_ID, display_name: "Ali", avatar_url: "https://a.test/x.png", reputation: 5, role: "user" };
const postProfile = { display_name: "Ali", avatar_url: null, reputation: 5, role: "user" };

interface MockConfig {
  project?: any;
  viewerRole?: string;
  commentsRows?: any[];
  commentsCount?: number;
  commentsError?: any;
  ownerRows?: any[];
  insertComment?: any;
  insertError?: any;
  postProfile?: any;
  deleteComment?: any;
  deleteError?: any;
  throwOnGetUser?: boolean;
}

function commentsMock(config: MockConfig = {}) {
  const inserted: any[] = [];
  const deletedOps: MockOp[][] = [];
  const upserts: Array<Record<string, any>> = [];
  const deleteItems: any[] = [];
  const { client, fromLog } = createMockSupabase({
    from: {
      projects: () => ({
        data: "project" in config ? config.project : projectRow,
        error: null,
      }),
      profiles: (ops: readonly MockOp[]) => {
        if (ops[0]?.op === "upsert") {
          upserts.push(ops[0].args[0] as Record<string, any>);
          return { error: null };
        }
        if (ops.some((o) => o.op === "in")) {
          return { data: config.ownerRows ?? [ownerProfile], error: null };
        }
        const cols = String(ops[0]?.args[0] ?? "");
        if (cols === "role") {
          return { data: { role: config.viewerRole ?? "user" }, error: null };
        }
        if (cols === "display_name, avatar_url, reputation, role") {
          return {
            data: "postProfile" in config ? config.postProfile : postProfile,
            error: null,
          };
        }
        return { data: null, error: null };
      },
      project_comments: (ops: readonly MockOp[]) => {
        if (ops.some((o) => o.op === "insert")) {
          const payload = ops.find((o) => o.op === "insert")!.args[0];
          inserted.push(payload);
          return {
            data: "insertComment" in config
              ? config.insertComment
              : { id: CID, ...(payload as object), created_at: NOW, updated_at: NOW },
            error: config.insertError ?? null,
          };
        }
        if (ops.some((o) => o.op === "delete")) {
          deletedOps.push([...ops]);
          deleteItems.push(ops.find((o) => o.op === "delete")!.args);
          return { error: config.deleteError ?? null };
        }
        if (ops.some((o) => o.op === "range")) {
          return {
            data: config.commentsError ? null : config.commentsRows ?? [newerComment, olderComment],
            error: config.commentsError ?? null,
            count: config.commentsCount ?? config.commentsRows?.length ?? 2,
          };
        }
        return {
          data: config.deleteComment === undefined ? { id: CID, author_id: OWNER_ID, project_id: PID } : config.deleteComment,
          error: null,
        };
      },
    },
  });
  return { client, fromLog, inserted, deletedOps, upserts, deleteItems };
}

function deps(client: any, user: any = null, options: { throwOnGetUser?: boolean } = {}) {
  return stubServerDeps({
    createAdminClient: () => client as never,
    getAuthenticatedUser: async () => {
      if (options.throwOnGetUser) throw new Error("auth exploded");
      return user;
    },
  });
}

describe("GET /api/projects/[id]/comments", () => {
  it("returns a chronological page with author data and pagination defaults", async () => {
    const mock = commentsMock({ commentsCount: 5 });
    const restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const res = await commentsGET(
        apiRequest("/api/projects/x/comments"),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      const body = await readJson<any>(res);
      assert.equal(body.total, 5);
      assert.equal(body.next_cursor, "2");
      assert.equal(body.comments.length, 2);
      assert.equal(body.comments[0].body, "older");
      assert.equal(body.comments[1].body, "newer");
      assert.equal(body.comments[0].author_name, "Ali");
      assert.equal(body.comments[0].author_role, "user");
      assert.equal(body.comments[1].author_name, null);
      assert.equal(body.comments[1].author_avatar_url, null);
      assert.equal(body.comments[1].author_reputation, 0);
      const query = mock.fromLog.find((e) => e.table === "project_comments")!.query;
      assert.ok(query.ops.some((o) => o.op === "eq" && o.args[0] === "project_id" && o.args[1] === PID));
      assert.ok(query.ops.some((o) => o.op === "order" && o.args[0] === "created_at" && (o.args[1] as any).ascending === false));
      assert.ok(query.ops.some((o) => o.op === "order" && o.args[0] === "id" && (o.args[1] as any).ascending === false));
      assert.ok(query.ops.some((o) => o.op === "range" && o.args[0] === 0 && o.args[1] === 19));
    } finally { restore(); }
  });

  it("applies cursor and clamps limit to 50", async () => {
    const mock = commentsMock({ commentsCount: 10 });
    const restore = deps(mock.client, null);
    try {
      const res = await commentsGET(
        apiRequest("/api/projects/x/comments?cursor=3&limit=999"),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 200);
      const body = await readJson<any>(res);
      assert.equal(body.next_cursor, "5");
      const query = mock.fromLog.find((e) => e.table === "project_comments")!.query;
      assert.ok(query.ops.some((o) => o.op === "range" && o.args[0] === 3 && o.args[1] === 52));
    } finally { restore(); }
  });

  it("rejects invalid pagination parameters", async () => {
    const mock = commentsMock();
    const restore = deps(mock.client, null);
    try {
      for (const qs of [
        "cursor=abc",
        "cursor=-1",
        "cursor=1.5",
        "limit=0",
        "limit=-2",
        "limit=abc",
        "limit=1.2",
      ]) {
        const res = await commentsGET(
          apiRequest("/api/projects/x/comments?" + qs),
          routeContext({ id: PID })
        );
        assert.equal(res.status, 400, qs);
        assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      }
    } finally { restore(); }
  });

  it("returns an empty page when the project has no comments", async () => {
    const mock = commentsMock({ commentsRows: [], commentsCount: 0, ownerRows: [] });
    const restore = deps(mock.client, null);
    try {
      const res = await commentsGET(
        apiRequest("/api/projects/x/comments"),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 200);
      const body = await readJson<any>(res);
      assert.deepEqual(body, { comments: [], next_cursor: null, total: 0 });
    } finally { restore(); }
  });

  it("returns 404 for missing or private projects", async () => {
    let mock = commentsMock({ project: null });
    let restore = deps(mock.client, null);
    try {
      const res = await commentsGET(
        apiRequest("/api/projects/x/comments"),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 404);
    } finally { restore(); }

    mock = commentsMock({ project: { ...projectRow, visibility: "private" } });
    restore = deps(mock.client, null);
    try {
      const res = await commentsGET(
        apiRequest("/api/projects/x/comments"),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 404);
    } finally { restore(); }
  });

  it("returns 500 when loading comments fails or auth throws", async () => {
    let mock = commentsMock({ commentsError: { message: "boom" } });
    let restore = deps(mock.client, null);
    try {
      const res = await commentsGET(
        apiRequest("/api/projects/x/comments"),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 500);
    } finally { restore(); }

    mock = commentsMock();
    restore = deps(mock.client, null, { throwOnGetUser: true });
    try {
      const res = await commentsGET(
        apiRequest("/api/projects/x/comments"),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 200);
    } finally { restore(); }
  });
});

describe("POST /api/projects/[id]/comments", () => {
  it("rejects foreign origin and unauthenticated callers", async () => {
    const mock = commentsMock();
    const restore = deps(mock.client, null);
    try {
      const foreign = await commentsPOST(
        apiRequest("/api/projects/x/comments", { method: "POST", body: { body: "hello" }, origin: "https://evil.test" }),
        routeContext({ id: PID })
      );
      assert.equal(foreign.status, 403);
      assert.equal(foreign.headers.get("Cache-Control"), "no-store, max-age=0");
      const unauth = await commentsPOST(
        apiRequest("/api/projects/x/comments", { method: "POST", body: { body: "hello" } }),
        routeContext({ id: PID })
      );
      assert.equal(unauth.status, 401);
      assert.equal(mock.inserted.length, 0);
    } finally { restore(); }
  });

  it("validates the body and returns 404 for inaccessible projects", async () => {
    const mock = commentsMock();
    const restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const malformed = await commentsPOST(
        apiRequest("/api/projects/x/comments", {
          method: "POST",
          rawBody: "{",
          headers: { "content-type": "application/json" },
        }),
        routeContext({ id: PID })
      );
      assert.equal(malformed.status, 400);

      for (const body of [{}, { body: "a" }, { body: "x".repeat(6001) }]) {
        const res = await commentsPOST(
          apiRequest("/api/projects/x/comments", { method: "POST", body }),
          routeContext({ id: PID })
        );
        assert.equal(res.status, 400);
      }
      assert.equal(mock.inserted.length, 0);
    } finally { restore(); }

    const missing = commentsMock({ project: null });
    const restoreMissing = deps(missing.client, makeUser(VIEWER_ID));
    try {
      const res = await commentsPOST(
        apiRequest("/api/projects/x/comments", { method: "POST", body: { body: "hello" } }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 404);
    } finally { restoreMissing(); }
  });

  it("creates a trimmed comment and returns the hydrated shape", async () => {
    const mock = commentsMock();
    const restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const res = await commentsPOST(
        apiRequest("/api/projects/x/comments", { method: "POST", body: { body: "  hello world  " } }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 201);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      const body = await readJson<any>(res);
      assert.equal(body.comment.id, CID);
      assert.equal(body.comment.body, "hello world");
      assert.equal(body.comment.author_id, VIEWER_ID);
      assert.equal(body.comment.author_name, "Ali");
      assert.equal(body.comment.author_reputation, 5);
      assert.equal(body.comment.author_role, "user");
      assert.deepEqual(mock.inserted, [
        { project_id: PID, author_id: VIEWER_ID, body: "hello world" },
      ]);
      assert.deepEqual(mock.upserts, [{ id: VIEWER_ID }]);
      const upsertQuery = mock.fromLog
        .filter((e) => e.table === "profiles")
        .find((e) => e.query.ops.some((o) => o.op === "upsert"))!.query;
      assert.ok(upsertQuery.ops.some((o) => o.op === "upsert" && (o.args[1] as any)?.ignoreDuplicates === true));
    } finally { restore(); }
  });

  it("falls back to default author fields when no profile exists", async () => {
    const mock = commentsMock({ postProfile: null });
    const restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const res = await commentsPOST(
        apiRequest("/api/projects/x/comments", { method: "POST", body: { body: "hello" } }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 201);
      const body = await readJson<any>(res);
      assert.equal(body.comment.author_name, null);
      assert.equal(body.comment.author_avatar_url, null);
      assert.equal(body.comment.author_reputation, 0);
      assert.equal(body.comment.author_role, "user");
    } finally { restore(); }
  });

  it("returns 500 when the insert fails", async () => {
    const mock = commentsMock({ insertError: { message: "insert failed" } });
    const restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const res = await commentsPOST(
        apiRequest("/api/projects/x/comments", { method: "POST", body: { body: "hello" } }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 500);
    } finally { restore(); }
  });

  it("rate limits comment creation after 15 per minute per user", async () => {
    const mock = commentsMock();
    const restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      for (let i = 0; i < 15; i += 1) {
        const res = await commentsPOST(
          apiRequest("/api/projects/x/comments", { method: "POST", body: { body: "hello" } }),
          routeContext({ id: PID })
        );
        assert.equal(res.status, 201);
      }
      const blocked = await commentsPOST(
        apiRequest("/api/projects/x/comments", { method: "POST", body: { body: "hello" } }),
        routeContext({ id: PID })
      );
      assert.equal(blocked.status, 429);
      assert.ok(Number(blocked.headers.get("Retry-After")) >= 1);
      assert.equal(blocked.headers.get("Cache-Control"), "no-store, max-age=0");
    } finally { restore(); }
  });
});

describe("DELETE /api/projects/[id]/comments/[commentId]", () => {
  it("rejects foreign origin, unauthenticated callers and invalid comment ids", async () => {
    const mock = commentsMock();
    let restore = deps(mock.client, null);
    try {
      const foreign = await commentDELETE(
        apiRequest("/api/projects/x/comments/y", { method: "DELETE", origin: "https://evil.test" }),
        routeContext({ id: PID, commentId: CID })
      );
      assert.equal(foreign.status, 403);
      const unauth = await commentDELETE(
        apiRequest("/api/projects/x/comments/y", { method: "DELETE" }),
        routeContext({ id: PID, commentId: CID })
      );
      assert.equal(unauth.status, 401);
    } finally { restore(); }

    restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const badId = await commentDELETE(
        apiRequest("/api/projects/x/comments/y", { method: "DELETE" }),
        routeContext({ id: PID, commentId: "not-a-uuid" })
      );
      assert.equal(badId.status, 400);
      assert.equal(badId.headers.get("Cache-Control"), "no-store, max-age=0");
    } finally { restore(); }
  });

  it("returns 404 for missing projects or comments", async () => {
    let mock = commentsMock({ project: null });
    let restore = deps(mock.client, makeUser(OWNER_ID));
    try {
      const res = await commentDELETE(
        apiRequest("/api/projects/x/comments/y", { method: "DELETE" }),
        routeContext({ id: PID, commentId: CID })
      );
      assert.equal(res.status, 404);
    } finally { restore(); }

    mock = commentsMock({ deleteComment: null });
    restore = deps(mock.client, makeUser(OWNER_ID));
    try {
      const res = await commentDELETE(
        apiRequest("/api/projects/x/comments/y", { method: "DELETE" }),
        routeContext({ id: PID, commentId: CID })
      );
      assert.equal(res.status, 404);
    } finally { restore(); }
  });

  it("forbids unrelated users but allows the author, project owner and admin", async () => {
    let mock = commentsMock();
    let restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const res = await commentDELETE(
        apiRequest("/api/projects/x/comments/y", { method: "DELETE" }),
        routeContext({ id: PID, commentId: CID })
      );
      assert.equal(res.status, 403);
      assert.equal(mock.deletedOps.length, 0);
    } finally { restore(); }

    for (const scenario of [
      { userId: OWNER_ID, viewerRole: "user" },
      { userId: VIEWER_ID, viewerRole: "admin" },
    ]) {
      mock = commentsMock({ viewerRole: scenario.viewerRole });
      restore = deps(mock.client, makeUser(scenario.userId));
      try {
        const res = await commentDELETE(
          apiRequest("/api/projects/x/comments/y", { method: "DELETE" }),
          routeContext({ id: PID, commentId: CID })
        );
        assert.equal(res.status, 200, JSON.stringify(scenario));
        assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
        assert.deepEqual(await readJson(res), { deleted: true });
        assert.equal(mock.deletedOps.length, 1);
        const del = mock.deletedOps[0];
        assert.ok(del.some((o) => o.op === "delete"));
        assert.ok(del.some((o) => o.op === "eq" && o.args[0] === "id" && o.args[1] === CID));
      } finally { restore(); }
    }
  });

  it("allows the comment author to delete their own comment", async () => {
    const mock = commentsMock({
      deleteComment: { id: CID, author_id: VIEWER_ID, project_id: PID },
    });
    const restore = deps(mock.client, makeUser(VIEWER_ID));
    try {
      const res = await commentDELETE(
        apiRequest("/api/projects/x/comments/y", { method: "DELETE" }),
        routeContext({ id: PID, commentId: CID })
      );
      assert.equal(res.status, 200);
      assert.equal(mock.deletedOps.length, 1);
    } finally { restore(); }
  });

  it("returns 500 when deleting fails or the handler throws", async () => {
    let mock = commentsMock({ deleteError: { message: "delete failed" } });
    let restore = deps(mock.client, makeUser(OWNER_ID));
    try {
      const res = await commentDELETE(
        apiRequest("/api/projects/x/comments/y", { method: "DELETE" }),
        routeContext({ id: PID, commentId: CID })
      );
      assert.equal(res.status, 500);
    } finally { restore(); }

    mock = commentsMock();
    restore = deps(mock.client, makeUser(OWNER_ID), { throwOnGetUser: true });
    try {
      const res = await commentDELETE(
        apiRequest("/api/projects/x/comments/y", { method: "DELETE" }),
        routeContext({ id: PID, commentId: CID })
      );
      assert.equal(res.status, 500);
    } finally { restore(); }
  });
});
