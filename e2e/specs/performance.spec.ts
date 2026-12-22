import fs from "node:fs";
import path from "node:path";
import type { Page, Response } from "@playwright/test";
import { test, expect } from "../fixtures/test";
import { POST_IDS } from "../fixtures/data";

const { inductionQuestion } = POST_IDS;

function katexChunkNames(): string[] {
  const dir = path.join(".next", "static", "chunks");
  return fs
    .readdirSync(dir)
    .filter(
      (file) =>
        file.endsWith(".js") &&
        fs.readFileSync(path.join(dir, file), "utf8").includes("KaTeX")
    );
}

function collectKatexResponses(page: Page, katexChunks: string[]) {
  const seen = new Set<string>();
  const handler = (res: Response) => {
    if (res.status() !== 200) return;
    const name = res.url().split("/").pop() ?? "";
    if (katexChunks.includes(name)) seen.add(name);
  };
  page.on("response", handler);
  return {
    seen,
    stop: () => page.off("response", handler),
  };
}

test.describe("performance: console health, budgets and lazy chunks", () => {
  test.use({ role: "onboarded" });

  test("core routes load cleanly and within smoke performance budgets", async ({
    page,
  }, testInfo) => {
    test.setTimeout(180_000);
    const routes = [
      "/",
      "/login",
      "/learn",
      "/practice",
      "/projects",
      "/community",
      "/leaderboard",
      "/profile",
      "/projects/sum-of-naturals",
      `/community/${inductionQuestion}`,
    ];
    const dclBudgetMs = Number(process.env.PERF_DCL_BUDGET_MS ?? 15_000);
    const lcpBudgetMs = Number(process.env.PERF_LCP_BUDGET_MS ?? 15_000);

    await page.addInitScript(() => {
      (window as unknown as { __lcp?: number }).__lcp = 0;
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            (window as unknown as { __lcp?: number }).__lcp = entry.startTime;
          }
        }).observe({ type: "largest-contentful-paint", buffered: true });
      } catch {
        // LCP observer is unsupported in some engines; budget stays 0.
      }
    });

    const metrics: Array<{ route: string; dclMs: number; lcpMs: number }> = [];
    const problems: unknown[] = [];

    for (const route of routes) {
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      const badResponses: string[] = [];
      const failedRequests: string[] = [];

      const onConsole = (msg: { type: () => string; text: () => string }) => {
        if (msg.type() === "error") consoleErrors.push(msg.text().slice(0, 300));
      };
      const onPageError = (err: Error) => pageErrors.push(err.message.slice(0, 300));
      const onResponse = (res: Response) => {
        if (res.status() >= 400) {
          badResponses.push(`${res.status()} ${new URL(res.url()).pathname}`);
        }
      };
      const onRequestFailed = (req: {
        url: () => string;
        failure: () => { errorText?: string } | null;
      }) => {
        const url = req.url();
        const errorText = req.failure()?.errorText ?? "";
        if (/ERR_ABORTED|NS_BINDING_ABORTED/i.test(errorText)) return;
        if (url.includes("_rsc=")) return;
        failedRequests.push(`${url.slice(0, 160)} (${errorText})`);
      };

      page.on("console", onConsole as never);
      page.on("pageerror", onPageError);
      page.on("response", onResponse);
      page.on("requestfailed", onRequestFailed as never);

      try {
        await page.goto(route, { waitUntil: "load" });
        await page.waitForTimeout(700);
        const perf = await page.evaluate(() => {
          const nav = performance.getEntriesByType(
            "navigation"
          )[0] as PerformanceNavigationTiming | undefined;
          return {
            dclMs: Math.round(nav?.domContentLoadedEventEnd ?? 0),
            lcpMs: Math.round(
              (window as unknown as { __lcp?: number }).__lcp ?? 0
            ),
          };
        });
        metrics.push({ route, ...perf });

        if (
          consoleErrors.length ||
          pageErrors.length ||
          badResponses.length ||
          failedRequests.length
        ) {
          problems.push({
            route,
            consoleErrors,
            pageErrors,
            badResponses,
            failedRequests,
          });
        }
        expect(perf.dclMs, `${route} DCL budget`).toBeLessThanOrEqual(dclBudgetMs);
        expect(perf.lcpMs, `${route} LCP budget`).toBeLessThanOrEqual(lcpBudgetMs);
      } finally {
        page.off("console", onConsole as never);
        page.off("pageerror", onPageError);
        page.off("response", onResponse);
        page.off("requestfailed", onRequestFailed as never);
      }
    }

    await testInfo.attach("perf-metrics.json", {
      body: JSON.stringify(
        { budgets: { dclBudgetMs, lcpBudgetMs }, metrics },
        null,
        2
      ),
      contentType: "application/json",
    });

    expect(problems, JSON.stringify(problems, null, 2)).toEqual([]);
  });

  test("core routes do not issue duplicate API request storms", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const routes = [
      "/",
      "/learn",
      "/practice",
      "/projects",
      "/community",
      "/leaderboard",
      "/profile",
    ];

    for (const route of routes) {
      const counts: Record<string, number> = {};
      const onRequest = (req: { url: () => string }) => {
        const url = new URL(req.url());
        if (url.origin !== new URL(page.url()).origin) return;
        if (!url.pathname.startsWith("/api/")) return;
        counts[url.pathname] = (counts[url.pathname] ?? 0) + 1;
      };
      page.on("request", onRequest as never);
      try {
        await page.goto(route, { waitUntil: "load" });
        await page.waitForTimeout(700);
      } finally {
        page.off("request", onRequest as never);
      }

      for (const [apiPath, count] of Object.entries(counts)) {
        expect(count, `${route} fetched ${apiPath} ${count} times`).toBeLessThanOrEqual(2);
      }
      const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
      expect(total, `${route} total API requests: ${JSON.stringify(counts)}`).toBeLessThanOrEqual(4);
    }
  });

  test("KaTeX stays lazy on math-free lists and renders on math detail pages", async ({
    page,
    mock,
  }) => {
    test.setTimeout(120_000);
    const katexChunks = katexChunkNames();
    expect(katexChunks.length, "build should contain a KaTeX chunk").toBeGreaterThan(0);

    for (const route of [
      "/",
      "/learn",
      "/projects",
      "/community",
      "/leaderboard",
      "/profile",
    ]) {
      const tracker = collectKatexResponses(page, katexChunks);
      try {
        await page.goto(route, { waitUntil: "load" });
        await page.waitForTimeout(500);
      } finally {
        tracker.stop();
      }
      expect(
        [...tracker.seen],
        `${route} should not load KaTeX chunks`
      ).toEqual([]);
    }

    await mock.seed({
      update: [
        {
          table: "projects",
          match: { slug: "sum-of-naturals" },
          patch: {
            notes_md: "# جمع اعداد طبیعی\n\nفرمول $a + 0 = a$ را ببینید.",
          },
        },
        {
          table: "forum_posts",
          match: { id: inductionQuestion },
          patch: {
            body: "در اثبات استقرایی از $a + 0 = a$ شروع کنید.",
          },
        },
      ],
    });

    const projectTracker = collectKatexResponses(page, katexChunks);
    try {
      await page.goto("/projects/sum-of-naturals", { waitUntil: "load" });
      await expect(page.locator(".katex").first()).toBeVisible();
    } finally {
      projectTracker.stop();
    }
    expect([...projectTracker.seen].length, "project detail loads KaTeX").toBeGreaterThan(0);

    const postTracker = collectKatexResponses(page, katexChunks);
    try {
      await page.goto(`/community/${inductionQuestion}`, { waitUntil: "load" });
      await expect(page.locator(".katex").first()).toBeVisible();
    } finally {
      postTracker.stop();
    }
    expect([...postTracker.seen].length, "community math detail loads KaTeX").toBeGreaterThan(0);
  });
});
