import { request as pwRequest } from "@playwright/test";
import { test, expect } from "../fixtures/test";
import { storageStateFor } from "../fixtures/auth";
import {
  FIXTURE_PROJECTS,
  FIXTURE_USERS,
  MOCK_SITE_URL,
  POST_IDS,
  USER_PASSWORD,
} from "../fixtures/data";

const GUARDED_ROUTES = ["/learn", "/practice", "/leaderboard", "/profile"];
const SESSION_COOKIE = /^sb-.*-auth-token(\.\d+)?$/;
const SEEDED_COMMENT_ID = "e1111111-1111-4111-8111-111111111111";

function locationPath(res: import("@playwright/test").APIResponse): string {
  const raw = res.headers()["location"] ?? "";
  const url = new URL(raw, MOCK_SITE_URL);
  return url.pathname + url.search;
}

function authContext(role: "onboarded" | "second" | "newUser" | "admin") {
  return pwRequest.newContext({
    baseURL: MOCK_SITE_URL,
    storageState: storageStateFor(role),
    maxRedirects: 0,
  });
}

test.describe("security headers and CSP", () => {
  test("every primary route sends the configured security headers", async ({
    request,
  }) => {
    for (const path of ["/", "/login", "/api/leaderboard"]) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status(), path).toBe(200);
      const headers = res.headers();
      expect(headers["x-powered-by"], path).toBeUndefined();
      expect(headers["x-content-type-options"], path).toBe("nosniff");
      expect(headers["x-frame-options"], path).toBe("DENY");
      expect(headers["referrer-policy"], path).toBe(
        "strict-origin-when-cross-origin"
      );
      expect(headers["permissions-policy"], path).toBe(
        "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
      );
      // The E2E server is production mode over http://localhost, so HSTS and
      // upgrade-insecure-requests are intentionally omitted.
      expect(headers["strict-transport-security"], path).toBeUndefined();

      const csp = headers["content-security-policy"] ?? "";
      expect(csp, path).toContain("default-src 'self'");
      expect(csp, path).toContain("script-src 'self' 'unsafe-inline'");
      expect(csp, path).not.toContain("'unsafe-eval'");
      expect(csp, path).toContain("style-src 'self' 'unsafe-inline'");
      expect(csp, path).toContain("img-src 'self' data: blob: https:");
      expect(csp, path).toContain("font-src 'self' data:");
      expect(csp, path).toContain("object-src 'none'");
      expect(csp, path).toContain("base-uri 'self'");
      expect(csp, path).toContain("form-action 'self'");
      expect(csp, path).toContain("frame-ancestors 'none'");
      expect(csp, path).toContain("manifest-src 'self'");
      const connectSrc = csp.split(";").map((part) => part.trim()).find((part) =>
        part.startsWith("connect-src")
      );
      expect(connectSrc, path).toBeTruthy();
      expect(connectSrc).toContain("'self'");
      expect(connectSrc).toContain("https://*.supabase.co");
      expect(connectSrc).toContain("wss://*.supabase.co");
      expect(connectSrc).toContain("http://127.0.0.1:54321");
      expect(connectSrc).toContain("ws://127.0.0.1:54321");
    }
  });

  test("CSP allows app resources and Supabase calls without violations", async ({
    page,
  }) => {
    const violations: string[] = [];
    const supabaseRequests: string[] = [];
    page.on("console", (message) => {
      const text = message.text();
      if (
        message.type() === "error" ||
        /content security policy|refused to/i.test(text)
      ) {
        if (/content security policy|refused to/i.test(text)) {
          violations.push(text);
        }
      }
    });
    page.on("pageerror", (error) => violations.push(error.message));
    page.on("request", (req) => {
      if (req.url().startsWith("http://127.0.0.1:54321/")) {
        supabaseRequests.push(req.url());
      }
    });

    for (const route of [
      "/",
      "/login",
      "/signup",
      "/projects",
      "/projects/sum-of-naturals",
      "/community",
      `/community/${POST_IDS.inductionQuestion}`,
    ]) {
      await page.goto(route, { waitUntil: "load" });
      await page.waitForTimeout(150);
    }

    await page.context().addCookies(storageStateFor("onboarded").cookies);
    for (const route of [
      "/learn",
      "/learn/what-is-formal-proof",
      "/practice",
      "/leaderboard",
      "/profile",
    ]) {
      await page.goto(route, { waitUntil: "load" });
      await page.waitForTimeout(150);
    }

    expect(violations).toEqual([]);
    expect(supabaseRequests.length).toBeGreaterThan(0);
  });
});

