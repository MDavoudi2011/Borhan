import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  MAX_PROJECT_FILES,
  MAX_PROJECT_FILE_BYTES,
  PROJECT_TAG_SLUGS,
  createProjectCommentSchema,
  createProjectSchema,
  generateProjectSlug,
  hasDuplicateFileNames,
  isUuid,
  projectFileNameSchema,
  projectFileInputSchema,
  updateProjectSchema,
  verifyProjectRequestSchema,
} from "@/lib/projects/schemas";
import {
  bundleProjectFiles,
  mapDiagnosticLineToFile,
  sortProjectFilesForBundle,
} from "@/lib/projects/lean-bundler";
import { analyzeProjectProofs } from "@/lib/projects/proof-analyzer";
import {
  buildProjectDetailBundle,
  fallbackOwner,
  getViewerRole,
  loadForkedFromSummary,
  loadProjectCommentsPage,
  loadProjectOwnerMap,
  resolveProjectByIdOrSlug,
} from "@/lib/projects/server-helpers";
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
import { setClientFactoryForTests } from "@/lib/supabase/client";
import { setupDom } from "../setup/dom";
import { createMockSupabase } from "../helpers/supabase";
import { stubServerDeps } from "../helpers/server-deps";

const UUID = "11111111-1111-4111-8111-111111111111";
const originalFetch = globalThis.fetch;

