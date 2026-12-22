import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { POST as answerPOST } from "@/app/api/community/answers/route";
import { PATCH as answerPATCH } from "@/app/api/community/answers/[id]/route";
import { POST as reportPOST } from "@/app/api/community/reports/route";
import { apiRequest, readJson, routeContext } from "../helpers/api";
import { createMockSupabase, type MockOp } from "../helpers/supabase";
import { makeUser, stubServerDeps } from "../helpers/server-deps";

const POST_ID = "11111111-1111-4111-8111-111111111111";
const ANSWER_ID = "22222222-2222-4222-8222-222222222222";
const USER_ID = "33333333-3333-4333-8333-333333333333";
const OTHER_USER = "44444444-4444-4444-8444-444444444444";

const insertedAnswer = {
  id: ANSWER_ID,
  post_id: POST_ID,
  author_id: USER_ID,
  body: "This is a helpful answer.",
  lean_code: null,
  is_proof_verified: false,
  upvotes_count: 0,
  created_at: "2025-01-01T00:00:00.000Z",
  updated_at: "2025-01-01T00:00:00.000Z",
};
const authorProfile = { display_name: "Sara", avatar_url: null, reputation: 12, role: "user" };

function answerDeps(options: {
  user?: any;
  post?: any;
  postError?: any;
  insert?: any;
  insertError?: any;
  profile?: any;
  verify?: any;
  update?: any;
  updateError?: any;
  existing?: any;
  viewerRole?: string;
  vote?: any;
} = {}) {
  const calls: { verify: any[]; scheduled: any[]; upserts: any[] } = { verify: [], scheduled: [], upserts: [] };
  const { client, fromLog } = createMockSupabase({
    from: {
      forum_posts: { data: "post" in options ? options.post : { id: POST_ID, is_closed: false }, error: options.postError ?? null },
      profiles: (ops: readonly MockOp[]) => {
        if (ops[0]?.op === "upsert") {
          calls.upserts.push(ops[0].args[0]);
          return { error: null };
        }
        const cols = String(ops[0]?.args[0] ?? "");
        if (cols === "role") return { data: options.viewerRole ? { role: options.viewerRole } : null, error: null };
        return { data: "profile" in options ? options.profile : authorProfile, error: null };
      },
      forum_answers: (ops: readonly MockOp[]) => {
        if (ops.some((o) => o.op === "insert")) {
          return { data: "insert" in options ? options.insert : insertedAnswer, error: options.insertError ?? null };
        }
        if (ops.some((o) => o.op === "update")) {
          return { data: "update" in options ? options.update : insertedAnswer, error: options.updateError ?? null };
        }
        return { data: "existing" in options ? options.existing : insertedAnswer, error: null };
      },
      forum_votes: { data: options.vote ?? null, error: null },
    },
  });
  const restore = stubServerDeps({
    getAuthenticatedUser: async () => ("user" in options ? options.user : makeUser(USER_ID)),
    createAdminClient: () => client as never,
    verifyHybrid: async (code: string, opts: any) => {
      calls.verify.push({ code, opts });
      return options.verify ?? { ok: true, accomplished: true };
    },
    scheduleAfter: (task: any) => { calls.scheduled.push(task); },
  });
  return { calls, restore, fromLog };
}

