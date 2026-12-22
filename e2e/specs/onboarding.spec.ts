import { test, expect } from "../fixtures/test";
import { FIXTURE_USERS } from "../fixtures/data";

function appAlert(page: import("@playwright/test").Page) {
  return page.locator('[role="alert"]:not(#__next-route-announcer__)');
}

test.describe("onboarding flow", () => {
  test("new users are redirected from app routes to onboarding", async ({ page }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("newUser").cookies);
    await page.goto("/learn");
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByRole("heading", { name: "به برهان خوش آمدید" })).toBeVisible();
  });

  test("profile validation then level 1 completes onboarding", async ({ page, mock }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("newUser").cookies);
    await page.goto("/onboarding");
    const nameInput = page.locator("#onboarding-display-name");
    await nameInput.fill("x");
    await page.getByRole("button", { name: "ادامه" }).click();
    await expect(appAlert(page)).toContainText("نام نمایشی باید حداقل ۲ کاراکتر باشد.");
    await nameInput.fill("تازه‌کار برهان");
    await page.getByRole("button", { name: "ادامه" }).click();
    await expect(page.getByRole("heading", { name: "آشنایی شما با Lean 4 و اثبات صوری در چه حدی است؟" })).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(5);
    await expect(page.getByRole("radio").first()).toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: "شروع یادگیری از صفر" }).click();
    await expect(page).toHaveURL(/\/learn$/);
    const state = await mock.state();
    const profile = state.tables.profiles.find((p: any) => p.id === FIXTURE_USERS.newUser.id);
    expect(profile.onboarding_completed).toBe(true);
    expect(profile.display_name).toBe("تازه‌کار برهان");
    expect(profile.skill_level).toBe(1);
    const calls = await mock.calls();
    expect(calls.some((c: any) => c.name === "complete_onboarding" || c.path?.includes("complete_onboarding"))).toBe(true);
  });

  test("level 2 placement shows missed result on wrong answer and retry back preserves level", async ({ page, mock }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("newUser").cookies);
    await page.goto("/onboarding");
    await page.locator("#onboarding-display-name").fill("کاربر سطح دو");
    await page.getByRole("button", { name: "ادامه" }).click();
    await page.getByRole("radio").nth(1).click();
    await expect(page.getByRole("radio").nth(1)).toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: "بازگشت" }).click();
    await expect(page.getByRole("heading", { name: "به برهان خوش آمدید" })).toBeVisible();
    await expect(page.locator("#onboarding-display-name")).toHaveValue("کاربر سطح دو");
    await page.getByRole("button", { name: "ادامه" }).click();
    await expect(page.getByRole("radio").nth(1)).toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: "ادامه به پرسش کوتاه" }).click();
    await expect(page.getByRole("heading", { name: "بازنویسی معکوس و لم‌های اعداد طبیعی" })).toBeVisible();
    await page.getByRole("button", { name: "rfl", exact: true }).click();
    await page.getByRole("button", { name: "بررسی پاسخ" }).click();
    await expect(page.getByRole("heading", { name: "پیشنهاد ما برای شروع مطمئن‌تر" })).toBeVisible();
    await page.getByRole("button", { name: "شروع از مسیر پیشنهادی" }).click();
    await expect(page).toHaveURL(/\/learn$/);
    const state = await mock.state();
    const profile = state.tables.profiles.find((p: any) => p.id === FIXTURE_USERS.newUser.id);
    expect(profile.onboarding_completed).toBe(true);
    expect(profile.placement_lesson_slug).toBe("rewriting-rw");
  });

  test("level 2 correct placement passes and submits payload", async ({ page, mock }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("newUser").cookies);
    await page.goto("/onboarding");
    await page.locator("#onboarding-display-name").fill("کاربر سطح دو");
    await page.getByRole("button", { name: "ادامه" }).click();
    await page.getByRole("radio").nth(1).click();
    await page.getByRole("button", { name: "ادامه به پرسش کوتاه" }).click();
    await page.getByRole("button", { name: "rw [Nat.add_zero, ← h]", exact: true }).click();
    await page.getByRole("button", { name: "بررسی پاسخ" }).click();
    await expect(page.getByRole("heading", { name: "تعیین‌سطح با موفقیت تأیید شد" })).toBeVisible();
    await page.getByRole("button", { name: "ورود به مسیر یادگیری" }).click();
    await expect(page).toHaveURL(/\/learn$/);
    const state = await mock.state();
    const profile = state.tables.profiles.find((p: any) => p.id === FIXTURE_USERS.newUser.id);
    expect(profile.skill_level).toBe(2);
    expect(profile.placement_lesson_slug).toBe("implication-intro");
  });

  test("RPC failure keeps user on step with error and retry succeeds", async ({ page, mock }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("newUser").cookies);
    await mock.fail({ match: "/rpc/complete_onboarding", method: "POST", status: 500, body: { message: "boom" }, times: 1 });
    await page.goto("/onboarding");
    await page.locator("#onboarding-display-name").fill("کاربر خطا");
    await page.getByRole("button", { name: "ادامه" }).click();
    await page.getByRole("button", { name: "شروع یادگیری از صفر" }).click();
    await expect(appAlert(page)).toBeVisible();
    await expect(page.getByRole("heading", { name: "آشنایی شما با Lean 4 و اثبات صوری در چه حدی است؟" })).toBeVisible();
    await page.getByRole("button", { name: "شروع یادگیری از صفر" }).click();
    await expect(page).toHaveURL(/\/learn$/);
  });
});
