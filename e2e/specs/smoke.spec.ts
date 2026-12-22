import { test, expect } from "../fixtures/test";
import { FIXTURE_UNITS } from "../fixtures/data";

test.describe("public smoke", () => {
  test("landing renders hero, CTAs and curriculum preview @cross-browser @mobile", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    await page.goto("/");
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Lean 4");
    await expect(page.getByRole("button", { name: "شروع رایگان" }).first()).toHaveAttribute("href", "/learn");
    await expect(page.getByRole("button", { name: "ورود / ثبت‌نام" }).first()).toBeVisible();
    // Curriculum preview resolves from the mock Supabase fixtures.
    await expect(page.getByRole("heading", { name: "سرفصل‌های آموزشی" })).toBeVisible();
    await expect(page.getByText(FIXTURE_UNITS[0].title).first()).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test("login page shows email/password form @cross-browser @mobile", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("heading", { name: "ورود به برهان" })).toBeVisible();
    await expect(page.getByLabel("ایمیل")).toBeVisible();
    await expect(page.getByLabel("رمز عبور", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "ادامه با گوگل" })).toBeVisible();
  });

  test("signup tab renders and forgot-password opens @cross-browser", async ({ page }) => {
    await page.goto("/signup");
    await expect(page.getByRole("heading", { name: "ساخت حساب در برهان" })).toBeVisible();
    await page.getByRole("tab", { name: "ورود", exact: true }).click();
    await expect(page.getByRole("heading", { name: "ورود به برهان" })).toBeVisible();
    await page.getByRole("button", { name: "رمز عبور را فراموش کرده‌اید؟" }).click();
    await expect(page.getByRole("heading", { name: /بازیابی رمز عبور/ })).toBeVisible();
  });
});