describe("POST /api/community/answers", () => {
  it("rejects cross-origin and unauthenticated requests", async () => {
    let d = answerDeps();
    try {
      const foreign = await answerPOST(apiRequest("/api/community/answers", {
        method: "POST", origin: "https://evil.test", body: { postId: POST_ID, body: "hello world" },
      }));
      assert.equal(foreign.status, 403);
      const foreignReferer = await answerPOST(apiRequest("/api/community/answers", {
        method: "POST", origin: null, headers: { referer: "https://evil.test/page" }, body: { postId: POST_ID, body: "hello world" },
      }));
      assert.equal(foreignReferer.status, 403);
    } finally { d.restore(); }

    d = answerDeps({ user: null });
    try {
      const unauth = await answerPOST(apiRequest("/api/community/answers", { method: "POST", body: { postId: POST_ID, body: "hello world" } }));
      assert.equal(unauth.status, 401);
    } finally { d.restore(); }
  });

  it("validates JSON, size and schema", async () => {
    const d = answerDeps();
    try {
      const badJson = await answerPOST(apiRequest("/api/community/answers", { method: "POST", rawBody: "{bad" }));
      assert.equal(badJson.status, 400);
      const big = await answerPOST(apiRequest("/api/community/answers", {
        method: "POST", rawBody: "{}", headers: { "content-length": "999999" },
      }));
      assert.equal(big.status, 413);
      for (const payload of [{}, { postId: "nope", body: "hello world" }, { postId: POST_ID, body: "ab" }]) {
        const res = await answerPOST(apiRequest("/api/community/answers", { method: "POST", body: payload }));
        assert.equal(res.status, 400);
        assert.ok((await readJson<{ error: string }>(res)).error.length > 0);
      }
    } finally { d.restore(); }
  });

  it("creates an answer and sanitizes empty lean code", async () => {
    const d = answerDeps();
    try {
      const res = await answerPOST(apiRequest("/api/community/answers", {
        method: "POST", body: { postId: POST_ID, body: "  This is a helpful answer.  ", leanCode: "   \n " },
      }));
      assert.equal(res.status, 201);
      const body = await readJson<any>(res);
      assert.equal(body.answer.id, ANSWER_ID);
      assert.equal(body.answer.author_name, "Sara");
      assert.equal(body.answer.author_reputation, 12);
      assert.equal(body.answer.viewer_voted, false);
      assert.equal(d.calls.verify.length, 0);
      assert.equal(d.calls.upserts.length, 1);
    } finally { d.restore(); }
  });

  it("verifies attached Lean code server-side and triggers warmup on fallback", async () => {
    const d = answerDeps({ verify: { ok: true, accomplished: false } });
    try {
      const res = await answerPOST(apiRequest("/api/community/answers", {
        method: "POST", body: { postId: POST_ID, body: "Proof attempt here", leanCode: "theorem t : True := by\n  trivial" },
      }));
      assert.equal(res.status, 201);
      const body = await readJson<any>(res);
      assert.equal(body.answer.is_proof_verified, false);
      assert.equal(d.calls.verify.length, 1);
      assert.equal(d.calls.verify[0].opts.mode, "community");
      assert.equal(d.calls.verify[0].opts.timeoutMs, 12000);
      d.calls.verify[0].opts.onFallback();
      assert.equal(d.calls.scheduled.length, 1);
    } finally { d.restore(); }

    const verified = answerDeps({ verify: { ok: true, accomplished: true }, insert: { ...insertedAnswer, is_proof_verified: true } });
    try {
      const res = await answerPOST(apiRequest("/api/community/answers", {
        method: "POST", body: { postId: POST_ID, body: "Proof attempt here", leanCode: "theorem t : True := by\n  trivial" },
      }));
      assert.equal((await readJson<any>(res)).answer.is_proof_verified, true);
      const insertOp = verified.fromLog
        .flatMap((entry) => entry.query.ops)
        .find((op) => op.op === "insert");
      assert.equal((insertOp?.args[0] as any).is_proof_verified, true);
      assert.equal((insertOp?.args[0] as any).lean_code, "theorem t : True := by\n  trivial");
    } finally { verified.restore(); }
  });

  it("enforces post existence, closed posts and insert failures", async () => {
    let d = answerDeps({ post: null });
    try {
      const missing = await answerPOST(apiRequest("/api/community/answers", { method: "POST", body: { postId: POST_ID, body: "hello world" } }));
      assert.equal(missing.status, 404);
    } finally { d.restore(); }

    d = answerDeps({ post: { id: POST_ID, is_closed: true } });
    try {
      const closed = await answerPOST(apiRequest("/api/community/answers", { method: "POST", body: { postId: POST_ID, body: "hello world" } }));
      assert.equal(closed.status, 403);
    } finally { d.restore(); }

    d = answerDeps({ insertError: { message: "secret-insert" } });
    try {
      const failed = await answerPOST(apiRequest("/api/community/answers", { method: "POST", body: { postId: POST_ID, body: "hello world" } }));
      assert.equal(failed.status, 500);
      assert.ok(!(await readJson<{ error: string }>(failed)).error.includes("secret-insert"));
    } finally { d.restore(); }
  });

  it("rate limits answer creation and lean verification", async () => {
    const d = answerDeps();
    try {
      for (let i = 0; i < 10; i += 1) {
        const res = await answerPOST(apiRequest("/api/community/answers", { method: "POST", body: {} }));
        assert.equal(res.status, 400);
      }
      const limited = await answerPOST(apiRequest("/api/community/answers", { method: "POST", body: { postId: POST_ID, body: "hello world" } }));
      assert.equal(limited.status, 429);
      assert.ok(Number(limited.headers.get("Retry-After")) >= 1);
    } finally { d.restore(); }

    const lean = answerDeps();
    try {
      for (let i = 0; i < 5; i += 1) {
        const res = await answerPOST(apiRequest("/api/community/answers", {
          method: "POST", body: { postId: POST_ID, body: "proof attempt", leanCode: "theorem t : True := by\n  trivial" },
        }));
        assert.equal(res.status, 201);
      }
      const limited = await answerPOST(apiRequest("/api/community/answers", {
        method: "POST", body: { postId: POST_ID, body: "proof attempt", leanCode: "theorem t : True := by\n  trivial" },
      }));
      assert.equal(limited.status, 429);
    } finally { lean.restore(); }
  });
});

