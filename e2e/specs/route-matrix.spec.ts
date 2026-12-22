import { request as pwRequest } from "@playwright/test";
import { test, expect } from "../fixtures/test";
import { storageStateFor } from "../fixtures/auth";
import {
  MOCK_SITE_URL,
  FIXTURE_LESSONS,
  FIXTURE_PROJECTS,
  FIXTURE_USERS,
  POST_IDS,
} from "../fixtures/data";

const GUARDED = ["/learn", "/practice", "/leaderboard", "/profile", "/practice/daily"];

function locationPath(res: import("@playwright/test").APIResponse): string {
  const raw = res.headers()["location"] ?? "";
  return new URL(raw, MOCK_SITE_URL).pathname + new URL(raw, MOCK_SITE_URL).search;
}

test.describe("route matrix: pages and guards", () => {
  test("public pages render for guests", async ({ request }) => {
    const pages = [
      "/",
      "/login",
      "/signup",
      "/reset-password",
      "/design-system",
      "/projects",
      "/projects/new",
      "/community",
      "/community/new",
      `/u/${FIXTURE_USERS.second.id}`,
      `/projects/${FIXTURE_PROJECTS[0].slug}`,
      `/community/${POST_IDS.inductionQuestion}`,
    ];
    for (const path of pages) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status(), path).toBe(200);
      expect(res.headers()["content-type"], path).toContain("text/html");
      const html = await res.text();
      expect(html, path).toContain('lang="fa"');
    }
  });

  test("guarded pages redirect guests to login with safe next", async ({ request }) => {
    for (const path of GUARDED) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status(), path).toBe(307);
      const location = locationPath(res);
      expect(location).toBe(`/login?next=${encodeURIComponent(path)}`);
    }
  });

  test("nested guarded lesson and practice routes redirect guests", async ({ request }) => {
    const paths = [
      `/learn/${FIXTURE_LESSONS[0].slug}`,
      `/practice/${"add-zero-right"}`,
    ];
    for (const path of paths) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status(), path).toBe(307);
      expect(locationPath(res)).toBe(`/login?next=${encodeURIComponent(path)}`);
    }
  });

  test("onboarded user reaches guarded pages", async ({}, testInfo) => {
    void testInfo;
    const ctx = await pwRequest.newContext({
      baseURL: MOCK_SITE_URL,
      storageState: storageStateFor("onboarded"),
      maxRedirects: 0,
    });
    try {
      for (const path of GUARDED) {
        const res = await ctx.get(path);
        expect(res.status(), path).toBe(200);
      }
      for (const path of [
        `/learn/${FIXTURE_LESSONS[0].slug}`,
        "/practice/add-zero-right",
      ]) {
        const res = await ctx.get(path);
        expect(res.status(), path).toBe(200);
      }
    } finally {
      await ctx.dispose();
    }
  });

  test("new user is redirected to onboarding from guarded routes", async () => {
    const ctx = await pwRequest.newContext({
      baseURL: MOCK_SITE_URL,
      storageState: storageStateFor("newUser"),
      maxRedirects: 0,
    });
    try {
      for (const path of GUARDED) {
        const res = await ctx.get(path);
        expect(res.status(), path).toBe(307);
        expect(locationPath(res), path).toBe("/onboarding");
      }
      const onboard = await ctx.get("/onboarding");
      expect(onboard.status()).toBe(200);
    } finally {
      await ctx.dispose();
    }
  });

  test("onboarded user is redirected away from onboarding", async () => {
    const ctx = await pwRequest.newContext({
      baseURL: MOCK_SITE_URL,
      storageState: storageStateFor("onboarded"),
      maxRedirects: 0,
    });
    try {
      const res = await ctx.get("/onboarding");
      expect(res.status()).toBe(307);
      expect(locationPath(res)).toBe("/learn");
    } finally {
      await ctx.dispose();
    }
  });

  test("forgot-password redirect, metadata routes and 404", async ({ request, page }) => {
    const forgot = await request.get("/forgot-password", { maxRedirects: 0 });
    expect(forgot.status()).toBe(307);
    expect(locationPath(forgot)).toBe("/login?view=forgot");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Sitemap");

    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.status()).toBe(200);
    expect(await manifest.json()).toHaveProperty("name");

    const og = await request.get("/opengraph-image");
    expect(og.status()).toBe(200);
    expect(og.headers()["content-type"]).toContain("image/png");

    const missing = await request.get("/this-page-does-not-exist");
    expect(missing.status()).toBe(404);

    await page.goto("/this-page-does-not-exist");
    await expect(page.getByRole("heading", { name: "صفحهٔ مورد نظر پیدا نشد" })).toBeVisible();
    await expect(page.getByRole("button", { name: "صفحهٔ اصلی" })).toBeVisible();
  });

  test("API routes answer with expected status codes", async ({ request }) => {
    const getEndpoints: Array<[string, number]> = [
      ["/api/leaderboard", 200],
      [`/api/users/${FIXTURE_USERS.onboarded.id}`, 200],
      ["/api/projects", 200],
      [`/api/projects/${FIXTURE_PROJECTS[0].slug}`, 200],
      [`/api/projects/${FIXTURE_PROJECTS[0].slug}/comments`, 200],
      ["/api/lean/warmup", 200],
    ];
    for (const [path, status] of getEndpoints) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status(), path).toBe(status);
    }

    expect((await request.get("/api/lean/check")).status()).toBe(405);
    expect((await request.get("/api/cron/daily-challenge")).status()).toBe(401);

    const guestPost = await request.post("/api/projects", {
      headers: { Origin: MOCK_SITE_URL, "Content-Type": "application/json" },
      data: { title: "x" },
    });
    expect(guestPost.status()).toBe(401);

    const forged = await request.post("/api/projects", {
      headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
      data: { title: "x" },
    });
    expect(forged.status()).toBe(403);

    const unknownUser = await request.get("/api/users/not-a-user");
    expect(unknownUser.status()).toBe(404);

    const privateProject = await request.get(
      `/api/projects/${FIXTURE_PROJECTS[2].slug}`
    );
    expect(privateProject.status()).toBe(404);
  });
});
