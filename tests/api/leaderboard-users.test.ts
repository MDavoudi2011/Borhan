import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GET as leaderboardGET } from "@/app/api/leaderboard/route";
import { GET as userGET } from "@/app/api/users/[id]/route";
import { apiRequest, readJson, routeContext } from "../helpers/api";
import { createMockSupabase, type MockOp } from "../helpers/supabase";
import { makeUser, stubServerDeps } from "../helpers/server-deps";

const entryRow = {
  user_id: "u1",
  display_name: "Sara",
  avatar_url: "https://example.test/a.png",
  xp: 120,
  streak: 4,
  reputation: 9,
  posts_count: 2,
  answers_count: 3,
  rank: "1",
};

describe("GET /api/leaderboard", () => {
  it("returns projected entries for default xp category with public cache headers", async () => {
    const { client, rpcLog } = createMockSupabase({
      rpc: {
        get_leaderboard_entries: { data: [entryRow], error: null },
      },
    });
    const restore = stubServerDeps({
      createAdminClient: () => client as never,
      getAuthenticatedUser: async () => null,
    });
    try {
      const res = await leaderboardGET(apiRequest("/api/leaderboard"));
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("Cache-Control"), "public, s-maxage=15, stale-while-revalidate=30");
      const body = await readJson<{ entries: any[]; myRank: any }>(res);
      assert.deepEqual(body.entries, [
        {
          user_id: "u1",
          display_name: "Sara",
          avatar_url: "https://example.test/a.png",
          xp: 120,
          streak: 4,
          reputation: 9,
          posts_count: 2,
          answers_count: 3,
          rank: 1,
        },
      ]);
      assert.equal(body.myRank, null);
      assert.equal(rpcLog[0].name, "get_leaderboard_entries");
      assert.deepEqual(rpcLog[0].args, { p_category: "xp", p_limit: 50 });
    } finally {
      restore();
    }
  });

  it("normalizes category and limit, and returns myRank for authenticated users", async () => {
    const { client, rpcLog } = createMockSupabase({
      rpc: {
        get_leaderboard_entries: { data: [], error: null },
        get_my_leaderboard_entry: { data: [{ ...entryRow, rank: 7 }], error: null },
      },
    });
    const restore = stubServerDeps({
      createAdminClient: () => client as never,
      getAuthenticatedUser: async () => makeUser("22222222-2222-4222-8222-222222222222"),
    });
    try {
      const res = await leaderboardGET(apiRequest("/api/leaderboard?category=community&limit=500"));
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("Cache-Control"), "private, no-store");
      const body = await readJson<{ entries: any[]; myRank: any }>(res);
      assert.deepEqual(body.entries, []);
      assert.equal(body.myRank.rank, 7);
      assert.deepEqual(rpcLog[0].args, { p_category: "community", p_limit: 100 });
      assert.deepEqual(rpcLog[1].args, {
        p_category: "community",
        p_user_id: "22222222-2222-4222-8222-222222222222",
      });

      await leaderboardGET(apiRequest("/api/leaderboard?category=streak&limit=abc"));
      assert.deepEqual(rpcLog[2].args, { p_category: "streak", p_limit: 50 });

      await leaderboardGET(apiRequest("/api/leaderboard?category=bogus&limit=-5"));
      assert.deepEqual(rpcLog[4].args, { p_category: "xp", p_limit: 1 });
    } finally {
      restore();
    }
  });

  it("returns empty entries when RPC data is null", async () => {
    const { client } = createMockSupabase({
      rpc: { get_leaderboard_entries: { data: null, error: null } },
    });
    const restore = stubServerDeps({
      createAdminClient: () => client as never,
      getAuthenticatedUser: async () => null,
    });
    try {
      const res = await leaderboardGET(apiRequest("/api/leaderboard"));
      assert.equal(res.status, 200);
      assert.deepEqual(await readJson(res), { entries: [], myRank: null });
    } finally {
      restore();
    }
  });

  it("returns 500 without leaking internal errors on RPC failure", async () => {
    const { client } = createMockSupabase({
      rpc: { get_leaderboard_entries: { data: null, error: { message: "secret-db-error" } } },
    });
    const restore = stubServerDeps({
      createAdminClient: () => client as never,
      getAuthenticatedUser: async () => null,
    });
    try {
      const res = await leaderboardGET(apiRequest("/api/leaderboard"));
      assert.equal(res.status, 500);
      const body = await readJson<{ error: string }>(res);
      assert.ok(!body.error.includes("secret-db-error"));
    } finally {
      restore();
    }
  });

  it("returns 500 when my-rank RPC fails or admin client throws", async () => {
    const { client } = createMockSupabase({
      rpc: {
        get_leaderboard_entries: { data: [], error: null },
        get_my_leaderboard_entry: { data: null, error: { message: "boom" } },
      },
    });
    const restore = stubServerDeps({
      createAdminClient: () => client as never,
      getAuthenticatedUser: async () => makeUser(),
    });
    try {
      const res = await leaderboardGET(apiRequest("/api/leaderboard"));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("boom"));
    } finally {
      restore();
    }

    const restore2 = stubServerDeps({
      createAdminClient: () => { throw new Error("secret-init"); },
      getAuthenticatedUser: async () => null,
    });
    try {
      const res = await leaderboardGET(apiRequest("/api/leaderboard"));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret-init"));
    } finally {
      restore2();
    }
  });
});

