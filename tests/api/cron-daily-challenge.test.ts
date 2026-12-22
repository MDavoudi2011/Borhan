import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GET } from "@/app/api/cron/daily-challenge/route";
import { getTehranDateString } from "@/lib/date";
import { apiRequest, readJson } from "../helpers/api";
import { createMockSupabase, type MockOp } from "../helpers/supabase";
import { stubServerDeps } from "../helpers/server-deps";

const generated = {
  title: "Generated title",
  summary: "summary",
  statement: "statement",
  difficulty: "easy",
  starter_code: "theorem t : True := by\n  sorry",
  solution_code: "theorem t : True := by\n  trivial",
};

function cronMock(options: {
  existing?: unknown;
  existingError?: unknown;
  recent?: unknown;
  insert?: unknown;
  insertError?: unknown;
  concurrent?: unknown;
} = {}) {
  const { client, fromLog } = createMockSupabase({
    from: {
      daily_challenges: (ops: readonly MockOp[]) => {
        const insertOp = ops.find((o) => o.op === "insert");
        if (insertOp) {
          return { data: "insert" in options ? options.insert : { id: "new-id", title: generated.title, challenge_date: getTehranDateString() }, error: options.insertError ?? null };
        }
        if (ops.some((o) => o.op === "order")) {
          return { data: "recent" in options ? options.recent : [], error: null };
        }
        const selectCols = String(ops[0]?.args[0] ?? "");
        if (selectCols.includes("challenge_date")) {
          return { data: options.concurrent ?? null, error: null };
        }
        return { data: "existing" in options ? options.existing : null, error: options.existingError ?? null };
      },
    },
  });
  return { client, fromLog };
}

function runCron(options: {
  auth?: boolean;
  mock?: ReturnType<typeof cronMock>;
  generate?: any;
} = {}) {
  const mock = options.mock ?? cronMock();
  const generatedCalls: any[] = [];
  const restore = stubServerDeps({
    isAuthorizedCronRequest: () => options.auth ?? true,
    createAdminClient: () => mock.client as never,
    generateDailyChallengeWithRetry: async (...args: any[]) => {
      generatedCalls.push(args);
      if (options.generate) return options.generate(...args);
      return { challenge: generated, source: "gemini", modelUsed: "gemini-3.5-flash-lite", attempts: 1, warnings: [] };
    },
  });
  return { mock, generatedCalls, restore };
}

