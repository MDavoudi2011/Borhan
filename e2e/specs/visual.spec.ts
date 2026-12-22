import type { Locator, Page } from "@playwright/test";
import { test, expect } from "../fixtures/test";
import { FIXTURE_USERS } from "../fixtures/data";

const FIXED_TIME = new Date("2026-12-22T12:00:00.000Z");

interface VisualPage {
  name: string;
  path: string;
  ready: (page: Page) => Locator;
}

const PAGES: VisualPage[] = [
  {
    name: "landing",
    path: "/",
    ready: (page) => page.getByRole("heading", { level: 1 }).first(),
  },
  {
    name: "login",
    path: "/login",
    ready: (page) => page.locator("#auth-email"),
  },
  {
    name: "learn-roadmap",
    path: "/learn",
    ready: (page) =>
      page.getByRole("heading", { level: 1, name: "مسیر یادگیری" }),
  },
  {
    name: "practice-workspace",
    path: "/practice/add-zero-right",
    ready: (page) =>
      page.getByRole("heading", {
        level: 1,
        name: "جمع با صفر در سمت راست",
      }),
  },
  {
    name: "project-workspace",
    path: "/projects/sum-of-naturals",
    ready: (page) =>
      page.getByRole("heading", { level: 1, name: "جمع اعداد طبیعی" }),
  },
  {
    name: "community-feed",
    path: "/community",
    ready: (page) =>
      page.locator('section[aria-label="فهرست گفتگوها"] article').first(),
  },
  {
    name: "leaderboard",
    path: "/leaderboard",
    ready: (page) => page.locator('section[aria-label="جایگاه فعلی شما"]'),
  },
  {
    name: "profile",
    path: "/profile",
    ready: (page) =>
      page.getByRole("heading", { name: FIXTURE_USERS.onboarded.displayName }),
  },
];

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const;

const THEMES = ["light", "dark"] as const;

test.describe("visual regression: deterministic pages", () => {
  test.use({ role: "onboarded" });

  for (const pageDef of PAGES) {
    test(pageDef.name + " light/dark desktop/mobile snapshots", async ({
      page,
    }) => {
      await page.clock.install({ time: FIXED_TIME });
      await page.clock.setFixedTime(FIXED_TIME);

      for (const viewport of VIEWPORTS) {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        for (const theme of THEMES) {
          await page.addInitScript((nextTheme) => {
            try {
              window.localStorage.setItem("borhan_theme", nextTheme);
            } catch {
              // ignore
            }
          }, theme);

          await page.goto(pageDef.path, { waitUntil: "load" });
          await pageDef.ready(page).waitFor({ state: "visible" });
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(300);

          await expect(page).toHaveScreenshot(
            pageDef.name + "-" + theme + "-" + viewport.name + ".png",
            {
              animations: "disabled",
              caret: "hide",
              maxDiffPixelRatio: Number(process.env.VISUAL_MAX_DIFF_RATIO ?? 0.03),
              mask: [page.locator("time")],
            }
          );
        }
      }
    });
  }
});
