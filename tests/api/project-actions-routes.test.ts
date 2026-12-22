import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { POST as forkPOST } from "@/app/api/projects/[id]/fork/route";
import { POST as starPOST } from "@/app/api/projects/[id]/star/route";
import { POST as verifyPOST } from "@/app/api/projects/[id]/verify/route";
import { apiRequest, readJson, routeContext, uniqueIp } from "../helpers/api";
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
const storedFile = {
  id: "f1",
  name: "Main.lean",
  content: "theorem t : True := by\n  trivial",
  order_index: 0,
};

interface MockConfig {
  project?: any;
  resolveError?: any;
  viewerRole?: string;
  storedFiles?: any[];
  filesError?: any;
  updateError?: any;
}

function adminMock(config: MockConfig = {}) {
  const updates: any[] = [];
  const { client, fromLog } = createMockSupabase({
    from: {
      projects: (ops: readonly MockOp[]) => {
        if (ops.some((o) => o.op === "update")) {
          updates.push(ops.find((o) => o.op === "update")!.args[0]);
          return { error: config.updateError ?? null };
        }
        return {
          data: "project" in config ? config.project : projectRow,
          error: config.resolveError ?? null,
        };
      },
      profiles: () => ({ data: { role: config.viewerRole ?? "user" }, error: null }),
      project_files: () => ({
        data: config.filesError ? null : config.storedFiles ?? [storedFile],
        error: config.filesError ?? null,
      }),
    },
  });
  return { client, fromLog, updates };
}

function rpcMock(name: string, result: { data?: any; error?: any } | "throw") {
  const mock = createMockSupabase({
    rpc: {
      [name]: () => {
        if (result === "throw") throw new Error("rpc exploded");
        return result;
      },
    },
  });
  return mock;
}

function forkDeps(mock: any, user: any = makeUser(VIEWER_ID)) {
  const { client: admin } = adminMock();
  return stubServerDeps({
    createAdminClient: () => admin as never,
    createClient: async () => mock.client as never,
    getAuthenticatedUser: async () => user,
  });
}