test.describe("CSRF and same-origin protection", () => {
  test.use({ role: "onboarded" });

  test("cross-origin and null-origin mutations are rejected while same-origin succeeds", async ({
    page,
    mock,
  }) => {
    const before = await mock.state();
    const starBefore = before.tables.projects.find(
      (project: { slug: string }) => project.slug === "sum-of-naturals"
    ).stars_count;

    const foreignOrigin = await page.request.post(
      "/api/projects/sum-of-naturals/star",
      { headers: { Origin: "https://evil.example" } }
    );
    expect(foreignOrigin.status()).toBe(403);

    const nullOrigin = await page.request.post(
      "/api/projects/sum-of-naturals/star",
      { headers: { Origin: "null" } }
    );
    expect(nullOrigin.status()).toBe(403);

    const foreignReferer = await page.request.post(
      "/api/projects/sum-of-naturals/star",
      { headers: { Referer: "https://evil.example/attack.html" } }
    );
    expect(foreignReferer.status()).toBe(403);

    const afterRejected = await mock.state();
    expect(
      afterRejected.tables.projects.find(
        (project: { slug: string }) => project.slug === "sum-of-naturals"
      ).stars_count
    ).toBe(starBefore);

    const sameOrigin = await page.request.post(
      "/api/projects/sum-of-naturals/star",
      { headers: { Origin: MOCK_SITE_URL } }
    );
    expect(sameOrigin.status()).toBe(200);
    const afterAccepted = await mock.state();
    const starred = afterAccepted.tables.projects.find(
      (project: { slug: string }) => project.slug === "sum-of-naturals"
    );
    expect(Math.abs(starred.stars_count - starBefore)).toBe(1);
  });
});