describe("PATCH /api/community/answers/[id]", () => {
  it("rejects cross-origin, unauthenticated, invalid id and schema errors", async () => {
    let d = answerDeps();
    try {
      const foreign = await answerPATCH(apiRequest(`/api/community/answers/${ANSWER_ID}`, { method: "PATCH", origin: "https://evil.test", body: { body: "updated answer" } }), routeContext({ id: ANSWER_ID }));
      assert.equal(foreign.status, 403);
    } finally { d.restore(); }

    d = answerDeps({ user: null });
    try {
      const unauth = await answerPATCH(apiRequest(`/api/community/answers/${ANSWER_ID}`, { method: "PATCH", body: { body: "updated answer" } }), routeContext({ id: ANSWER_ID }));
      assert.equal(unauth.status, 401);
    } finally { d.restore(); }

    d = answerDeps();
    try {
      const invalidId = await answerPATCH(apiRequest("/api/community/answers/bad", { method: "PATCH", body: { body: "updated answer" } }), routeContext({ id: "bad" }));
      assert.equal(invalidId.status, 400);
      const badJson = await answerPATCH(apiRequest(`/api/community/answers/${ANSWER_ID}`, { method: "PATCH", rawBody: "{bad" }), routeContext({ id: ANSWER_ID }));
      assert.equal(badJson.status, 400);
      const badSchema = await answerPATCH(apiRequest(`/api/community/answers/${ANSWER_ID}`, { method: "PATCH", body: { body: "x" } }), routeContext({ id: ANSWER_ID }));
      assert.equal(badSchema.status, 400);
    } finally { d.restore(); }
  });

  it("returns 404 for missing answers and 403 for non-owner non-admin", async () => {
    let d = answerDeps({ existing: null });
    try {
      const missing = await answerPATCH(apiRequest(`/api/community/answers/${ANSWER_ID}`, { method: "PATCH", body: { body: "updated answer" } }), routeContext({ id: ANSWER_ID }));
      assert.equal(missing.status, 404);
    } finally { d.restore(); }

    d = answerDeps({ existing: { ...insertedAnswer, author_id: OTHER_USER }, viewerRole: "user" });
    try {
      const forbidden = await answerPATCH(apiRequest(`/api/community/answers/${ANSWER_ID}`, { method: "PATCH", body: { body: "updated answer" } }), routeContext({ id: ANSWER_ID }));
      assert.equal(forbidden.status, 403);
    } finally { d.restore(); }

    const admin = answerDeps({ existing: { ...insertedAnswer, author_id: OTHER_USER }, viewerRole: "admin" });
    try {
      const res = await answerPATCH(apiRequest(`/api/community/answers/${ANSWER_ID}`, { method: "PATCH", body: { body: "updated answer" } }), routeContext({ id: ANSWER_ID }));
      assert.equal(res.status, 200);
    } finally { admin.restore(); }
  });

  it("updates an answer, recomputes verification and reflects viewer vote", async () => {
    const updated = { ...insertedAnswer, body: "updated answer", lean_code: "theorem t : True := by\n  trivial", is_proof_verified: true };
    const d = answerDeps({ update: updated, vote: { id: "v1" }, verify: { ok: true, accomplished: true } });
    try {
      const res = await answerPATCH(apiRequest(`/api/community/answers/${ANSWER_ID}`, {
        method: "PATCH", body: { body: "updated answer", leanCode: "theorem t : True := by\n  trivial" },
      }), routeContext({ id: ANSWER_ID }));
      assert.equal(res.status, 200);
      const body = await readJson<any>(res);
      assert.equal(body.answer.body, "updated answer");
      assert.equal(body.answer.is_proof_verified, true);
      assert.equal(body.answer.viewer_voted, true);
      assert.equal(body.answer.author_name, "Sara");
      assert.equal(d.calls.verify.length, 1);
    } finally { d.restore(); }
  });

  it("returns 500 when update fails and leaks nothing", async () => {
    const d = answerDeps({ updateError: { message: "secret-update" } });
    try {
      const res = await answerPATCH(apiRequest(`/api/community/answers/${ANSWER_ID}`, { method: "PATCH", body: { body: "updated answer" } }), routeContext({ id: ANSWER_ID }));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret-update"));
    } finally { d.restore(); }
  });
});

