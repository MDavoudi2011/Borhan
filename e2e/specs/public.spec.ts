import { test, expect } from "../fixtures/test";
import { MOCK_SITE_URL } from "../fixtures/data";

test.describe("public marketing, auth pages, metadata and 404", () => {
  test("landing renders hero, sections, curriculum and CTAs", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("اثبات صوری ریاضی را");
    await expect(page.locator("#what-is-lean")).toBeVisible();
    await expect(page.locator("#applications")).toBeVisible();
    await expect(page.locator("#curriculum")).toBeVisible();
    await expect(page.getByText("سرفصل‌های آموزشی").first()).toBeVisible();
    await expect(page.getByText("اولین قضیهٔ خود را همین امروز اثبات کنید")).toBeVisible();
    await expect(page.getByRole("button", { name: "شروع رایگان" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "ورود / ثبت‌نام" }).first()).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("landing CTA navigates to signup and guarded learn", async ({ page }) => {
    await page.goto("/");
    await page.locator("main").getByRole("button", { name: "ورود / ثبت‌نام" }).first().click();
    await expect(page).toHaveURL(/\/signup$/);
    await page.goto("/");
    await page.locator("main").getByRole("button", { name: "شروع رایگان" }).first().click();
    await expect(page).toHaveURL(/\/login\?next=(%2F|\/)learn/);
  });

  test("login and signup tabs switch and validate fields", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "ورود به برهان" })).toBeVisible();
    await expect(page.getByRole("button", { name: "ادامه با گوگل" })).toBeVisible();
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByText("لطفاً نشانی ایمیل خود را وارد کنید.")).toBeVisible();
    await expect(page.getByText("لطفاً رمز عبور خود را وارد کنید.")).toBeVisible();
    await page.locator("#auth-email").fill("not-an-email");
    await page.locator("#auth-password").fill("whatever");
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByText("نشانی ایمیل واردشده معتبر نیست.")).toBeVisible();
    await page.getByRole("tab", { name: "ثبت‌نام", exact: true }).click();
    await expect(page.getByRole("heading", { name: "ساخت حساب در برهان" })).toBeVisible();
    await page.locator("#auth-email").fill("fresh@borhan.test");
    await page.locator("#auth-password").fill("short");
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByText("رمز عبور باید دست‌کم ۸ کاراکتر باشد.")).toBeVisible();
    await page.getByRole("tab", { name: "ورود", exact: true }).click();
    await expect(page.getByRole("heading", { name: "ورود به برهان" })).toBeVisible();
  });

  test("forgot password redirects and shows sent confirmation", async ({ page }) => {
    await page.goto("/forgot-password");
    await expect(page).toHaveURL(/\/login\?view=forgot$/);
    await expect(page.getByRole("heading", { name: "بازیابی رمز عبور" })).toBeVisible();
    await page.locator("#forgot-email").fill("onboarded@borhan.test");
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByRole("heading", { name: "لینک بازیابی ارسال شد" })).toBeVisible();
    await page.getByRole("button", { name: "بازگشت به ورود" }).click();
    await expect(page.getByRole("heading", { name: "ورود به برهان" })).toBeVisible();
  });

  test("reset password shows unauthenticated state for guests", async ({ page }) => {
    await page.goto("/reset-password");
    await expect(page.getByRole("heading", { name: "تعیین رمز عبور جدید" })).toBeVisible();
    await expect(page.getByText("پیوند بازیابی رمز عبور نامعتبر یا منقضی شده است")).toBeVisible();
    await expect(page.getByRole("button", { name: "درخواست لینک جدید" })).toBeVisible();
  });

  test("design system renders sections and theme toggle works", async ({ page }) => {
    await page.goto("/design-system");
    await expect(page.locator("main")).toBeVisible();
    const html = page.locator("html");
    const before = await html.getAttribute("class");
    const toggle = page.getByRole("button", { name: /تیره|روشن|تم/ }).first();
    if (await toggle.count()) {
      await toggle.click();
      await expect.poll(async () => await html.getAttribute("class")).not.toBe(before);
    }
  });

  test("metadata routes respond with expected content", async ({ request }) => {
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Sitemap");

    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.status()).toBe(200);
    const manifestJson = await manifest.json();
    expect(manifestJson.name).toBeTruthy();

    const og = await request.get("/opengraph-image");
    expect(og.status()).toBe(200);
    expect(og.headers()["content-type"]).toMatch(/^image\//);
  });

  test("unknown route renders localized 404 with navigation recovery", async ({ page }) => {
    await page.goto("/this-route-does-not-exist");
    await expect(page.getByRole("heading", { name: "صفحهٔ مورد نظر پیدا نشد" })).toBeVisible();
    await expect(page.getByRole("button", { name: "صفحهٔ اصلی" })).toBeVisible();
    await page.getByRole("button", { name: "صفحهٔ اصلی" }).click();
    await expect(page).toHaveURL(MOCK_SITE_URL + "/");
  });
});
