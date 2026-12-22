import { test, expect } from "../fixtures/test";
import { FIXTURE_USERS } from "../fixtures/data";

const SOLUTION = "example (a : Nat) : a + 0 = a := by\n  rfl";
const DAILY_SOLUTION = "example (a : Nat) : a + 0 + 0 = a := by\n  rfl";

test.describe("practice hub, workspace and daily challenge", () => {
  test("hub shows daily challenge, exercise bank and filters @cross-browser @mobile", async ({ page }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("onboarded").cookies);
    await page.goto("/practice");
    await expect(page.getByRole("heading", { name: "چالش روزانه: جمع و صفر" })).toBeVisible();
    await expect(page.getByRole("button", { name: "شروع چالش روز" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "بانک تمرین‌ها" })).toBeVisible();
    await expect(page.locator('a[href="/practice/add-zero-right"]')).toBeVisible();
    await expect(page.locator('a[href="/practice/zero-add-left"]')).toBeVisible();
    await expect(page.locator('a[href="/practice/add-comm"]')).toBeVisible();
    const search = page.getByPlaceholder("جست‌وجو در تمرین‌ها...").first();
    await search.fill("جابجایی");
    await expect(page.locator('a[href="/practice/add-comm"]')).toBeVisible();
    await expect(page.locator('a[href="/practice/add-zero-right"]')).toHaveCount(0);
    await search.fill("zzzz-no-match");
    await expect(page.getByText("تمرینی با این فیلتر پیدا نشد")).toBeVisible();
    await page.getByRole("button", { name: "پاک کردن فیلترها" }).first().click();
    await expect(page.locator('a[href="/practice/add-zero-right"]')).toBeVisible();
  });

  test("difficulty filter narrows list and random button navigates", async ({ page }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("onboarded").cookies);
    await page.goto("/practice");
    await page.locator("button:visible").filter({ hasText: /^مقدماتی$/ }).first().click();
    await expect(page.locator('a[href="/practice/add-zero-right"]')).toBeVisible();
    await expect(page.locator('a[href="/practice/add-comm"]')).toHaveCount(0);
    await page.locator("button:visible").filter({ hasText: /^همه$/ }).first().click();
    await page.getByRole("button", { name: /انتخاب تصادفی/ }).click();
    await expect(page).toHaveURL(/\/practice\/(add-zero-right|zero-add-left|add-comm)$/);
  });

  test("daily challenge card navigates to daily workspace", async ({ page }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("onboarded").cookies);
    await page.goto("/practice");
    await page.getByRole("button", { name: "شروع چالش روز" }).click();
    await expect(page).toHaveURL(/\/practice\/daily$/);
    await expect(page.getByRole("heading", { name: "چالش روزانه: جمع و صفر" })).toBeVisible();
  });

  test("exercise workspace resets code, verifies proof and records completion", async ({ page, mock }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("onboarded").cookies);
    await page.goto("/practice/add-zero-right");
    await expect(page.getByRole("heading", { name: "جمع با صفر در سمت راست" })).toBeVisible();
    await expect(page.getByText("قضیه a + 0 = a را با استفاده از قوانین پایه Lean اثبات کنید.").first()).toBeVisible();
    const editor = page.getByLabel("ویرایشگر کد Lean 4");
    await expect(editor).toBeVisible();
    await editor.fill("-- scratch");
    await page.getByRole("button", { name: "بازنشانی" }).click();
    await expect(editor).toHaveValue(/example \(a : Nat\) : a \+ 0 = a/);
    await editor.fill(SOLUTION);
    await page.getByRole("button", { name: "بررسی اثبات" }).click();
    await expect(page.getByRole("heading", { name: "تمرین با موفقیت اثبات شد" })).toBeVisible({ timeout: 15000 });
    await expect.poll(async () => {
      const state = await mock.state();
      return state.tables.practice_completions.some((c: any) => c.user_id === FIXTURE_USERS.onboarded.id && c.exercise_id === "ex-1");
    }).toBe(true);
  });

  test("daily workspace verifies proof and records daily completion", async ({ page, mock }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("onboarded").cookies);
    await page.goto("/practice/daily");
    await expect(page.getByRole("heading", { name: "چالش روزانه: جمع و صفر" })).toBeVisible();
    const editor = page.getByLabel("ویرایشگر کد Lean 4");
    await editor.fill(DAILY_SOLUTION);
    await page.getByRole("button", { name: "بررسی اثبات" }).click();
    await expect(page.getByRole("heading", { name: "چالش روزانه با موفقیت حل شد" })).toBeVisible({ timeout: 15000 });
    await expect.poll(async () => {
      const state = await mock.state();
      return state.tables.daily_challenge_completions.some((c: any) => c.user_id === FIXTURE_USERS.onboarded.id);
    }).toBe(true);
  });

  test("completion RPC failure shows retry and retry succeeds", async ({ page, mock }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("onboarded").cookies);
    await mock.fail({ match: "/rpc/complete_practice_exercise", method: "POST", status: 500, body: { message: "boom" }, times: 1 });
    await page.goto("/practice/add-zero-right");
    await page.getByLabel("ویرایشگر کد Lean 4").fill(SOLUTION);
    await page.getByRole("button", { name: "بررسی اثبات" }).click();
    await expect(page.getByRole("heading", { name: "تمرین با موفقیت اثبات شد" })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("ثبت امتیاز ناموفق بود")).toBeVisible();
    await page.getByRole("button", { name: "تلاش دوباره" }).click();
    await expect.poll(async () => {
      const state = await mock.state();
      return state.tables.practice_completions.some((c: any) => c.user_id === FIXTURE_USERS.onboarded.id && c.exercise_id === "ex-1");
    }).toBe(true);
  });

  test("invalid exercise slug shows not found", async ({ page }) => {
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("onboarded").cookies);
    await page.goto("/practice/not-a-real-exercise");
    await expect(page.getByRole("heading", { name: "تمرین مورد نظر پیدا نشد" })).toBeVisible();
    await expect(page.getByRole("button", { name: "بازگشت به تمرین‌ها" })).toBeVisible();
  });
});
