import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

/**
 * E2E runs against a production build wired to a deterministic local mock
 * Supabase (see e2e/start-app.ts). No real Supabase/Lean env is required.
 *
 * Tags:
 *  - @cross-browser: runs on Chromium, Firefox and WebKit.
 *  - @mobile: runs on the mobile Chromium project.
 *  - @visual: screenshot snapshots, run with `npm run test:e2e:visual`.
 */
export default defineConfig({
  testDir: "./e2e/specs",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // The local mock Supabase server keeps global state per test, so tests must run serially.
  workers: 1,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.02, animations: "disabled" },
  },
  reporter: process.env.CI
    ? [["list"], ["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    locale: "fa-IR",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "setup",
      testDir: "./e2e/setup",
      testMatch: /auth\.setup\.ts/,
    },
    {
      name: "chromium",
      testIgnore: /visual\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
    },
    {
      name: "firefox",
      grep: /@cross-browser/,
      testIgnore: /visual\.spec\.ts/,
      use: { ...devices["Desktop Firefox"] },
      dependencies: ["setup"],
    },
    {
      name: "webkit",
      grep: /@cross-browser/,
      testIgnore: /visual\.spec\.ts/,
      use: { ...devices["Desktop Safari"] },
      dependencies: ["setup"],
    },
    {
      name: "mobile-chromium",
      grep: /@mobile/,
      testIgnore: /visual\.spec\.ts/,
      use: { ...devices["Pixel 7"] },
      dependencies: ["setup"],
    },
    {
      name: "visual",
      testMatch: /visual\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
      snapshotPathTemplate:
        "{testDir}/__screenshots__/{testFilePath}/{arg}{ext}",
    },
  ],
  webServer: {
    command: "node node_modules/tsx/dist/cli.mjs e2e/start-app.ts",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
