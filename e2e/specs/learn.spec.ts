import { test, expect } from "../fixtures/test";
import { FIXTURE_USERS } from "../fixtures/data";

async function advanceLessonToCodeWrite(page: import("@playwright/test").Page) {
  // concept
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
  // tactic-select
  await page.getByRole("button", { name: "rfl", exact: true }).click();
  const check1 = page.getByRole("button", { name: "بررسی", exact: true });
  if (await check1.isVisible().catch(() => false)) await check1.click();
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
  // goal-predict
  await page.getByRole("button", { name: "Goals accomplished", exact: true }).click();
  const check2 = page.getByRole("button", { name: "بررسی", exact: true });
  if (await check2.isVisible().catch(() => false)) await check2.click();
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
  // fill-blank
  await page.getByRole("button", { name: "rfl", exact: true }).click();
  const check3 = page.getByRole("button", { name: "بررسی", exact: true });
  if (await check3.isVisible().catch(() => false)) await check3.click();
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
}

test.describe("learn roadmap and lesson player", () => {
  test("roadmap renders units, progress and lesson navigation @cross-browser", async ({ page }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("onboarded").cookies);
    await page.goto("/learn");
    await expect(page.getByRole("heading", { name: "پیشرفت مسیر یادگیری" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "فهرست فصل‌ها" })).toBeVisible();
    await expect(page.getByText("آشنایی با دنیای Lean 4").first()).toBeVisible();
    await expect(page.getByText("مبانی و زبان Lean 4").first()).toBeVisible();
    await page.locator('a[href="/learn/unit-0-exam"]').first().click();
    await expect(page).toHaveURL(/\/learn\/unit-0-exam$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("invalid lesson slug shows not found", async ({ page }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("onboarded").cookies);
    await page.goto("/learn/not-a-real-lesson");
    await expect(page.getByRole("heading", { name: "صفحهٔ مورد نظر پیدا نشد" })).toBeVisible();
    await expect(page.getByRole("button", { name: "رفتن به مسیر یادگیری" })).toBeVisible();
  });

  test("completing a lesson shows completion card and persists completion", async ({ page, mock }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("second").cookies);
    await page.goto("/learn/what-is-formal-proof");
    await expect(page.getByRole("heading", { name: "تفاوت اثبات روی کاغذ و اثبات صوری" })).toBeVisible();
    await expect(page.getByRole("link", { name: /در انجمن بپرسید/ })).toHaveAttribute("href", /\/community\/new\?lesson=what-is-formal-proof/);
    await advanceLessonToCodeWrite(page);
    const editor = page.getByLabel("ویرایشگر کد Lean 4");
    await editor.fill("example : 2 + 2 = 4 := by\n  sorry");
    await page.locator("footer").getByRole("button", { name: "بررسی اثبات" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await editor.fill("example : 2 + 2 = 4 := by\n  rfl");
    await page.locator("footer").getByRole("button", { name: "بررسی اثبات" }).click();
    await expect(page.getByRole("button", { name: "پایان درس" })).toBeVisible({ timeout: 15000 });
    await page.getByRole("button", { name: "پایان درس" }).click();
    await expect(page.getByRole("heading", { name: "درس با موفقیت کامل شد" })).toBeVisible();
    await expect(page.getByRole("button", { name: /ادامه به درس بعدی/ })).toBeVisible();
    await expect.poll(async () => {
      const state = await mock.state();
      return state.tables.lesson_completions.some((c: any) => c.user_id === FIXTURE_USERS.second.id && c.lesson_slug === "what-is-formal-proof");
    }).toBe(true);
  });

  test("lesson shows hint, progress and community ask link", async ({ page }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("second").cookies);
    await page.goto("/learn/what-is-formal-proof");
    await page.locator("footer").getByRole("button", { name: "ادامه", exact: true }).click();
    await expect(page.getByText("انتخاب تاکتیک درست")).toBeVisible();
    await page.locator("footer").getByRole("button", { name: "راهنما" }).click();
    await expect(page.getByText("تساوی‌های عددی با rfl بسته می‌شوند.")).toBeVisible();
    await page.getByRole("button", { name: "sorry", exact: true }).click();
    const check = page.locator("footer").getByRole("button", { name: "بررسی", exact: true });
    if (await check.isEnabled()) await check.click();
    await expect(page.getByText(/sorry اثبات را کامل نمی‌کند|نادرست/).first()).toBeVisible();
  });

  test("completion sync failure shows rollback message", async ({ page, mock }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("second").cookies);
    await mock.fail({ match: "/rpc/complete_lesson", method: "POST", status: 500, body: { message: "boom" }, times: 1 });
    await page.goto("/learn/what-is-formal-proof");
    await advanceLessonToCodeWrite(page);
    await page.getByLabel("ویرایشگر کد Lean 4").fill("example : 2 + 2 = 4 := by\n  rfl");
    await page.locator("footer").getByRole("button", { name: "بررسی اثبات" }).click();
    await expect(page.locator("footer").getByRole("button", { name: "پایان درس" })).toBeVisible({ timeout: 15000 });
    await page.locator("footer").getByRole("button", { name: "پایان درس" }).click();
    await expect(page.getByText("ذخیره پیشرفت روی سرور انجام نشد و پیشرفت این درس بازگردانده شد.")).toBeVisible();
  });
});