const USER_ID = "33333333-3333-4333-8333-333333333333";
const profileRow = {
  id: USER_ID,
  display_name: "Ali",
  avatar_url: null,
  xp: 50,
  streak: 2,
  reputation: 8,
  role: "user",
  created_at: "2025-01-01T00:00:00.000Z",
};
const projectRow = {
  id: "p1",
  owner_id: USER_ID,
  slug: "my-project",
  title: "My project",
  summary: "s",
  visibility: "public",
  tags: ["logic"],
  forked_from_id: null,
  is_verified: true,
  last_verified_engine: "kernel",
  stars_count: 5,
  forks_count: 1,
  comments_count: 2,
  files_count: 1,
  declarations_count: 3,
  created_at: "2025-01-02T00:00:00.000Z",
  updated_at: "2025-01-03T00:00:00.000Z",
};
const recentPost = {
  id: "post1",
  title: "Help",
  post_type: "question",
  upvotes_count: 1,
  answers_count: 2,
  accepted_answer_id: null,
  created_at: "2025-01-04T00:00:00.000Z",
};

function profileMock(overrides: {
  profile?: unknown;
  profileError?: unknown;
  projects?: unknown;
  projectsError?: unknown;
  postsCount?: number;
  answersCount?: number;
} = {}) {
  const { client, fromLog } = createMockSupabase({
    from: {
      profiles: { data: "profile" in overrides ? overrides.profile : profileRow, error: overrides.profileError ?? null },
      projects: (ops: readonly MockOp[]) => {
        if (ops.some((o) => o.op === "limit")) {
          return { data: "projects" in overrides ? overrides.projects : [projectRow], error: overrides.projectsError ?? null };
        }
        return { data: [{ stars_count: 2 }, { stars_count: 3 }], error: null, count: 2 };
      },
      forum_posts: (ops: readonly MockOp[]) => {
        if (ops.some((o) => o.op === "limit")) return { data: [recentPost], error: null };
        return { data: null, error: null, count: overrides.postsCount ?? 4 };
      },
      forum_answers: () => ({ data: null, error: null, count: overrides.answersCount ?? 5 }),
      project_stars: { data: [{ project_id: "p1" }], error: null },
    },
  });
  return { client, fromLog };
}