describe("GET /api/cron/daily-challenge", () => {
  it("rejects unauthorized requests with 401 and no-store", async () => {
    const { restore } = runCron({ auth: false });
    try {
      const res = await GET(apiRequest("/api/cron/daily-challenge"));
      assert.equal(res.status, 401);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      assert.deepEqual(await readJson(res), { error: "Unauthorized" });
    } finally {
      restore();
    }
  });

  it("uses real CRON_SECRET bearer authorization", async () => {
    const previous = process.env.CRON_SECRET;
    process.env.CRON_SECRET = "cron-secret-test";
    const { restore } = runCron({ auth: true });
    try {
      const original = (await import("@/lib/cron/auth")).isAuthorizedCronRequest;
      const { serverDeps } = await import("@/lib/server-deps");
      serverDeps.isAuthorizedCronRequest = original;
      const noAuth = await GET(apiRequest("/api/cron/daily-challenge", { headers: { authorization: "Bearer wrong" } }));
      assert.equal(noAuth.status, 401);
      const ok = await GET(apiRequest("/api/cron/daily-challenge", { headers: { authorization: "Bearer cron-secret-test" } }));
      assert.equal(ok.status, 201);
    } finally {
      restore();
      if (previous === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = previous;
    }
  });

  it("returns already_exists when today's challenge exists", async () => {
    const today = getTehranDateString();
    const mock = cronMock({ existing: { id: "c1", title: "Existing" } });
    const { restore, generatedCalls } = runCron({ mock });
    try {
      const res = await GET(apiRequest("/api/cron/daily-challenge"));
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      assert.deepEqual(await readJson(res), {
        status: "already_exists",
        challengeDate: today,
        id: "c1",
        title: "Existing",
      });
      assert.equal(generatedCalls.length, 0);
      assert.ok(mock.fromLog[0].query.ops.some((o) => o.op === "eq" && o.args[0] === "challenge_date" && o.args[1] === today));
    } finally {
      restore();
    }
  });

  it("returns 500 when existing lookup fails without leaking errors", async () => {
    const { restore } = runCron({ mock: cronMock({ existingError: { message: "secret-db" } }) });
    try {
      const res = await GET(apiRequest("/api/cron/daily-challenge"));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret-db"));
    } finally {
      restore();
    }
  });

  it("creates today's challenge with recent titles passed to generator", async () => {
    const today = getTehranDateString();
    const mock = cronMock({ recent: [{ title: "Old 1" }, { title: "Old 2" }] });
    const { restore, generatedCalls } = runCron({ mock });
    try {
      const res = await GET(apiRequest("/api/cron/daily-challenge"));
      assert.equal(res.status, 201);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      assert.deepEqual(await readJson(res), {
        status: "created",
        id: "new-id",
        challengeDate: today,
        title: generated.title,
        source: "gemini",
        modelUsed: "gemini-3.5-flash-lite",
        attempts: 1,
      });
      assert.deepEqual(generatedCalls[0], [["Old 1", "Old 2"], today]);
      const insertQuery = mock.fromLog.find((entry) => entry.query.ops.some((o) => o.op === "insert"));
      const inserted = insertQuery?.query.ops.find((o) => o.op === "insert")?.args[0] as any;
      assert.equal(inserted.challenge_date, today);
      assert.equal(inserted.xp_reward, 50);
      assert.equal(inserted.steps, null);
      assert.equal(inserted.starter_code, generated.starter_code);
    } finally {
      restore();
    }
  });

  it("persists deterministic fallback challenges when AI fails", async () => {
    const mock = cronMock();
    const { restore } = runCron({
      mock,
      generate: async () => ({ challenge: generated, source: "fallback", attempts: 3, warnings: ["ai down"] }),
    });
    try {
      const res = await GET(apiRequest("/api/cron/daily-challenge"));
      assert.equal(res.status, 201);
      const body = await readJson<any>(res);
      assert.equal(body.status, "created");
      assert.equal(body.source, "fallback");
      assert.equal(body.modelUsed, undefined);
    } finally {
      restore();
    }
  });

  it("handles race insert 23505 as already_exists and other insert errors as 500", async () => {
    const today = getTehranDateString();
    const race = cronMock({
      insertError: { code: "23505", message: "duplicate" },
      concurrent: { id: "race-id", title: "Race", challenge_date: today },
    });
    let run = runCron({ mock: race });
    try {
      const res = await GET(apiRequest("/api/cron/daily-challenge"));
      assert.equal(res.status, 200);
      assert.deepEqual(await readJson(res), {
        status: "already_exists",
        challengeDate: today,
        id: "race-id",
        title: "Race",
      });
    } finally {
      run.restore();
    }

    const raceNoRow = cronMock({ insertError: { code: "23505", message: "duplicate" }, concurrent: null });
    run = runCron({ mock: raceNoRow });
    try {
      const res = await GET(apiRequest("/api/cron/daily-challenge"));
      assert.equal(res.status, 500);
    } finally {
      run.restore();
    }

    const broken = cronMock({ insertError: { code: "99999", message: "secret-insert" } });
    run = runCron({ mock: broken });
    try {
      const res = await GET(apiRequest("/api/cron/daily-challenge"));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret-insert"));
    } finally {
      run.restore();
    }
  });

  it("returns 500 internal server error when generator throws", async () => {
    const { restore } = runCron({
      generate: async () => { throw new Error("secret-ai"); },
    });
    try {
      const res = await GET(apiRequest("/api/cron/daily-challenge"));
      assert.equal(res.status, 500);
      assert.deepEqual(await readJson(res), { error: "Internal server error" });
    } finally {
      restore();
    }
  });
});
