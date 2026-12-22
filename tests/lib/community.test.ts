import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  createAnswerSchema,
  createPostSchema,
  createReportSchema,
  formatRelativePersianTime,
  isValidSlug,
  sanitizeLeanCode,
  updateAnswerSchema,
  updatePostSchema,
  verifyForumLeanProof,
} from "@/engine/community-schema";
import { clearAppCachePrefix, getAppCache, setAppCache } from "@/lib/app-cache";
import {
  acceptForumAnswer,
  adminUpdateForumPostFlags,
  createForumPost,
  deleteForumAnswer,
  deleteForumPost,
  editForumAnswer,
  fetchForumFeed,
  fetchForumPostDetail,
  fetchForumTopContributors,
  fetchRelatedForumPosts,
  shareCommunityUrl,
  sortForumAnswers,
  submitForumAnswer,
  submitForumReport,
  toggleForumVote,
  updateForumPost,
} from "@/lib/community";
import { setClientFactoryForTests } from "@/lib/supabase/client";
import { createMockSupabase } from "../helpers/supabase";

const UUID = "11111111-1111-4111-8111-111111111111";
const originalFetch = globalThis.fetch;
const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");

afterEach(() => {
  setClientFactoryForTests(null);
  globalThis.fetch = originalFetch;
  if (navigatorDescriptor) Object.defineProperty(globalThis, "navigator", navigatorDescriptor);
  else delete (globalThis as Record<string, unknown>).navigator;
  clearAppCachePrefix("community:");
  clearAppCachePrefix("leaderboard:");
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

describe("community schemas", () => {
  const validPost = {
    title: "عنوان معتبر برای پرسش",
    body: "متن توضیحات کافی برای ارسال گفتگو",
    postType: "question",
    tags: ["basics"],
  };

  it("accepts a minimal post, trims fields and defaults postType", () => {
    const parsed = createPostSchema.parse({
      title: "  عنوان معتبر برای پرسش  ",
      body: "  متن توضیحات کافی برای ارسال گفتگو  ",
      tags: ["basics", "logic", "nat"],
    });
    assert.equal(parsed.title, "عنوان معتبر برای پرسش");
    assert.equal(parsed.body, "متن توضیحات کافی برای ارسال گفتگو");
    assert.equal(parsed.postType, "question");
    assert.deepEqual(parsed.tags, ["basics", "logic", "nat"]);
  });

  it("rejects invalid post payloads with Persian messages", () => {
    const shortTitle = createPostSchema.safeParse({ ...validPost, title: "کوتاه" });
    assert.equal(shortTitle.success, false);
    if (!shortTitle.success) assert.match(shortTitle.error.issues[0].message, /۶ کاراکتر/);

    const longTitle = createPostSchema.safeParse({ ...validPost, title: "ب".repeat(141) });
    assert.equal(longTitle.success, false);
    if (!longTitle.success) assert.match(longTitle.error.issues[0].message, /۱۴۰/);

    const shortBody = createPostSchema.safeParse({ ...validPost, body: "کوتاه" });
    assert.equal(shortBody.success, false);
    if (!shortBody.success) assert.match(shortBody.error.issues[0].message, /۱۰ کاراکتر/);

    assert.equal(createPostSchema.safeParse({ ...validPost, tags: [] }).success, false);
    assert.equal(createPostSchema.safeParse({ ...validPost, tags: ["basics", "logic", "nat", "guide"] }).success, false);
    assert.equal(createPostSchema.safeParse({ ...validPost, tags: ["unknown"] }).success, false);
    assert.equal(createPostSchema.safeParse({ ...validPost, postType: "other" }).success, false);
    assert.equal(createPostSchema.safeParse({ ...validPost, leanCode: "x".repeat(8001) }).success, false);
    assert.equal(createPostSchema.safeParse({ ...validPost, linkedLessonSlug: "Bad Slug" }).success, false);
    assert.equal(createPostSchema.safeParse({ ...validPost, linkedProjectId: "not-uuid" }).success, false);
    assert.equal(createPostSchema.safeParse({ ...validPost, linkedLessonSlug: "intro-1", linkedProjectId: UUID }).success, true);
  });

  it("validates update post payloads", () => {
    const ok = updatePostSchema.parse({ ...validPost, title: "  عنوان تازه برای ویرایش  ", postType: "theorem", tags: ["induction"] });
    assert.equal(ok.title, "عنوان تازه برای ویرایش");
    assert.equal(ok.postType, "theorem");
    assert.equal(updatePostSchema.safeParse({ ...validPost, body: "کوتاه" }).success, false);
    assert.equal(updatePostSchema.safeParse({ ...validPost, tags: ["bad"] }).success, false);
  });

  it("validates answer, report schemas", () => {
    const answer = createAnswerSchema.parse({ postId: UUID, body: "  پاسخ کافی  ", leanCode: "x" });
    assert.equal(answer.body, "پاسخ کافی");
    assert.equal(createAnswerSchema.safeParse({ postId: "bad", body: "پاسخ کافی" }).success, false);
    assert.equal(createAnswerSchema.safeParse({ postId: UUID, body: "کم" }).success, false);
    assert.equal(createAnswerSchema.safeParse({ postId: UUID, body: "پاسخ کافی", leanCode: "x".repeat(8001) }).success, false);

    const update = updateAnswerSchema.parse({ body: "  پاسخ ویرایش‌شده  " });
    assert.equal(update.body, "پاسخ ویرایش‌شده");
    assert.equal(updateAnswerSchema.safeParse({ body: "کم" }).success, false);

    const report = createReportSchema.parse({ targetType: "post", targetId: UUID, reason: "  محتوای نامناسب  " });
    assert.equal(report.reason, "محتوای نامناسب");
    assert.equal(createReportSchema.safeParse({ targetType: "user", targetId: UUID, reason: "نامناسب" }).success, false);
    assert.equal(createReportSchema.safeParse({ targetType: "answer", targetId: "bad", reason: "نامناسب" }).success, false);
    assert.equal(createReportSchema.safeParse({ targetType: "answer", targetId: UUID, reason: "x".repeat(501) }).success, false);
  });

  it("sanitizes Lean code and checks slugs", () => {
    assert.equal(sanitizeLeanCode(undefined), null);
    assert.equal(sanitizeLeanCode("   \n  "), null);
    assert.equal(sanitizeLeanCode("a\r\nb\r\n  "), "a\nb");
    assert.equal(sanitizeLeanCode("x = x"), "x = x");

    assert.equal(isValidSlug("intro-1"), true);
    assert.equal(isValidSlug("  intro-1  "), true);
    assert.equal(isValidSlug("A1"), false);
    assert.equal(isValidSlug("a"), false);
    assert.equal(isValidSlug("a".repeat(81)), false);
    assert.equal(isValidSlug("has space"), false);
    assert.equal(isValidSlug(null), false);
    assert.equal(isValidSlug(undefined), false);
  });

  it("verifies forum Lean proofs", () => {
    assert.equal(verifyForumLeanProof(null), false);
    assert.equal(verifyForumLeanProof("   "), false);
    assert.equal(verifyForumLeanProof("theorem t (n : Nat) : n = n := by\n  sorry"), false);
    assert.equal(verifyForumLeanProof("theorem t (n : Nat) : n = n := by\n  rfl"), true);
  });

  it("formats relative Persian time", () => {
    const now = Date.now();
    assert.equal(formatRelativePersianTime("not-a-date"), "");
    assert.equal(formatRelativePersianTime(new Date(now - 10_000).toISOString()), "هم‌اکنون");
    assert.match(formatRelativePersianTime(new Date(now - 5 * 60_000).toISOString()), /۵ دقیقه پیش/);
    assert.match(formatRelativePersianTime(new Date(now - 3 * 3_600_000).toISOString()), /۳ ساعت پیش/);
    assert.match(formatRelativePersianTime(new Date(now - 2 * 86_400_000).toISOString()), /۲ روز پیش/);
    const old = formatRelativePersianTime(new Date(now - 40 * 86_400_000).toISOString());
    assert.ok(old.length > 0 && !old.includes("پیش"));
  });
});

describe("community client library", () => {
  it("fetches feed with defaults and explicit options", async () => {
    const mock = createMockSupabase({
      rpc: { get_forum_feed: { data: [{ id: "post-1" }], error: null } },
    });
    setClientFactoryForTests(() => mock.client as never);

    const rows = await fetchForumFeed();
    assert.deepEqual(rows, [{ id: "post-1" }]);
    assert.deepEqual(mock.rpcLog[0].args, {
      p_tag: null,
      p_filter: "latest",
      p_search: null,
      p_limit: 50,
      p_offset: 0,
      p_post_type: null,
      p_cursor_pinned: null,
      p_cursor_score: null,
      p_cursor_created_at: null,
      p_cursor_id: null,
    });

    await fetchForumFeed({
      tag: "logic",
      filter: "unanswered",
      search: "  nat  ",
      postType: "question",
      limit: 10,
      offset: 20,
      cursor: { pinned: true, score: 4, createdAt: "2025-01-01T00:00:00Z", id: "post-9" },
    });
    assert.deepEqual(mock.rpcLog[1].args, {
      p_tag: "logic",
      p_filter: "unanswered",
      p_search: "nat",
      p_limit: 10,
      p_offset: 20,
      p_post_type: "question",
      p_cursor_pinned: true,
      p_cursor_score: 4,
      p_cursor_created_at: "2025-01-01T00:00:00Z",
      p_cursor_id: "post-9",
    });

    const failing = createMockSupabase({
      rpc: { get_forum_feed: { data: null, error: { message: "feed failed" } } },
    });
    setClientFactoryForTests(() => failing.client as never);
    await assert.rejects(() => fetchForumFeed(), /feed failed/);
  });

  it("fetches post detail, contributors and related posts", async () => {
    const mock = createMockSupabase({
      rpc: {
        get_forum_post_by_id: { data: [{ id: "post-1", tags: ["logic"], post_type: "question", created_at: "2025-01-01T00:00:00Z" }], error: null },
        get_forum_answers_by_post: { data: [{ id: "ans-1" }], error: null },
        get_forum_top_contributors: { data: [{ id: "u1" }], error: null },
      },
    });
    setClientFactoryForTests(() => mock.client as never);
    const detail = await fetchForumPostDetail("post-1");
    assert.equal(detail.post?.id, "post-1");
    assert.deepEqual(detail.answers, [{ id: "ans-1" }]);
    assert.deepEqual(await fetchForumTopContributors(3), [{ id: "u1" }]);
    assert.equal(mock.rpcLog.find((c) => c.name === "get_forum_top_contributors")?.args && (mock.rpcLog.find((c) => c.name === "get_forum_top_contributors")?.args as Record<string, unknown>).p_limit, 3);

    const missingPost = createMockSupabase({
      rpc: {
        get_forum_post_by_id: { data: [], error: null },
        get_forum_answers_by_post: { data: null, error: null },
      },
    });
    setClientFactoryForTests(() => missingPost.client as never);
    assert.deepEqual(await fetchForumPostDetail("missing"), { post: null, answers: [] });

    const errorPost = createMockSupabase({
      rpc: {
        get_forum_post_by_id: { data: null, error: { message: "post failed" } },
        get_forum_answers_by_post: { data: [], error: null },
      },
    });
    setClientFactoryForTests(() => errorPost.client as never);
    await assert.rejects(() => fetchForumPostDetail("x"), /post failed/);

    const errorAnswers = createMockSupabase({
      rpc: {
        get_forum_post_by_id: { data: [], error: null },
        get_forum_answers_by_post: { data: null, error: { message: "answers failed" } },
      },
    });
    setClientFactoryForTests(() => errorAnswers.client as never);
    await assert.rejects(() => fetchForumPostDetail("x"), /answers failed/);

    const feed = createMockSupabase({
      rpc: {
        get_forum_feed: {
          data: [
            { id: "current", tags: ["logic"], post_type: "question", created_at: "2025-01-05T00:00:00Z" },
            { id: "same-tag-type", tags: ["logic"], post_type: "question", created_at: "2025-01-01T00:00:00Z" },
            { id: "same-tag", tags: ["logic", "nat"], post_type: "theorem", created_at: "2025-01-03T00:00:00Z" },
            { id: "same-type", tags: ["basics"], post_type: "question", created_at: "2025-01-02T00:00:00Z" },
            { id: "unrelated", tags: ["guide"], post_type: "discussion", created_at: "2025-01-04T00:00:00Z" },
          ],
          error: null,
        },
      },
    });
    setClientFactoryForTests(() => feed.client as never);
    const related = await fetchRelatedForumPosts({
      currentPostId: "current",
      tags: ["logic"],
      postType: "question",
      limit: 2,
    });
    assert.deepEqual(related.map((r) => r.id), ["same-tag-type", "same-tag"]);
  });

  it("shares URLs via Web Share API, clipboard or cancellation", async () => {
    const shareCalls: unknown[] = [];
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        share: async (data: unknown) => {
          shareCalls.push(data);
        },
        clipboard: { writeText: async () => {} },
      },
    });
    assert.equal(await shareCommunityUrl({ title: "T", url: "https://x.test/p" }), "shared");
    assert.deepEqual(shareCalls[0], { title: "T", url: "https://x.test/p" });

    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        share: async () => {
          throw new DOMException("aborted", "AbortError");
        },
        clipboard: { writeText: async () => {} },
      },
    });
    assert.equal(await shareCommunityUrl({ title: "T", url: "https://x.test/p" }), "cancelled");

    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        share: async () => {
          throw new Error("not supported");
        },
        clipboard: { writeText: async () => {} },
      },
    });
    assert.equal(await shareCommunityUrl({ title: "T", url: "https://x.test/p" }), "copied");

    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: { clipboard: { writeText: async () => { throw new Error("denied"); } } },
    });
    assert.equal(await shareCommunityUrl({ title: "T", url: "https://x.test/p" }), "cancelled");

    Object.defineProperty(globalThis, "navigator", { configurable: true, value: {} });
    assert.equal(await shareCommunityUrl({ title: "T", url: "https://x.test/p" }), "cancelled");
  });

  it("creates, updates, deletes posts and clears community cache", async () => {
    const mock = createMockSupabase({
      from: {
        forum_posts: { data: { id: "post-new" }, error: null },
      },
    });
    setClientFactoryForTests(() => mock.client as never);
    setAppCache("community:feed", [1]);
    setAppCache("other:key", [2]);

    const id = await createForumPost({
      authorId: "u1",
      title: "  title  ",
      body: "  body  ",
      leanCode: null,
      postType: "question",
      tags: ["basics"],
    });
    assert.equal(id, "post-new");
    assert.equal(getAppCache("community:feed"), null);
    assert.deepEqual(getAppCache("other:key"), [2]);
    const insertOp = mock.fromLog[0].query.ops.find((op) => op.op === "insert");
    assert.deepEqual(insertOp?.args[0], {
      author_id: "u1",
      title: "title",
      body: "body",
      lean_code: null,
      post_type: "question",
      tags: ["basics"],
      linked_lesson_slug: null,
      linked_exercise_slug: null,
      linked_project_id: null,
    });

    const noRow = createMockSupabase({ from: { forum_posts: { data: null, error: null } } });
    setClientFactoryForTests(() => noRow.client as never);
    await assert.rejects(() => createForumPost({ authorId: "u1", title: "t", body: "b", leanCode: null, postType: "question", tags: ["basics"] }), /ثبت گفتگو ناموفق بود/);

    const insertError = createMockSupabase({ from: { forum_posts: { data: null, error: { message: "insert failed" } } } });
    setClientFactoryForTests(() => insertError.client as never);
    await assert.rejects(() => createForumPost({ authorId: "u1", title: "t", body: "b", leanCode: null, postType: "question", tags: ["basics"] }), /insert failed/);

    const updated = createMockSupabase({ from: { forum_posts: { data: [{ id: "post-1" }], error: null } } });
    setClientFactoryForTests(() => updated.client as never);
    setAppCache("community:x", 1);
    await updateForumPost("post-1", { title: " title ", body: " body ", leanCode: "x", postType: "theorem", tags: ["logic"] });
    assert.equal(getAppCache("community:x"), null);
    const updateOp = updated.fromLog[0].query.ops.find((op) => op.op === "update");
    assert.deepEqual(updateOp?.args[0], { title: "title", body: "body", lean_code: "x", post_type: "theorem", tags: ["logic"] });

    const zeroRows = createMockSupabase({ from: { forum_posts: { data: [], error: null } } });
    setClientFactoryForTests(() => zeroRows.client as never);
    await assert.rejects(() => updateForumPost("post-1", { title: "t", body: "b", leanCode: null, postType: "question", tags: ["basics"] }), /اجازهٔ ویرایش/);
    await assert.rejects(() => deleteForumPost("post-1"), /اجازهٔ حذف/);
    await assert.rejects(() => adminUpdateForumPostFlags("post-1", { is_pinned: true }), /اجازهٔ تغییر وضعیت/);

    const deleteError = createMockSupabase({ from: { forum_posts: { data: null, error: { message: "delete failed" } } } });
    setClientFactoryForTests(() => deleteError.client as never);
    await assert.rejects(() => deleteForumPost("post-1"), /delete failed/);
    await assert.rejects(() => adminUpdateForumPostFlags("post-1", { is_closed: true }), /delete failed/);

    const deleted = createMockSupabase({ from: { forum_posts: { data: [{ id: "post-1" }], error: null } } });
    setClientFactoryForTests(() => deleted.client as never);
    await deleteForumPost("post-1");
    await adminUpdateForumPostFlags("post-1", { is_pinned: true, is_closed: false });
    assert.deepEqual(deleted.fromLog[1].query.ops.find((op) => op.op === "update")?.args[0], { is_pinned: true, is_closed: false });
  });

  it("submits and edits answers via the API and deletes answers via Supabase", async () => {
    const calls = stubFetch((url, init) => {
      const body = JSON.parse(String(init?.body ?? "{}"));
      if (url === "/api/community/answers") {
        return new Response(JSON.stringify({ answer: { id: "ans-new", body: body.body } }), { status: 201 });
      }
      return new Response(JSON.stringify({ answer: { id: "ans-1", body: body.body } }), { status: 200 });
    });
    setAppCache("community:post", 1);
    const created = await submitForumAnswer({ postId: UUID, body: "answer body", leanCode: null });
    assert.equal(created.id, "ans-new");
    assert.equal(getAppCache("community:post"), null);
    assert.equal(calls[0].url, "/api/community/answers");
    assert.equal(calls[0].init?.method, "POST");

    const edited = await editForumAnswer("ans-1", { body: "edited", leanCode: "x" });
    assert.equal(edited.body, "edited");
    assert.equal(calls[1].url, "/api/community/answers/ans-1");
    assert.equal(calls[1].init?.method, "PATCH");

    stubFetch(() => new Response(JSON.stringify({ error: "custom failure" }), { status: 400 }));
    await assert.rejects(() => submitForumAnswer({ postId: UUID, body: "b", leanCode: null }), /custom failure/);
    await assert.rejects(() => editForumAnswer("ans-1", { body: "b", leanCode: null }), /custom failure/);

    stubFetch(() => new Response("not json", { status: 500 }));
    await assert.rejects(() => submitForumAnswer({ postId: UUID, body: "b", leanCode: null }), /ارسال پاسخ ناموفق بود/);
    await assert.rejects(() => editForumAnswer("ans-1", { body: "b", leanCode: null }), /ویرایش پاسخ ناموفق بود/);

    stubFetch(() => new Response(JSON.stringify({}), { status: 200 }));
    await assert.rejects(() => submitForumAnswer({ postId: UUID, body: "b", leanCode: null }), /ارسال پاسخ ناموفق بود/);

    const mock = createMockSupabase({ from: { forum_answers: { data: [{ id: "ans-1" }], error: null } } });
    setClientFactoryForTests(() => mock.client as never);
    setAppCache("community:y", 1);
    await deleteForumAnswer("ans-1");
    assert.equal(getAppCache("community:y"), null);

    const errorMock = createMockSupabase({ from: { forum_answers: { data: null, error: { message: "delete failed" } } } });
    setClientFactoryForTests(() => errorMock.client as never);
    await assert.rejects(() => deleteForumAnswer("ans-1"), /delete failed/);

    const emptyMock = createMockSupabase({ from: { forum_answers: { data: [], error: null } } });
    setClientFactoryForTests(() => emptyMock.client as never);
    await assert.rejects(() => deleteForumAnswer("ans-1"), /اجازهٔ حذف این پاسخ/);
  });

  it("toggles votes and accepts answers with row validation and cache clearing", async () => {
    const mock = createMockSupabase({
      rpc: {
        toggle_forum_vote: { data: [{ upvotes_count: 2, has_voted: true }], error: null },
        accept_forum_answer: { data: [{ accepted_answer_id: "ans-1" }], error: null },
      },
    });
    setClientFactoryForTests(() => mock.client as never);
    setAppCache("community:a", 1);
    setAppCache("leaderboard:a", 1);
    assert.deepEqual(await toggleForumVote("answer", "ans-1"), { upvotes_count: 2, has_voted: true });
    assert.equal(mock.rpcLog[0].name, "toggle_forum_vote");
    assert.deepEqual(mock.rpcLog[0].args, { p_target_type: "answer", p_target_id: "ans-1" });
    assert.equal(getAppCache("community:a"), null);
    assert.equal(getAppCache("leaderboard:a"), 1);

    assert.deepEqual(await acceptForumAnswer("post-1", "ans-1"), { accepted_answer_id: "ans-1" });
    assert.equal(getAppCache("leaderboard:a"), null);

    const errorMock = createMockSupabase({
      rpc: {
        toggle_forum_vote: { data: null, error: { message: "vote failed" } },
        accept_forum_answer: { data: null, error: { message: "accept failed" } },
      },
    });
    setClientFactoryForTests(() => errorMock.client as never);
    await assert.rejects(() => toggleForumVote("post", "p1"), /vote failed/);
    await assert.rejects(() => acceptForumAnswer("post-1", null), /accept failed/);

    const emptyMock = createMockSupabase({
      rpc: {
        toggle_forum_vote: { data: [], error: null },
        accept_forum_answer: { data: [], error: null },
      },
    });
    setClientFactoryForTests(() => emptyMock.client as never);
    await assert.rejects(() => toggleForumVote("post", "p1"), /پاسخ نامعتبر از سرور/);
    await assert.rejects(() => acceptForumAnswer("post-1", null), /پاسخ نامعتبر از سرور/);
  });

  it("submits reports via API with trimmed reason and error mapping", async () => {
    const calls = stubFetch(() => new Response(JSON.stringify({ ok: true }), { status: 201 }));
    await submitForumReport({ reporterId: "u1", targetType: "post", targetId: UUID, reason: "  spam content  " });
    assert.equal(calls[0].url, "/api/community/reports");
    assert.equal(calls[0].init?.method, "POST");
    assert.deepEqual(JSON.parse(String(calls[0].init?.body)), { targetType: "post", targetId: UUID, reason: "spam content" });

    stubFetch(() => new Response(JSON.stringify({ error: "already reported" }), { status: 409 }));
    await assert.rejects(() => submitForumReport({ reporterId: "u1", targetType: "answer", targetId: UUID, reason: "x" }), /already reported/);

    stubFetch(() => new Response("bad", { status: 500 }));
    await assert.rejects(() => submitForumReport({ reporterId: "u1", targetType: "answer", targetId: UUID, reason: "x" }), /ثبت گزارش ناموفق بود/);
  });

  it("sorts answers by accepted, verified, votes then oldest first", () => {
    const answers = [
      { id: "a", is_proof_verified: false, upvotes_count: 5, created_at: "2025-01-01T00:00:00Z" },
      { id: "b", is_proof_verified: true, upvotes_count: 1, created_at: "2025-01-02T00:00:00Z" },
      { id: "c", is_proof_verified: false, upvotes_count: 5, created_at: "2024-12-31T00:00:00Z" },
      { id: "d", is_proof_verified: true, upvotes_count: 1, created_at: "2025-01-03T00:00:00Z" },
    ] as never[];
    const sorted = sortForumAnswers(answers, "c");
    assert.deepEqual(sorted.map((a) => (a as { id: string }).id), ["c", "b", "d", "a"]);
    assert.deepEqual(sortForumAnswers(answers, null).map((a) => (a as { id: string }).id), ["b", "d", "c", "a"]);
    assert.notEqual(sorted, answers);
  });
});