describe("GET /api/users/[id]", () => {
  it("returns public profile bundle with stats, projects and recent posts", async () => {
    const { client } = profileMock();
    const restore = stubServerDeps({
      createAdminClient: () => client as never,
      getAuthenticatedUser: async () => makeUser("44444444-4444-4444-8444-444444444444"),
    });
    try {
      const res = await userGET(apiRequest(`/api/users/${USER_ID}`), routeContext({ id: USER_ID }));
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("Cache-Control"), "no-store, max-age=0");
      const body = await readJson<any>(res);
      assert.equal(body.profile.id, USER_ID);
      assert.equal(body.profile.email, undefined);
      assert.deepEqual(body.stats, { projects_count: 2, total_stars: 5, posts_count: 4, answers_count: 5 });
      assert.equal(body.projects.length, 1);
      assert.equal(body.projects[0].viewer_starred, true);
      assert.equal(body.projects[0].owner.id, USER_ID);
      assert.deepEqual(body.recent_posts, [recentPost]);
    } finally {
      restore();
    }
  });

  it("returns 404 for invalid uuid and unknown user", async () => {
    const restore = stubServerDeps({
      createAdminClient: () => { throw new Error("should not be called"); },
      getAuthenticatedUser: async () => null,
    });
    try {
      const invalid = await userGET(apiRequest("/api/users/not-a-uuid"), routeContext({ id: "not-a-uuid" }));
      assert.equal(invalid.status, 404);
      assert.ok((await readJson<{ error: string }>(invalid)).error.length > 0);
    } finally {
      restore();
    }

    const { client } = profileMock({ profile: null });
    const restore2 = stubServerDeps({
      createAdminClient: () => client as never,
      getAuthenticatedUser: async () => null,
    });
    try {
      const missing = await userGET(apiRequest(`/api/users/${USER_ID}`), routeContext({ id: USER_ID }));
      assert.equal(missing.status, 404);
    } finally {
      restore2();
    }

    const { client: errClient } = profileMock({ profile: null, profileError: { message: "db down" } });
    const restore3 = stubServerDeps({
      createAdminClient: () => errClient as never,
      getAuthenticatedUser: async () => null,
    });
    try {
      const errRes = await userGET(apiRequest(`/api/users/${USER_ID}`), routeContext({ id: USER_ID }));
      assert.equal(errRes.status, 404);
      assert.ok(!(await readJson<{ error: string }>(errRes)).error.includes("db down"));
    } finally {
      restore3();
    }
  });

  it("filters private projects and handles guests, empty data and Supabase errors", async () => {
    const { client, fromLog } = profileMock({ projects: [] });
    const restore = stubServerDeps({
      createAdminClient: () => client as never,
      getAuthenticatedUser: async () => null,
    });
    try {
      const res = await userGET(apiRequest(`/api/users/${USER_ID}`), routeContext({ id: USER_ID }));
      assert.equal(res.status, 200);
      const body = await readJson<any>(res);
      assert.deepEqual(body.projects, []);
      assert.equal(body.stats.total_stars, 5);
      const projectsCall = fromLog.find((entry) => entry.table === "projects");
      assert.ok(projectsCall?.query.ops.some((o) => o.op === "eq" && o.args[0] === "visibility" && o.args[1] === "public"));
      assert.ok(!fromLog.some((entry) => entry.table === "project_stars"));
    } finally {
      restore();
    }

    const { client: errClient } = profileMock({ projects: null, projectsError: { message: "x" } });
    const restore2 = stubServerDeps({
      createAdminClient: () => errClient as never,
      getAuthenticatedUser: async () => null,
    });
    try {
      const res = await userGET(apiRequest(`/api/users/${USER_ID}`), routeContext({ id: USER_ID }));
      assert.equal(res.status, 200);
      const body = await readJson<any>(res);
      assert.deepEqual(body.projects, []);
    } finally {
      restore2();
    }

    const restore3 = stubServerDeps({
      createAdminClient: () => { throw new Error("secret"); },
      getAuthenticatedUser: async () => null,
    });
    try {
      const res = await userGET(apiRequest(`/api/users/${USER_ID}`), routeContext({ id: USER_ID }));
      assert.equal(res.status, 500);
      assert.ok(!(await readJson<{ error: string }>(res)).error.includes("secret"));
    } finally {
      restore3();
    }
  });
});