describe("POST /api/projects/[id]/fork", () => {
  it("rejects foreign origin and unauthenticated callers", async () => {
    const mock = rpcMock("fork_project", { data: [{ new_project_id: PID }], error: null });
    const restore = forkDeps(mock, null);
    try {
      const foreign = await forkPOST(
        apiRequest("/api/projects/x/fork", { method: "POST", origin: "https://evil.test" }),
        routeContext({ id: "my-project" })
      );
      assert.equal(foreign.status, 403);
      assert.equal(foreign.headers.get("Cache-Control"), "no-store, max-age=0");

      const unauth = await forkPOST(
        apiRequest("/api/projects/x/fork", { method: "POST" }),
        routeContext({ id: "my-project" })
      );
      assert.equal(unauth.status, 401);
      assert.equal(unauth.headers.get("Cache-Control"), "no-store, max-age=0");
      assert.equal(mock.rpcLog.length, 0);
    } finally { restore(); }
  });

  it("returns 404 when the project cannot be resolved", async () => {
    const mock = rpcMock("fork_project", { data: [{ new_project_id: PID }], error: null });
    const admin = adminMock({ project: null });
    const restore = stubServerDeps({
      createAdminClient: () => admin.client as never,
      createClient: async () => mock.client as never,
      getAuthenticatedUser: async () => makeUser(VIEWER_ID),
    });
    try {
      const res = await forkPOST(
        apiRequest("/api/projects/x/fork", { method: "POST" }),
        routeContext({ id: "my-project" })
      );
      assert.equal(res.status, 404);
      assert.equal(mock.rpcLog.length, 0);
    } finally { restore(); }
  });

  it("forks by slug and returns 201 with no-store headers", async () => {
    const mock = rpcMock("fork_project", {
      data: [{ new_project_id: PID, new_slug: "my-project-fork" }],
      error: null,
    });
    const admin = adminMock();
    const restore = stubServerDeps({
      createAdminClient: () => admin.client as never,
      createClient: async () => mock.client as never,
      getAuthenticatedUser: async () => makeUser(VIEWER_ID),
    });
    try {
      const res = await forkPOST(
        apiRequest("/api/projects/x/fork", { method: "POST" }),
        routeContext({ id: "my-project" })
      );
      assert.equal(res.status, 201);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      const body = await readJson<any>(res);
      assert.equal(body.new_slug, "my-project-fork");
      assert.equal(mock.rpcLog[0].name, "fork_project");
      assert.deepEqual(mock.rpcLog[0].args, { p_source_project_id: PID });
      const query = admin.fromLog.find((e) => e.table === "projects")!.query;
      assert.ok(query.ops.some((o) => o.op === "eq" && o.args[0] === "slug" && o.args[1] === "my-project"));
    } finally { restore(); }
  });

  it("maps fork_rate_limited to 429 and other RPC failures to 500", async () => {
    const limited = rpcMock("fork_project", {
      data: null,
      error: { message: "fork_rate_limited: too many forks" },
    });
    let restore = forkDeps(limited);
    try {
      const res = await forkPOST(
        apiRequest("/api/projects/x/fork", { method: "POST" }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 429);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
    } finally { restore(); }

    const failed = rpcMock("fork_project", { data: null, error: { message: "db down" } });
    restore = forkDeps(failed);
    try {
      const res = await forkPOST(
        apiRequest("/api/projects/x/fork", { method: "POST" }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 500);
    } finally { restore(); }

    const empty = rpcMock("fork_project", { data: [], error: null });
    restore = forkDeps(empty);
    try {
      const res = await forkPOST(
        apiRequest("/api/projects/x/fork", { method: "POST" }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 500);
    } finally { restore(); }

    const thrown = rpcMock("fork_project", "throw");
    restore = forkDeps(thrown);
    try {
      const res = await forkPOST(
        apiRequest("/api/projects/x/fork", { method: "POST" }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 500);
    } finally { restore(); }
  });

  it("rate limits fork requests after 10 per minute per user", async () => {
    const mock = rpcMock("fork_project", { data: [{ new_project_id: PID }], error: null });
    const restore = forkDeps(mock);
    try {
      for (let i = 0; i < 10; i += 1) {
        const res = await forkPOST(
          apiRequest("/api/projects/x/fork", { method: "POST" }),
          routeContext({ id: PID })
        );
        assert.equal(res.status, 201);
      }
      const blocked = await forkPOST(
        apiRequest("/api/projects/x/fork", { method: "POST" }),
        routeContext({ id: PID })
      );
      assert.equal(blocked.status, 429);
      assert.ok(Number(blocked.headers.get("Retry-After")) >= 1);
      assert.equal(blocked.headers.get("Cache-Control"), "no-store, max-age=0");
    } finally { restore(); }
  });
});

describe("POST /api/projects/[id]/star", () => {
  it("rejects foreign origin and unauthenticated callers", async () => {
    const mock = rpcMock("toggle_project_star", { data: [{ starred: true }], error: null });
    const restore = forkDeps(mock, null);
    try {
      const foreign = await starPOST(
        apiRequest("/api/projects/x/star", { method: "POST", origin: "https://evil.test" }),
        routeContext({ id: PID })
      );
      assert.equal(foreign.status, 403);
      const unauth = await starPOST(
        apiRequest("/api/projects/x/star", { method: "POST" }),
        routeContext({ id: PID })
      );
      assert.equal(unauth.status, 401);
      assert.equal(mock.rpcLog.length, 0);
    } finally { restore(); }
  });

  it("returns 404 when the project cannot be resolved", async () => {
    const mock = rpcMock("toggle_project_star", { data: [{ starred: true }], error: null });
    const admin = adminMock({ project: null });
    const restore = stubServerDeps({
      createAdminClient: () => admin.client as never,
      createClient: async () => mock.client as never,
      getAuthenticatedUser: async () => makeUser(VIEWER_ID),
    });
    try {
      const res = await starPOST(
        apiRequest("/api/projects/x/star", { method: "POST" }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 404);
      assert.equal(mock.rpcLog.length, 0);
    } finally { restore(); }
  });

  it("toggles the star and returns 200", async () => {
    const mock = rpcMock("toggle_project_star", {
      data: [{ starred: true, stars_count: 4 }],
      error: null,
    });
    const restore = forkDeps(mock);
    try {
      const res = await starPOST(
        apiRequest("/api/projects/x/star", { method: "POST" }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      const body = await readJson<any>(res);
      assert.equal(body.starred, true);
      assert.equal(body.stars_count, 4);
      assert.deepEqual(mock.rpcLog[0].args, { p_project_id: PID });
    } finally { restore(); }
  });

  it("maps RPC failures and thrown errors to 500", async () => {
    const failed = rpcMock("toggle_project_star", { data: null, error: { message: "nope" } });
    let restore = forkDeps(failed);
    try {
      const res = await starPOST(
        apiRequest("/api/projects/x/star", { method: "POST" }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 500);
    } finally { restore(); }

    const empty = rpcMock("toggle_project_star", { data: null, error: null });
    restore = forkDeps(empty);
    try {
      const res = await starPOST(
        apiRequest("/api/projects/x/star", { method: "POST" }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 500);
    } finally { restore(); }

    const thrown = rpcMock("toggle_project_star", "throw");
    restore = forkDeps(thrown);
    try {
      const res = await starPOST(
        apiRequest("/api/projects/x/star", { method: "POST" }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 500);
    } finally { restore(); }
  });

  it("rate limits star toggles after 30 per minute per user", async () => {
    const mock = rpcMock("toggle_project_star", { data: [{ starred: true }], error: null });
    const restore = forkDeps(mock);
    try {
      for (let i = 0; i < 30; i += 1) {
        const res = await starPOST(
          apiRequest("/api/projects/x/star", { method: "POST" }),
          routeContext({ id: PID })
        );
        assert.equal(res.status, 200);
      }
      const blocked = await starPOST(
        apiRequest("/api/projects/x/star", { method: "POST" }),
        routeContext({ id: PID })
      );
      assert.equal(blocked.status, 429);
      assert.ok(Number(blocked.headers.get("Retry-After")) >= 1);
    } finally { restore(); }
  });
});

describe("POST /api/projects/[id]/verify", () => {
  function verifySetup(options: {
    user?: any;
    adminConfig?: MockConfig;
    verifyResult?: any;
    verifyThrows?: boolean;
    onFallback?: boolean;
  } = {}) {
    const admin = adminMock(options.adminConfig ?? {});
    const verifyCalls: Array<{ code: string; options: any }> = [];
    const scheduled: Array<() => Promise<void> | void> = [];
    const warmups: Array<[number, number]> = [];
    const restore = stubServerDeps({
      createAdminClient: () => admin.client as never,
      getAuthenticatedUser: async () => options.user ?? null,
      verifyHybrid: async (code: string, verifyOptions: any) => {
        verifyCalls.push({ code, options: verifyOptions });
        if (options.onFallback) verifyOptions.onFallback?.();
        if (options.verifyThrows) throw new Error("verifier exploded");
        return options.verifyResult ?? {
          ok: true,
          accomplished: true,
          goals: [],
          errors: [],
          engine: "lean4-kernel",
        };
      },
      scheduleAfter: (task: () => Promise<void> | void) => {
        scheduled.push(task);
      },
      warmupRunnerIfDue: async (...args: [number, number]) => {
        warmups.push(args);
      },
    });
    return { admin, verifyCalls, scheduled, warmups, restore };
  }

  it("rate limits verification per IP after 25 per minute", async () => {
    const setup = verifySetup({ user: makeUser(OWNER_ID) });
    try {
      const ip = uniqueIp("verify-rl");
      const first = await verifyPOST(
        apiRequest("/api/projects/x/verify", { method: "POST", body: {}, ip }),
        routeContext({ id: PID })
      );
      assert.notEqual(first.status, 429);
      for (let i = 1; i < 25; i += 1) {
        const res = await verifyPOST(
          apiRequest("/api/projects/x/verify", { method: "POST", body: {}, ip }),
          routeContext({ id: PID })
        );
        assert.notEqual(res.status, 429);
      }
      const blocked = await verifyPOST(
        apiRequest("/api/projects/x/verify", { method: "POST", body: {}, ip }),
        routeContext({ id: PID })
      );
      assert.equal(blocked.status, 429);
      assert.ok(Number(blocked.headers.get("Retry-After")) >= 1);
      assert.equal(blocked.headers.get("Cache-Control"), "no-store, max-age=0");
    } finally { setup.restore(); }
  });

  it("returns 404 when the viewer cannot access the project", async () => {
    const setup = verifySetup({
      adminConfig: { project: { ...projectRow, visibility: "private" } },
    });
    try {
      const res = await verifyPOST(
        apiRequest("/api/projects/x/verify", { method: "POST", body: {}, ip: uniqueIp("v") }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 404);
      assert.equal(setup.verifyCalls.length, 0);
    } finally { setup.restore(); }
  });

  it("rejects malformed JSON, oversized bodies and invalid schemas", async () => {
    const setup = verifySetup({ user: makeUser(OWNER_ID) });
    try {
      const malformed = await verifyPOST(
        apiRequest("/api/projects/x/verify", { method: "POST", rawBody: "{", headers: { "content-type": "application/json" }, ip: uniqueIp("v") }),
        routeContext({ id: PID })
      );
      assert.equal(malformed.status, 400);

      const tooBig = await verifyPOST(
        apiRequest("/api/projects/x/verify", {
          method: "POST",
          body: { persist: true },
          headers: { "content-length": String(300 * 1024) },
          ip: uniqueIp("v"),
        }),
        routeContext({ id: PID })
      );
      assert.equal(tooBig.status, 413);

      for (const body of [
        { persist: "yes" },
        { files: [] },
        { files: [{ id: "f1", name: "bad.txt", content: "", order_index: 0 }] },
      ]) {
        const res = await verifyPOST(
          apiRequest("/api/projects/x/verify", { method: "POST", body, ip: uniqueIp("v") }),
          routeContext({ id: PID })
        );
        assert.equal(res.status, 400);
      }
      assert.equal(setup.verifyCalls.length, 0);
    } finally { setup.restore(); }
  });

  it("returns 400 when there are no files to verify", async () => {
    const setup = verifySetup({
      user: makeUser(OWNER_ID),
      adminConfig: { storedFiles: [] },
    });
    try {
      const res = await verifyPOST(
        apiRequest("/api/projects/x/verify", { method: "POST", body: {}, ip: uniqueIp("v") }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 400);
      const body = await readJson<any>(res);
      assert.match(body.error, /.lean/);
    } finally { setup.restore(); }
  });

  it("verifies stored files for the owner, persists the result and maps diagnostics", async () => {
    const setup = verifySetup({ user: makeUser(OWNER_ID) });
    try {
      const res = await verifyPOST(
        apiRequest("/api/projects/x/verify", { method: "POST", body: {}, ip: uniqueIp("v") }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      const body = await readJson<any>(res);
      assert.equal(body.ok, true);
      assert.equal(body.accomplished, true);
      assert.equal(body.persisted, true);
      assert.equal(body.isVerified, true);
      assert.equal(setup.verifyCalls.length, 1);
      assert.match(setup.verifyCalls[0].code, /-- \[borhan-file: Main\.lean\]/);
      assert.equal(setup.verifyCalls[0].options.mode, "community");
      assert.equal(setup.verifyCalls[0].options.timeoutMs, 12_000);
      assert.deepEqual(setup.admin.updates, [
        { is_verified: true, last_verified_engine: "lean4-kernel" },
      ]);
      const query = setup.admin.fromLog.find((e) => e.table === "project_files")!.query;
      assert.ok(query.ops.some((o) => o.op === "eq" && o.args[0] === "project_id" && o.args[1] === PID));
      assert.ok(query.ops.some((o) => o.op === "order" && o.args[0] === "order_index"));
    } finally { setup.restore(); }
  });

  it("returns mapped diagnostics and a primary error when verification fails", async () => {
    const setup = verifySetup({
      user: makeUser(OWNER_ID),
      verifyResult: {
        ok: false,
        accomplished: false,
        goals: [],
        engine: "local-fallback",
        errors: [{ line: 3, col: 5, message: "unknown tactic" }],
        error: { line: 3, messageFa: "خطای اثبات" },
      },
    });
    try {
      const res = await verifyPOST(
        apiRequest("/api/projects/x/verify", { method: "POST", body: {}, ip: uniqueIp("v") }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 200);
      const body = await readJson<any>(res);
      assert.equal(body.ok, false);
      assert.equal(body.persisted, true);
      assert.equal(body.isVerified, false);
      assert.deepEqual(body.diagnostics, [
        {
          fileId: "f1",
          fileName: "Main.lean",
          localLine: 2,
          bundledLine: 3,
          col: 5,
          message: "unknown tactic",
        },
      ]);
      assert.deepEqual(body.error, {
        fileId: "f1",
        fileName: "Main.lean",
        localLine: 2,
        bundledLine: 3,
        col: 1,
        message: "خطای اثبات",
      });
      assert.deepEqual(setup.admin.updates, [
        { is_verified: false, last_verified_engine: "local-fallback" },
      ]);
    } finally { setup.restore(); }
  });

  it("uses client files without persisting for guests and persist=false", async () => {
    const clientFile = {
      id: "c1",
      name: "Scratch.lean",
      content: "theorem s : True := by trivial",
      order_index: 0,
    };
    let setup = verifySetup({});
    try {
      const res = await verifyPOST(
        apiRequest("/api/projects/x/verify", {
          method: "POST",
          body: { files: [clientFile] },
          ip: uniqueIp("v"),
        }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 200);
      const body = await readJson<any>(res);
      assert.equal(body.persisted, false);
      assert.equal(body.isVerified, true);
      assert.match(setup.verifyCalls[0].code, /Scratch\.lean/);
      assert.equal(setup.admin.updates.length, 0);
    } finally { setup.restore(); }

    setup = verifySetup({ user: makeUser(OWNER_ID) });
    try {
      const res = await verifyPOST(
        apiRequest("/api/projects/x/verify", {
          method: "POST",
          body: { files: [clientFile], persist: false },
          ip: uniqueIp("v"),
        }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 200);
      const body = await readJson<any>(res);
      assert.equal(body.persisted, false);
      assert.match(setup.verifyCalls[0].code, /Scratch\.lean/);
      assert.equal(setup.admin.updates.length, 0);
    } finally { setup.restore(); }
  });

  it("skips persistence while the runner is warming up", async () => {
    const setup = verifySetup({
      user: makeUser(OWNER_ID),
      verifyResult: {
        ok: false,
        accomplished: false,
        goals: [],
        engine: "local-fallback",
        warmingUp: true,
      },
    });
    try {
      const res = await verifyPOST(
        apiRequest("/api/projects/x/verify", { method: "POST", body: {}, ip: uniqueIp("v") }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 200);
      const body = await readJson<any>(res);
      assert.equal(body.warmingUp, true);
      assert.equal(body.persisted, false);
      assert.equal(body.isVerified, true);
      assert.equal(setup.admin.updates.length, 0);
    } finally { setup.restore(); }
  });

  it("reports persisted=false and keeps the stored flag when the update fails", async () => {
    const setup = verifySetup({
      user: makeUser(OWNER_ID),
      adminConfig: { updateError: { message: "write failed" } },
      verifyResult: {
        ok: false,
        accomplished: false,
        goals: [],
        engine: "local-fallback",
      },
    });
    try {
      const res = await verifyPOST(
        apiRequest("/api/projects/x/verify", { method: "POST", body: {}, ip: uniqueIp("v") }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 200);
      const body = await readJson<any>(res);
      assert.equal(body.persisted, false);
      assert.equal(body.isVerified, true);
    } finally { setup.restore(); }
  });

  it("schedules a runner warm-up after falling back", async () => {
    const setup = verifySetup({
      user: makeUser(OWNER_ID),
      onFallback: true,
    });
    try {
      const res = await verifyPOST(
        apiRequest("/api/projects/x/verify", { method: "POST", body: {}, ip: uniqueIp("v") }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 200);
      assert.equal(setup.scheduled.length, 1);
      await setup.scheduled[0]();
      assert.deepEqual(setup.warmups, [[30_000, 15_000]]);
      assert.equal(setup.scheduled[1] === undefined, true);
    } finally { setup.restore(); }
  });

  it("returns 500 when loading stored files or verifying throws", async () => {
    let setup = verifySetup({
      user: makeUser(OWNER_ID),
      adminConfig: { filesError: { message: "load failed" } },
    });
    try {
      const res = await verifyPOST(
        apiRequest("/api/projects/x/verify", { method: "POST", body: {}, ip: uniqueIp("v") }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 500);
    } finally { setup.restore(); }

    setup = verifySetup({ user: makeUser(OWNER_ID), verifyThrows: true });
    try {
      const res = await verifyPOST(
        apiRequest("/api/projects/x/verify", { method: "POST", body: {}, ip: uniqueIp("v") }),
        routeContext({ id: PID })
      );
      assert.equal(res.status, 500);
    } finally { setup.restore(); }
  });
});