afterEach(() => {
  setClientFactoryForTests(null);
  globalThis.fetch = originalFetch;
  clearAppCachePrefix("projects:");
  clearAppCachePrefix("project:");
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

describe("project schemas", () => {
  it("validates filenames and file input bounds", () => {
    assert.equal(projectFileNameSchema.parse("  Main.lean  "), "Main.lean");
    for (const bad of ["Main", "has space.lean", ".hidden.lean", "-bad.lean", "a".repeat(40) + ".lean", "x/../y.lean"]) {
      const parsed = projectFileNameSchema.safeParse(bad);
      assert.equal(parsed.success, false, `expected ${bad} to be rejected`);
    }
    assert.equal(projectFileNameSchema.safeParse("Proof_1.lean").success, true);
    assert.equal(projectFileNameSchema.safeParse("a-b.c.lean").success, true);

    const file = projectFileInputSchema.parse({ name: "Main.lean", content: "theorem t : True := by\n  trivial" });
    assert.equal(file.order_index, 0);
    assert.equal(projectFileInputSchema.safeParse({ name: "Main.lean", content: "x", order_index: -1 }).success, false);
    assert.equal(projectFileInputSchema.safeParse({ name: "Main.lean", content: "x", order_index: 101 }).success, false);
    assert.equal(projectFileInputSchema.safeParse({ name: "Main.lean", content: "x".repeat(MAX_PROJECT_FILE_BYTES + 1) }).success, false);
  });

  it("applies create defaults and rejects invalid payloads", () => {
    const parsed = createProjectSchema.parse({ title: "  My Project  " });
    assert.equal(parsed.title, "My Project");
    assert.equal(parsed.summary, "");
    assert.equal(parsed.visibility, "public");
    assert.deepEqual(parsed.tags, []);
    assert.equal(parsed.templateId, "math-theorem");

    assert.equal(createProjectSchema.safeParse({ title: "ab" }).success, false);
    assert.equal(createProjectSchema.safeParse({ title: "x".repeat(121) }).success, false);
    assert.equal(createProjectSchema.safeParse({ title: "abc", summary: "x".repeat(241) }).success, false);
    assert.equal(createProjectSchema.safeParse({ title: "abc", visibility: "shared" }).success, false);
    assert.equal(createProjectSchema.safeParse({ title: "abc", tags: ["logic", "algebra", "induction", "analysis"] }).success, false);
    assert.equal(createProjectSchema.safeParse({ title: "abc", tags: ["unknown"] }).success, false);
    assert.equal(createProjectSchema.safeParse({ title: "abc", templateId: "other" }).success, false);
    assert.equal(createProjectSchema.safeParse({ title: "abc", tags: ["logic"], templateId: "empty" }).success, true);
    assert.deepEqual([...PROJECT_TAG_SLUGS].length, 8);
  });

  it("validates update, verify and comment payloads", () => {
    assert.equal(updateProjectSchema.parse({}).files, undefined);
    const withFiles = updateProjectSchema.parse({
      title: "  Updated  ",
      files: [{ name: "Main.lean", content: "x" }],
    });
    assert.equal(withFiles.title, "Updated");
    assert.equal(withFiles.files?.length, 1);
    assert.equal(updateProjectSchema.safeParse({ files: [] }).success, false);
    assert.equal(
      updateProjectSchema.safeParse({
        files: Array.from({ length: MAX_PROJECT_FILES + 1 }, (_, i) => ({ name: `F${i}.lean`, content: "x" })),
      }).success,
      false
    );
    assert.equal(updateProjectSchema.safeParse({ notes_md: "x".repeat(24_001) }).success, false);

    const verify = verifyProjectRequestSchema.parse({});
    assert.equal(verify.persist, true);
    assert.equal(verifyProjectRequestSchema.parse({ persist: false }).persist, false);
    assert.equal(verifyProjectRequestSchema.safeParse({ files: [{ name: "Main.lean", content: "x" }] }).success, false);
    assert.equal(
      verifyProjectRequestSchema.safeParse({ files: [{ id: "f1", name: "Main.lean", content: "x" }] }).success,
      true
    );

    assert.equal(createProjectCommentSchema.parse({ body: "  nice  " }).body, "nice");
    assert.equal(createProjectCommentSchema.safeParse({ body: "x" }).success, false);
    assert.equal(createProjectCommentSchema.safeParse({ body: "x".repeat(6001) }).success, false);
  });

  it("validates uuids, slugs and duplicate names", () => {
    assert.equal(isUuid(UUID), true);
    assert.equal(isUuid(` ${UUID.toUpperCase()} `), true);
    assert.equal(isUuid("nope"), false);
    assert.equal(isUuid(""), false);

    const slug = generateProjectSlug("  My Great_Project!!  ");
    assert.match(slug, /^my-great-project-[a-z0-9]{1,6}$/);
    assert.ok(generateProjectSlug("سلام").startsWith("lean-project-"));
    assert.ok(generateProjectSlug("ab").startsWith("lean-project-"));
    assert.ok(generateProjectSlug("a".repeat(80)).length <= 48 + 7);

    assert.equal(hasDuplicateFileNames([{ name: "A.lean" }, { name: "a.LEAN" }]), true);
    assert.equal(hasDuplicateFileNames([{ name: "A.lean" }, { name: "B.lean" }]), false);
    assert.equal(hasDuplicateFileNames([]), false);
  });
});

describe("lean bundler", () => {
  const files = [
    { id: "c", name: "C.lean", content: "c", order_index: 2 },
    { id: "b", name: "Main.lean", content: "main", order_index: 1 },
    { id: "a", name: "A.lean", content: "a", order_index: 1 },
    { id: "z", name: "Z.lean", content: "z", order_index: 0 },
  ];

  it("sorts by order index, keeps Main.lean tied after siblings", () => {
    assert.deepEqual(sortProjectFilesForBundle(files).map((f) => f.id), ["z", "a", "b", "c"]);
    const copy = [...files];
    sortProjectFilesForBundle(files);
    assert.deepEqual(files, copy);
  });

  it("bundles headers, line ranges and blank separators", () => {
    const result = bundleProjectFiles([
      { id: "a", name: "A.lean", content: "line1\r\nline2\n\n", order_index: 0 },
      { id: "b", name: "Main.lean", content: "", order_index: 1 },
    ]);
    assert.equal(result.bundledCode, "-- [borhan-file: A.lean]\nline1\nline2\n\n-- [borhan-file: Main.lean]\n");
    assert.deepEqual(result.fileLineRanges, [
      { fileId: "a", fileName: "A.lean", headerLine: 1, startLine: 2, endLine: 3 },
      { fileId: "b", fileName: "Main.lean", headerLine: 5, startLine: 6, endLine: 6 },
    ]);
  });

  it("maps bundled diagnostics back to files with clamps", () => {
    const ranges = bundleProjectFiles([
      { id: "a", name: "A.lean", content: "a1\na2", order_index: 0 },
      { id: "b", name: "B.lean", content: "b1", order_index: 1 },
    ]).fileLineRanges;
    assert.deepEqual(mapDiagnosticLineToFile(1, ranges), { fileId: "a", fileName: "A.lean", localLine: 1 });
    assert.deepEqual(mapDiagnosticLineToFile(3, ranges), { fileId: "a", fileName: "A.lean", localLine: 2 });
    assert.deepEqual(mapDiagnosticLineToFile(5, ranges), { fileId: "b", fileName: "B.lean", localLine: 1 });
    assert.deepEqual(mapDiagnosticLineToFile(0, ranges), { fileId: "a", fileName: "A.lean", localLine: 1 });
    assert.deepEqual(mapDiagnosticLineToFile(4, ranges), { fileId: "a", fileName: "A.lean", localLine: 2 });
    assert.deepEqual(mapDiagnosticLineToFile(99, ranges), { fileId: "b", fileName: "B.lean", localLine: 1 });
    assert.deepEqual(mapDiagnosticLineToFile(7, []), { fileId: "", fileName: "Main.lean", localLine: 7 });
  });
});

describe("proof analyzer", () => {
  it("extracts declarations, sorry flags, comments and dependencies", () => {
    const files = [
      {
        id: "f1",
        name: "Main.lean",
        order_index: 0,
        content: [
          "/- theorem ignored : False -/",
          "def base : Nat := 1",
          "lemma helper (n : Nat) : n = n := by",
          "  rfl",
          "",
          "theorem uses (n : Nat) : n = n := by",
          "  exact helper n",
          "",
          "theorem unfinished : 1 = 1 := by",
          "  sorry",
          "example : True := by",
          "  admit",
          "axiom evil : False",
        ].join("\n"),
      },
    ];
    const graph = analyzeProjectProofs(files);
    assert.equal(graph.summary.total, 5);
    assert.equal(graph.summary.theorems, 3);
    assert.equal(graph.summary.lemmas, 1);
    assert.equal(graph.summary.defs, 1);
    assert.equal(graph.summary.withSorry, 2);
    assert.deepEqual(graph.nodes.map((n) => n.name), ["base", "helper", "uses", "unfinished", "example_1"]);
    assert.deepEqual(graph.nodes.map((n) => n.kind), ["def", "lemma", "theorem", "theorem", "example"]);
    const uses = graph.nodes.find((n) => n.name === "uses")!;
    const helper = graph.nodes.find((n) => n.name === "helper")!;
    assert.ok(uses.dependencies.includes(helper.id));
    assert.ok(helper.dependents.includes(uses.id));
    assert.equal(uses.depth, 1);
    assert.equal(helper.depth, 0);
    assert.ok(graph.edges.some((e) => e.fromId === helper.id && e.toId === uses.id));
    assert.equal(graph.width >= 420, true);
    assert.equal(graph.height >= 260, true);
    for (const node of graph.nodes) {
      assert.ok(node.x >= 0 && node.y >= 0);
      assert.ok(node.signature.length <= 68);
    }
  });

  it("handles empty projects, multiple files and truncated signatures", () => {
    const empty = analyzeProjectProofs([]);
    assert.deepEqual(empty.nodes, []);
    assert.deepEqual(empty.summary, { total: 0, theorems: 0, lemmas: 0, defs: 0, withSorry: 0 });
    assert.equal(empty.width, 420);
    assert.equal(empty.height, 260);

    const longSignature = "theorem " + "x".repeat(40) + " (a b c : Nat) : a + b + c = a + b + c := by";
    const graph = analyzeProjectProofs([
      { id: "2", name: "B.lean", content: "lemma second : True := by\n  trivial", order_index: 1 },
      { id: "1", name: "A.lean", content: longSignature + "\n  rfl", order_index: 0 },
    ]);
    assert.deepEqual(graph.nodes.map((n) => n.fileName), ["A.lean", "B.lean"]);
    assert.ok(graph.nodes[0].signature.endsWith("..."));
    assert.equal(graph.nodes[0].name, "x".repeat(40));
  });
});

describe("project server helpers", () => {
  function adminFor(entries: Record<string, { data?: unknown; error?: unknown; count?: number | null }>) {
    const mock = createMockSupabase({ from: entries });
    return {
      client: mock.client,
      log: mock.fromLog,
      callsFor(table: string) {
        return mock.fromLog.filter((entry) => entry.table === table);
      },
    };
  }

  it("resolves viewer roles", async () => {
    const admin = adminFor({ profiles: { data: { role: "admin" } } });
    const restore = stubServerDeps({ createAdminClient: () => admin.client as never });
    try {
      assert.equal(await getViewerRole(null), "user");
      assert.equal(await getViewerRole({ id: "u1" } as never), "admin");
      assert.equal(admin.log[0].table, "profiles");
      const userAdmin = adminFor({ profiles: { data: { role: "user" } } });
      stubServerDeps({ createAdminClient: () => userAdmin.client as never });
      assert.equal(await getViewerRole({ id: "u1" } as never), "user");
      const missing = adminFor({ profiles: { data: null } });
      stubServerDeps({ createAdminClient: () => missing.client as never });
      assert.equal(await getViewerRole({ id: "u1" } as never), "user");
    } finally {
      restore();
    }
  });

  it("resolves project access by id or slug with visibility rules", async () => {
    const row = {
      id: UUID,
      slug: "p-1",
      owner_id: "owner-1",
      visibility: "public",
    };
    const admin = adminFor({
      projects: { data: row },
      profiles: { data: null },
    });
    const restore = stubServerDeps({ createAdminClient: () => admin.client as never });
    try {
      const asGuest = await resolveProjectByIdOrSlug("p-1", null);
      assert.equal(asGuest?.canRead, true);
      assert.equal(asGuest?.canEdit, false);
      assert.equal(admin.callsFor("projects")[0].query.ops.find((op) => op.op === "eq")?.args[0], "slug");

      const asOwner = await resolveProjectByIdOrSlug(UUID, { id: "owner-1" } as never);
      assert.equal(asOwner?.isOwner, true);
      assert.equal(asOwner?.canEdit, true);
      assert.equal(admin.callsFor("projects")[1].query.ops.find((op) => op.op === "eq")?.args[0], "id");

      const privateAdmin = adminFor({ projects: { data: { ...row, visibility: "private" } }, profiles: { data: { role: "admin" } } });
      stubServerDeps({ createAdminClient: () => privateAdmin.client as never });
      const adminAccess = await resolveProjectByIdOrSlug("p-1", { id: "other" } as never);
      assert.equal(adminAccess?.isAdmin, true);
      assert.equal(adminAccess?.canEdit, true);

      const privateGuest = adminFor({ projects: { data: { ...row, visibility: "private" } }, profiles: { data: null } });
      stubServerDeps({ createAdminClient: () => privateGuest.client as never });
      assert.equal(await resolveProjectByIdOrSlug("p-1", null), null);

      const privateOwner = adminFor({ projects: { data: { ...row, visibility: "private" } }, profiles: { data: null } });
      stubServerDeps({ createAdminClient: () => privateOwner.client as never });
      assert.equal((await resolveProjectByIdOrSlug("p-1", { id: "owner-1" } as never))?.canRead, true);

      const missing = adminFor({ projects: { data: null }, profiles: { data: null } });
      stubServerDeps({ createAdminClient: () => missing.client as never });
      assert.equal(await resolveProjectByIdOrSlug("none", null), null);

      const error = adminFor({ projects: { data: null, error: { message: "db" } }, profiles: { data: null } });
      stubServerDeps({ createAdminClient: () => error.client as never });
      assert.equal(await resolveProjectByIdOrSlug("none", null), null);
    } finally {
      restore();
    }
  });

  it("loads owner maps, fallbacks and fork summaries", async () => {
    const admin = adminFor({
      profiles: {
        data: [
          { id: "u1", display_name: "Ali", avatar_url: "a.png", reputation: 5, role: "user" },
          { id: "u2", display_name: null, avatar_url: null, reputation: 0, role: "admin" },
        ],
      },
    });
    const restore = stubServerDeps({ createAdminClient: () => admin.client as never });
    try {
      const map = await loadProjectOwnerMap(["u1", "u1", "", "u2"]);
      assert.equal(map.size, 2);
      assert.equal(map.get("u1")?.display_name, "Ali");
      assert.equal(map.get("u2")?.role, "admin");
      const inCall = admin.callsFor("profiles")[0].query.ops.find((op) => op.op === "in");
      assert.deepEqual(inCall?.args, ["id", ["u1", "u2"]]);
      assert.equal((await loadProjectOwnerMap([])).size, 0);
    } finally {
      restore();
    }

    assert.deepEqual(fallbackOwner("x"), {
      id: "x",
      display_name: null,
      avatar_url: null,
      reputation: 0,
      role: "user",
    });

    const none = adminFor({ projects: { data: null }, profiles: { data: null } });
    const restoreNone = stubServerDeps({ createAdminClient: () => none.client as never });
    try {
      assert.equal(await loadForkedFromSummary(null, null, false), null);
      assert.equal(await loadForkedFromSummary(UUID, null, false), null);
    } finally {
      restoreNone();
    }

    const publicFork = adminFor({
      projects: { data: { id: "src", slug: "src", title: "Src", owner_id: "o1", visibility: "public" } },
      profiles: { data: { display_name: "Owner" } },
    });
    const restorePublic = stubServerDeps({ createAdminClient: () => publicFork.client as never });
    try {
      assert.deepEqual(await loadForkedFromSummary("src", null, false), {
        id: "src",
        slug: "src",
        title: "Src",
        owner_name: "Owner",
      });
    } finally {
      restorePublic();
    }

    const privateFork = adminFor({
      projects: { data: { id: "src", slug: "src", title: "Src", owner_id: "o1", visibility: "private" } },
      profiles: { data: null },
    });
    const restorePrivate = stubServerDeps({ createAdminClient: () => privateFork.client as never });
    try {
      assert.equal(await loadForkedFromSummary("src", null, false), null);
    } finally {
      restorePrivate();
    }
  });

  it("loads comments pages with clamped limits, ordering and author mapping", async () => {
    const admin = adminFor({
      project_comments: {
        data: [
          { id: "c2", project_id: "p1", author_id: "u2", body: "second", created_at: "2025-01-02", updated_at: "2025-01-02" },
          { id: "c1", project_id: "p1", author_id: "u1", body: "first", created_at: "2025-01-01", updated_at: "2025-01-01" },
        ],
        count: 7,
      },
      profiles: { data: [{ id: "u1", display_name: "Ali", avatar_url: null, reputation: 1, role: "user" }] },
    });
    const restore = stubServerDeps({ createAdminClient: () => admin.client as never });
    try {
      const page = await loadProjectCommentsPage("p1", { cursor: -5, limit: 500 });
      assert.equal(page.total, 7);
      assert.equal(page.next_cursor, "2");
      assert.deepEqual(page.comments.map((c) => c.id), ["c1", "c2"]);
      assert.equal(page.comments[0].author_name, "Ali");
      assert.equal(page.comments[1].author_name, null);
      const ops = admin.callsFor("project_comments")[0].query.ops;
      const range = ops.find((op) => op.op === "range");
      assert.deepEqual(range?.args, [0, 49]);
      const orders = ops.filter((op) => op.op === "order");
      assert.deepEqual(orders[0].args, ["created_at", { ascending: false }]);
      assert.deepEqual(orders[1].args, ["id", { ascending: false }]);
    } finally {
      restore();
    }

    const failing = adminFor({ project_comments: { data: null, error: { message: "boom" } } });
    const restoreFail = stubServerDeps({ createAdminClient: () => failing.client as never });
    try {
      await assert.rejects(() => loadProjectCommentsPage("p1"), /Failed to load project comments: boom/);
    } finally {
      restoreFail();
    }
  });

  it("builds project detail bundles with stars, forks and discussions", async () => {
    const admin = adminFor({
      project_files: { data: [{ id: "f1", name: "Main.lean" }] },
      project_comments: { data: [], count: 0 },
      forum_posts: {
        data: [
          { id: "d1", title: "Discussion", post_type: "question", author_id: "u2", upvotes_count: 2, answers_count: 1, accepted_answer_id: null, created_at: "2025-01-01" },
        ],
      },
      project_stars: { data: { project_id: "p1" } },
      projects: { data: null },
      profiles: { data: [{ id: "u2", display_name: "Bob", avatar_url: "b.png", reputation: 3, role: "user" }] },
    });
    const restore = stubServerDeps({ createAdminClient: () => admin.client as never });
    try {
      const row = {
        id: "p1",
        owner_id: "u1",
        slug: "slug-1",
        title: "Title",
        summary: "Summary",
        notes_md: null,
        visibility: "public",
        tags: ["logic"],
        forked_from_id: null,
        is_verified: true,
        last_verified_engine: "remote",
        stars_count: 4,
        forks_count: 1,
        comments_count: 0,
        created_at: "2025-01-01",
        updated_at: "2025-01-02",
      };
      const bundle = await buildProjectDetailBundle(
        { row, isAdmin: false, isOwner: true, canRead: true, canEdit: true } as never,
        { id: "u1" } as never
      );
      assert.equal(bundle.project.id, "p1");
      assert.equal(bundle.project.viewer_starred, true);
      assert.equal(bundle.project.is_owner, true);
      assert.equal(bundle.project.can_edit, true);
      assert.equal(bundle.project.owner.display_name, null);
      assert.deepEqual(bundle.files, [{ id: "f1", name: "Main.lean" }]);
      assert.equal(bundle.discussions[0].author_name, "Bob");
      assert.equal(bundle.comments_total, 0);

      const guest = await buildProjectDetailBundle(
        { row: { ...row, forked_from_id: null }, isAdmin: false, isOwner: false, canRead: true, canEdit: false } as never,
        null
      );
      assert.equal(guest.project.viewer_starred, false);
      assert.equal(admin.callsFor("project_stars").length, 1);
    } finally {
      restore();
    }
  });
});
