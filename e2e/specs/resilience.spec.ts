import { test, expect } from "../fixtures/test";
import { storageStateFor } from "../fixtures/auth";
import { FIXTURE_USERS, POST_IDS, USER_PASSWORD } from "../fixtures/data";

const SOLUTION = "example (a : Nat) : a + 0 = a := by\n  rfl";

function appAlert(page: import("@playwright/test").Page) {
  return page.locator('[role="alert"]:not(#__next-route-announcer__)');
}

function trackPageErrors(page: import("@playwright/test").Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

test.describe("practice hub load failure", () => {
  test.use({ role: "onboarded" });

  test("shows retry card on initial failure and recovers on retry", async ({
    page,
    mock,
  }) => {
    const errors = trackPageErrors(page);
    await mock.fail({
      match: "/rest/v1/practice_exercises",
      method: "GET",
      status: 500,
      body: { message: "boom" },
    });
    await page.goto("/practice");
    await expect(
      page.getByRole("heading", { name: "بارگذاری تمرین‌ها ناموفق بود" })
    ).toBeVisible();
    await mock.clearFailures();
    await page.getByRole("button", { name: "تلاش مجدد" }).click();
    await expect(page.getByRole("heading", { name: "بانک تمرین‌ها" })).toBeVisible();
    await expect(page.locator('a[href="/practice/add-zero-right"]')).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe("auth failures", () => {
  test.use({ role: "guest" });

  test("login server error and offline failure show friendly alert and recover", async ({
    page,
    mock,
  }) => {
    const errors = trackPageErrors(page);
    await page.goto("/login");
    await page.locator("#auth-email").fill(FIXTURE_USERS.onboarded.email);
    await page.locator("#auth-password").fill(USER_PASSWORD);

    await mock.fail({
      match: "/auth/v1/token",
      method: "POST",
      status: 500,
      body: { error_description: "server boom" },
      times: 1,
    });
    await page.locator('form button[type="submit"]').click();
    await expect(appAlert(page)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);

    await mock.fail({ match: "/auth/v1/token", method: "POST", abort: true });
    await page.locator('form button[type="submit"]').click();
    await expect(appAlert(page)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
    await mock.clearFailures();

    await page.locator('form button[type="submit"]').click();
    await expect(page).toHaveURL(/\/learn$/, { timeout: 15000 });
    expect(errors).toEqual([]);
  });

  test("expired session redirects guarded routes to login with next", async ({
    page,
    mock,
  }) => {
    await page.context().addCookies(storageStateFor("onboarded").cookies);
    await page.goto("/projects");
    await mock.fail({
      match: "/auth/v1/user",
      method: "GET",
      status: 401,
      body: { message: "invalid JWT" },
    });
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/login\?next=%2Fprofile$/);
    await expect(page.getByRole("heading", { name: "ورود به برهان" })).toBeVisible();
    await mock.clearFailures();
  });
});

test.describe("expired session mutations", () => {
  test.use({ role: "onboarded" });

  test("star mutation with an expired session shows the login error and keeps state", async ({
    page,
    mock,
  }) => {
    const errors = trackPageErrors(page);
    await page.goto("/projects/sum-of-naturals");
    const star = page.getByRole("button", { name: "ستاره‌دار کردن پروژه" });
    await expect(star).toHaveAttribute("aria-pressed", "true");

    await mock.fail({
      match: "/auth/v1/user",
      method: "GET",
      status: 401,
      body: { message: "invalid JWT" },
    });
    await star.click();
    await expect(appAlert(page).first()).toContainText(
      "برای ستاره‌دار کردن پروژه باید وارد حساب کاربری شوید."
    );
    await expect(star).toHaveAttribute("aria-pressed", "true");
    await mock.clearFailures();
    expect(errors).toEqual([]);
  });

  test("onboarding network failure keeps the typed profile data for retry", async ({
    page,
    mock,
  }) => {
    const errors = trackPageErrors(page);
    await page.context().addCookies(storageStateFor("newUser").cookies);
    await mock.fail({
      match: "/rpc/complete_onboarding",
      method: "POST",
      abort: true,
    });
    await page.goto("/onboarding");
    await page.locator("#onboarding-display-name").fill("کاربر شبکه");
    await page.getByRole("button", { name: "ادامه" }).click();
    await expect(
      page.getByRole("heading", {
        name: "آشنایی شما با Lean 4 و اثبات صوری در چه حدی است؟",
      })
    ).toBeVisible();
    await page.getByRole("button", { name: "شروع یادگیری از صفر" }).click();
    await expect(appAlert(page)).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "آشنایی شما با Lean 4 و اثبات صوری در چه حدی است؟",
      })
    ).toBeVisible();
    await mock.clearFailures();
    await page.getByRole("button", { name: "بازگشت" }).click();
    await expect(page.locator("#onboarding-display-name")).toHaveValue("کاربر شبکه");
    await page.getByRole("button", { name: "ادامه" }).click();
    await page.getByRole("button", { name: "شروع یادگیری از صفر" }).click();
    await expect(page).toHaveURL(/\/learn$/);
    expect(errors).toEqual([]);
  });
});

test.describe("lean runner resilience", () => {
  test.use({ role: "guest" });

  test("network failure falls back to the local engine and can be rerun", async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    await page.route("**/api/lean/check", (route) => route.abort("failed"));
    await page.goto("/community/" + POST_IDS.stuckProof);
    await page.getByRole("button", { name: "اجرا" }).click();
    await expect(page.getByText("موتور سریع داخلی")).toBeVisible();
    await expect(page.getByRole("button", { name: "اجرای مجدد" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("warming-up result shows a status notice and retry succeeds", async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    let calls = 0;
    await page.route("**/api/lean/check", async (route) => {
      calls += 1;
      if (calls === 1) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: false,
            accomplished: false,
            goals: [],
            error: {
              line: 1,
              messageFa: "موتور Lean در حال آماده‌سازی است. چند لحظه بعد دوباره تلاش کنید.",
            },
            engine: "local-fallback",
            warmingUp: true,
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          accomplished: true,
          goals: [],
          engine: "lean4-kernel",
        }),
      });
    });
    await page.goto("/community/" + POST_IDS.stuckProof);
    await page.getByRole("button", { name: "اجرا" }).click();
    await expect(page.getByRole("status")).toContainText(
      "موتور Lean در حال آماده‌سازی است"
    );
    await page.getByRole("button", { name: "اجرای مجدد" }).click();
    await expect(page.getByText("اثبات کامل و بدون خطاست", { exact: false })).toBeVisible();
    expect(calls).toBe(2);
    expect(errors).toEqual([]);
  });
});

test.describe("practice workspace stale requests", () => {
  test.use({ role: "onboarded" });

  test("reset during an in-flight check ignores the old result", async ({ page }) => {
    const errors = trackPageErrors(page);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let requestSeen = false;
    await page.route("**/api/lean/check", async (route) => {
      requestSeen = true;
      await gate;
      try {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            accomplished: true,
            goals: [],
            engine: "lean4-kernel",
          }),
        });
      } catch {
        // Request was aborted when the workspace reset.
      }
    });

    await page.goto("/practice/add-zero-right");
    const editor = page.getByLabel("ویرایشگر کد Lean 4");
    await editor.fill(SOLUTION);
    await page.getByRole("button", { name: "بررسی اثبات" }).click();
    await expect.poll(() => requestSeen).toBe(true);
    await page.getByRole("button", { name: "بازنشانی" }).click();
    await expect(editor).toHaveValue(/example \(a : Nat\) : a \+ 0 = a/);
    release();
    await page.waitForTimeout(400);
    await expect(
      page.getByRole("heading", { name: "تمرین با موفقیت اثبات شد" })
    ).toHaveCount(0);
    await expect(page.getByRole("button", { name: "بررسی اثبات" })).toBeEnabled();
    expect(errors).toEqual([]);
  });

  test("navigating away during an in-flight check does not leak results", async ({
    page,
  }) => {
    const errors = trackPageErrors(page);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let requestSeen = false;
    await page.route("**/api/lean/check", async (route) => {
      requestSeen = true;
      await gate;
      try {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            accomplished: true,
            goals: [],
            engine: "lean4-kernel",
          }),
        });
      } catch {
        // Request was aborted when navigating away.
      }
    });

    await page.goto("/practice/add-zero-right");
    await page.getByLabel("ویرایشگر کد Lean 4").fill(SOLUTION);
    await page.getByRole("button", { name: "بررسی اثبات" }).click();
    await expect.poll(() => requestSeen).toBe(true);
    await page.getByRole("button", { name: "بازگشت به بخش تمرین" }).click();
    await expect(page).toHaveURL(/\/practice$/);
    await expect(page.getByRole("heading", { name: "بانک تمرین‌ها" })).toBeVisible();
    release();
    await page.waitForTimeout(400);
    await expect(
      page.getByRole("heading", { name: "تمرین با موفقیت اثبات شد" })
    ).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