test.describe("redirect safety and rate limiting", () => {
  test("auth callback redirects only to same-origin safe paths", async ({
    request,
  }) => {
    const safe = await request.get(
      `/auth/callback?token_hash=valid-onboarded&type=email&next=${encodeURIComponent("/practice")}`,
      { maxRedirects: 0 }
    );
    expect(safe.status()).toBe(307);
    expect(locationPath(safe)).toBe("/practice");

    const hostileNexts = [
      "https://evil.example/phish",
      "//evil.example/phish",
      "/\\evil.example/phish",
      "/learn\r\nSet-Cookie: pwned=1",
    ];
    for (const next of hostileNexts) {
      const res = await request.get(
        `/auth/callback?token_hash=valid-onboarded&type=email&next=${encodeURIComponent(next)}`,
        { maxRedirects: 0 }
      );
      expect(res.status(), next).toBe(307);
      const location = res.headers()["location"] ?? "";
      expect(location, next).toMatch(/^http:\/\/localhost:3100\//);
      expect(new URL(location).origin, next).toBe(MOCK_SITE_URL);
    }

    const newUser = await request.get(
      "/auth/callback?token_hash=valid-newUser&type=email&next=%2Fpractice",
      { maxRedirects: 0 }
    );
    expect(newUser.status()).toBe(307);
    expect(locationPath(newUser)).toBe("/onboarding");

    const invalidToken = await request.get(
      "/auth/callback?token_hash=invalid&type=email&next=%2Fpractice",
      { maxRedirects: 0 }
    );
    expect(invalidToken.status()).toBe(307);
    expect(locationPath(invalidToken)).toBe("/login?error=auth_callback_failed");

    const forgot = await request.get("/forgot-password", { maxRedirects: 0 });
    expect(forgot.status()).toBe(307);
    expect(locationPath(forgot)).toBe("/login?view=forgot");
  });

  test("lean check rate limit returns 429 with Retry-After", async ({
    request,
  }) => {
    const headers = {
      "content-type": "application/json",
      "x-real-ip": `security-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    };
    for (let index = 0; index < 25; index += 1) {
      const res = await request.post("/api/lean/check", {
        headers,
        data: {},
      });
      expect(res.status(), `request ${index + 1}`).toBe(400);
    }

    const limited = await request.post("/api/lean/check", {
      headers,
      data: {},
    });
    expect(limited.status()).toBe(429);
    expect(Number(limited.headers()["retry-after"])).toBeGreaterThanOrEqual(1);
    expect(limited.headers()["cache-control"]).toContain("no-store");
    expect((await limited.json()).error).toContain("بیش از حد مجاز");
  });
});

test.describe("session cookies and logout", () => {
  test("login sets a SameSite=Lax session cookie and logout clears it", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.locator("#auth-email").fill(FIXTURE_USERS.onboarded.email);
    await page.locator("#auth-password").fill(USER_PASSWORD);
    await page.locator('form button[type="submit"]').click();
    await expect(page).toHaveURL(/\/learn$/);

    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find((cookie) =>
      SESSION_COOKIE.test(cookie.name)
    );
    expect(sessionCookie).toBeTruthy();
    expect(sessionCookie?.path).toBe("/");
    expect(sessionCookie?.sameSite).toBe("Lax");
    // Secure is enabled for HTTPS deployments (E2E runs on http://localhost).

    await page.goto("/profile");
    await expect(
      page.getByRole("heading", { name: FIXTURE_USERS.onboarded.displayName })
    ).toBeVisible();
    await page.getByRole("button", { name: "خروج از حساب" }).click();
    await expect(page).toHaveURL(MOCK_SITE_URL + "/");

    const afterLogout = await page.context().cookies();
    expect(afterLogout.some((c) => SESSION_COOKIE.test(c.name))).toBe(false);
  });
});

test.describe("authorization boundaries", () => {
  test("guarded routes and mutations require authentication", async ({
    request,
  }) => {
    for (const path of GUARDED_ROUTES) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect(res.status(), path).toBe(307);
      expect(locationPath(res), path).toBe(
        `/login?next=${encodeURIComponent(path)}`
      );
    }

    const guestMutation = await request.post("/api/projects", {
      headers: { Origin: MOCK_SITE_URL, "content-type": "application/json" },
      data: { title: "Project without session" },
    });
    expect(guestMutation.status()).toBe(401);

    const guestStar = await request.post(
      "/api/projects/sum-of-naturals/star",
      { headers: { Origin: MOCK_SITE_URL } }
    );
    expect(guestStar.status()).toBe(401);

    const guestComment = await request.post(
      "/api/projects/sum-of-naturals/comments",
      {
        headers: { Origin: MOCK_SITE_URL, "content-type": "application/json" },
        data: { body: "A comment without a session" },
      }
    );
    expect(guestComment.status()).toBe(401);
  });

  test("private projects and comments reject non-owner access", async ({
    mock,
  }) => {
    await mock.seed({
      append: {
        project_comments: [
          {
            id: SEEDED_COMMENT_ID,
            project_id: FIXTURE_PROJECTS[0].id,
            author_id: FIXTURE_USERS.second.id,
            body: "نظر مالک پروژه برای بررسی دسترسی",
            created_at: "2026-12-15T10:00:00.000Z",
            updated_at: "2026-12-15T10:00:00.000Z",
          },
        ],
      },
    });
    const ctx = await authContext("onboarded");
    try {
      const privateProject = await ctx.get(
        `/api/projects/${FIXTURE_PROJECTS[2].slug}`
      );
      expect(privateProject.status()).toBe(404);

      const privateComments = await ctx.get(
        `/api/projects/${FIXTURE_PROJECTS[2].slug}/comments`
      );
      expect(privateComments.status()).toBe(404);

      const privateCommentPost = await ctx.post(
        `/api/projects/${FIXTURE_PROJECTS[2].slug}/comments`,
        {
          headers: { Origin: MOCK_SITE_URL },
          data: { body: "تلاش برای نظر روی پروژه خصوصی" },
        }
      );
      expect([403, 404]).toContain(privateCommentPost.status());

      const foreignProjectEdit = await ctx.patch(
        `/api/projects/${FIXTURE_PROJECTS[0].slug}`,
        {
          headers: { Origin: MOCK_SITE_URL },
          data: { title: "تلاش غیرمجاز برای ویرایش پروژه" },
        }
      );
      expect(foreignProjectEdit.status()).toBe(403);

      const foreignCommentDelete = await ctx.delete(
        `/api/projects/${FIXTURE_PROJECTS[0].slug}/comments/${SEEDED_COMMENT_ID}`,
        { headers: { Origin: MOCK_SITE_URL } }
      );
      expect(foreignCommentDelete.status()).toBe(403);
    } finally {
      await ctx.dispose();
    }

    const owner = await authContext("admin");
    try {
      const allowed = await owner.get(
        `/api/projects/${FIXTURE_PROJECTS[2].slug}`
      );
      expect(allowed.status()).toBe(200);
    } finally {
      await owner.dispose();
    }
  });
});