describe("POST /api/community/reports", () => {
  function reportDeps(options: { user?: any; existing?: any; existingError?: any; insertError?: any } = {}) {
    const upserts: any[] = [];
    const { client } = createMockSupabase({
      from: {
        profiles: (ops: readonly MockOp[]) => {
          upserts.push(ops[0]?.args[0]);
          return { error: null };
        },
        forum_reports: (ops: readonly MockOp[]) => {
          if (ops.some((o) => o.op === "insert")) return { error: options.insertError ?? null };
          return { data: options.existing ?? null, error: options.existingError ?? null };
        },
      },
    });
    const restore = stubServerDeps({
      getAuthenticatedUser: async () => ("user" in options ? options.user : makeUser(USER_ID)),
      createAdminClient: () => client as never,
    });
    return { upserts, restore };
  }

  const validPayload = { targetType: "post", targetId: POST_ID, reason: "spam content" };

  it("rejects cross-origin, unauthenticated and invalid payloads", async () => {
    let d = reportDeps();
    try {
      const foreign = await reportPOST(apiRequest("/api/community/reports", { method: "POST", origin: "https://evil.test", body: validPayload }));
      assert.equal(foreign.status, 403);
    } finally { d.restore(); }

    d = reportDeps({ user: null });
    try {
      const unauth = await reportPOST(apiRequest("/api/community/reports", { method: "POST", body: validPayload }));
      assert.equal(unauth.status, 401);
    } finally { d.restore(); }

    d = reportDeps();
    try {
      const badJson = await reportPOST(apiRequest("/api/community/reports", { method: "POST", rawBody: "{bad" }));
      assert.equal(badJson.status, 400);
      for (const payload of [{}, { ...validPayload, targetType: "user" }, { ...validPayload, targetId: "x" }, { ...validPayload, reason: "ab" }]) {
        const res = await reportPOST(apiRequest("/api/community/reports", { method: "POST", body: payload }));
        assert.equal(res.status, 400);
      }
    } finally { d.restore(); }
  });

  it("creates reports, rejects duplicates and maps backend failures", async () => {
    let d = reportDeps();
    try {
      const res = await reportPOST(apiRequest("/api/community/reports", { method: "POST", body: validPayload }));
      assert.equal(res.status, 201);
      assert.deepEqual(await readJson(res), { ok: true });
      assert.equal(d.upserts.length, 1);
    } finally { d.restore(); }

    d = reportDeps({ existing: { id: "r1" } });
    try {
      const dup = await reportPOST(apiRequest("/api/community/reports", { method: "POST", body: validPayload }));
      assert.equal(dup.status, 409);
    } finally { d.restore(); }

    d = reportDeps({ existingError: { message: "db down" } });
    try {
      const err = await reportPOST(apiRequest("/api/community/reports", { method: "POST", body: validPayload }));
      assert.equal(err.status, 500);
      assert.ok(!(await readJson<{ error: string }>(err)).error.includes("db down"));
    } finally { d.restore(); }

    d = reportDeps({ insertError: { code: "23505", message: "dup" } });
    try {
      const race = await reportPOST(apiRequest("/api/community/reports", { method: "POST", body: validPayload }));
      assert.equal(race.status, 409);
    } finally { d.restore(); }

    d = reportDeps({ insertError: { code: "99999", message: "secret-insert" } });
    try {
      const err = await reportPOST(apiRequest("/api/community/reports", { method: "POST", body: validPayload }));
      assert.equal(err.status, 500);
      assert.ok(!(await readJson<{ error: string }>(err)).error.includes("secret-insert"));
    } finally { d.restore(); }
  });

  it("rate limits report submissions", async () => {
    const d = reportDeps();
    try {
      for (let i = 0; i < 10; i += 1) {
        const res = await reportPOST(apiRequest("/api/community/reports", { method: "POST", body: {} }));
        assert.equal(res.status, 400);
      }
      const limited = await reportPOST(apiRequest("/api/community/reports", { method: "POST", body: validPayload }));
      assert.equal(limited.status, 429);
      assert.ok(Number(limited.headers.get("Retry-After")) >= 1);
    } finally { d.restore(); }
  });
});
