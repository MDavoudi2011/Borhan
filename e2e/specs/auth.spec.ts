import { test, expect } from "../fixtures/test";
import { FIXTURE_USERS, USER_PASSWORD, VALID_OTP } from "../fixtures/data";

function appAlert(page: import("@playwright/test").Page) {
  return page.locator('[role="alert"]:not(#__next-route-announcer__)');
}

test.describe("auth lifecycle, guards and logout", () => {
  test("guards redirect guests with safe next and allow guest public pages", async ({ page }) => {
    for (const path of ["/learn", "/practice", "/leaderboard", "/profile"]) {
      await page.goto(path);
      await expect(page).toHaveURL(new RegExp("/login\\?next=" + encodeURIComponent(path).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    }
    await page.goto("/projects");
    await expect(page).toHaveURL(/\/projects$/);
    await page.goto("/community");
    await expect(page).toHaveURL(/\/community$/);
    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/login/);
  });

  test("invalid credentials show an error alert", async ({ page }) => {
    await page.goto("/login");
    await page.locator("#auth-email").fill(FIXTURE_USERS.onboarded.email);
    await page.locator("#auth-password").fill("wrong-password");
    await page.locator('form button[type="submit"]').click();
    await expect(appAlert(page)).toContainText("ایمیل یا رمز عبور نادرست است.");
    await expect(page).toHaveURL(/\/login/);
  });

  test("login honors safe next param and onboarded default", async ({ page }) => {
    await page.goto("/login?next=%2Fpractice");
    await page.locator("#auth-email").fill(FIXTURE_USERS.onboarded.email);
    await page.locator("#auth-password").fill(USER_PASSWORD);
    await page.locator('form button[type="submit"]').click();
    await expect(page).toHaveURL(/\/practice$/);
    await expect(page.getByRole("heading", { name: "بانک تمرین‌ها" })).toBeVisible();
  });

  test("login redirects new users to onboarding", async ({ page }) => {
    await page.goto("/login");
    await page.locator("#auth-email").fill(FIXTURE_USERS.newUser.email);
    await page.locator("#auth-password").fill(USER_PASSWORD);
    await page.locator('form button[type="submit"]').click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByRole("heading", { name: "به برهان خوش آمدید" })).toBeVisible();
  });

  test("login ignores external next param", async ({ page }) => {
    await page.goto("/login?next=https%3A%2F%2Fevil.example%2Fphish");
    await page.locator("#auth-email").fill(FIXTURE_USERS.onboarded.email);
    await page.locator("#auth-password").fill(USER_PASSWORD);
    await page.locator('form button[type="submit"]').click();
    await expect(page).toHaveURL(/localhost:3100\/(learn)?$/);
  });

  test("signup validates then verifies OTP and enters onboarding", async ({ page }) => {
    await page.goto("/signup");
    await page.locator("#auth-email").fill("fresh@borhan.test");
    await page.locator("#auth-password").fill("password123");
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByRole("heading", { name: "تأیید ایمیل" })).toBeVisible();
    await expect(page.getByRole("button", { name: /ارسال مجدد تا/ })).toBeDisabled();
    await page.getByRole("button", { name: "تأیید و ورود" }).click();
    await expect(page.getByText("لطفاً کد ۶ رقمی را کامل وارد کنید.")).toBeVisible();
    await page.getByLabel("رقم 1").fill(VALID_OTP);
    await page.getByRole("button", { name: "تأیید و ورود" }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
  });

  test("unconfirmed email login offers OTP step and invalid code errors", async ({ page }) => {
    await page.goto("/login");
    await page.locator("#auth-email").fill(FIXTURE_USERS.unconfirmed.email);
    await page.locator("#auth-password").fill(USER_PASSWORD);
    await page.locator('form button[type="submit"]').click();
    await expect(appAlert(page)).toContainText("ایمیل شما هنوز تأیید نشده است");
    await page.getByRole("button", { name: "وارد کردن کد تأیید ایمیل" }).click();
    await expect(page.getByRole("heading", { name: "تأیید ایمیل" })).toBeVisible();
    await page.getByLabel("رقم 1").fill("000000");
    await page.getByRole("button", { name: "تأیید و ورود" }).click();
    await expect(appAlert(page)).toBeVisible();
    await page.getByRole("button", { name: "ویرایش ایمیل" }).click();
    await expect(page.getByRole("heading", { name: "ساخت حساب در برهان" })).toBeVisible();
  });

  test("duplicate signup shows already registered error", async ({ page }) => {
    await page.goto("/signup");
    await page.locator("#auth-email").fill(FIXTURE_USERS.onboarded.email);
    await page.locator("#auth-password").fill("password123");
    await page.locator('form button[type="submit"]').click();
    await expect(appAlert(page)).toContainText("از قبل ثبت شده است");
  });

  test("reset password validates mismatch and updates password", async ({ page, role }) => {
    void role;
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("onboarded").cookies);
    await page.goto("/reset-password");
    await expect(page.getByRole("heading", { name: "تعیین رمز عبور جدید" })).toBeVisible();
    await page.locator("#reset-password").fill("short");
    await page.locator("#reset-confirm").fill("short");
    await page.getByRole("button", { name: "ذخیرهٔ رمز جدید" }).click();
    await expect(appAlert(page)).toContainText("رمز عبور باید دست‌کم ۸ کاراکتر باشد.");
    await page.locator("#reset-password").fill("newpassword123");
    await page.locator("#reset-confirm").fill("different123");
    await page.getByRole("button", { name: "ذخیرهٔ رمز جدید" }).click();
    await expect(appAlert(page)).toContainText("یکسان نیستند");
    await page.locator("#reset-confirm").fill("newpassword123");
    await page.getByRole("button", { name: "ذخیرهٔ رمز جدید" }).click();
    await expect(page.getByText("رمز عبور شما با موفقیت تغییر کرد")).toBeVisible();
    await expect(page).toHaveURL(/\/learn$/, { timeout: 5000 });
  });

  test("logout clears session and re-protects guarded routes", async ({ page }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("onboarded").cookies);
    await page.goto("/profile");
    await expect(page.getByRole("heading", { name: FIXTURE_USERS.onboarded.displayName })).toBeVisible();
    await page.getByRole("button", { name: "خروج از حساب" }).click();
    await expect(page).toHaveURL(/localhost:3100\/$/);
    await expect(page.getByRole("button", { name: "ورود / ثبت‌نام" }).first()).toBeVisible();
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/login\?next=/);
  });
});
