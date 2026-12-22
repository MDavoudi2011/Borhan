import { test, expect } from "../fixtures/test";
import {
  FIXTURE_USERS,
  POST_IDS,
} from "../fixtures/data";

function appAlert(page: import("@playwright/test").Page) {
  return page.locator('[role="alert"]:not(#__next-route-announcer__)');
}

const SIDEBAR = 'aside[aria-label="فیلترهای انجمن"]';

function postCards(page: import("@playwright/test").Page) {
  return page.locator('section[aria-label="فهرست گفتگوها"] article');
}

function extraPosts(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    id: `90000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    author_id: FIXTURE_USERS.second.id,
    title: `گفتگوی آزمایشی شماره ${i + 1}`,
    body: "متن آزمایشی برای صفحه‌بندی گفتگوها در انجمن برهان.",
    lean_code: null,
    post_type: "discussion",
    tags: [],
    linked_lesson_slug: null,
    linked_exercise_slug: null,
    linked_project_id: null,
    is_pinned: false,
    is_closed: false,
    accepted_answer_id: null,
    has_verified_proof: false,
    upvotes_count: 0,
    answers_count: 0,
    created_at: new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString(),
    updated_at: new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString(),
  }));
}

test.describe("community feed, filters, search, pagination and composer", () => {
  test("feed renders seeded posts, badges, authors and links @cross-browser @mobile", async ({ page }) => {
    await page.goto("/community");
    await expect(page.getByRole("heading", { level: 1, name: "انجمن برهان" })).toBeVisible();
    await expect(postCards(page)).toHaveCount(3);
    await expect(page.getByRole("link", { name: "چطور اثبات استقرایی را شروع کنم؟" })).toBeVisible();
    await expect(page.getByRole("link", { name: "اثبات من روی این قضیه گیر کرد" })).toBeVisible();
    await expect(page.getByRole("link", { name: "قضیه جالب درباره جمع" })).toBeVisible();
    await expect(postCards(page).getByText("سنجاق‌شده").first()).toBeVisible();
    await expect(postCards(page).getByText("حل‌شده", { exact: true }).first()).toBeVisible();
    await expect(postCards(page).getByText("قضیهٔ آزاد").first()).toBeVisible();
    await expect(postCards(page).getByText(FIXTURE_USERS.second.displayName).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "پرسش جدید" }).first()).toBeVisible();
  });

  test("feed filters by unanswered, solved, popular and post type", async ({ page }) => {
    await page.goto("/community");
    const sidebar = page.locator(SIDEBAR);

    await sidebar.getByRole("button", { name: "بی‌پاسخ‌ها" }).click();
    await expect(postCards(page)).toHaveCount(2);
    await expect(page.getByRole("link", { name: "اثبات من روی این قضیه گیر کرد" })).toBeVisible();
    await expect(page.getByRole("link", { name: "چطور اثبات استقرایی را شروع کنم؟" })).toHaveCount(0);

    await sidebar.getByRole("button", { name: "حل‌شده‌ها" }).click();
    await expect(postCards(page)).toHaveCount(1);
    await expect(page.getByRole("link", { name: "چطور اثبات استقرایی را شروع کنم؟" })).toBeVisible();

    await sidebar.getByRole("button", { name: "محبوب‌ترین" }).click();
    await expect(postCards(page)).toHaveCount(3);
    const popularTitles = await postCards(page).locator("h2").allTextContents();
    expect(popularTitles.indexOf("قضیه جالب درباره جمع")).toBeLessThan(
      popularTitles.indexOf("اثبات من روی این قضیه گیر کرد")
    );

    await sidebar.getByRole("button", { name: "جدیدترین" }).click();
    await sidebar.getByRole("button", { name: "قضیهٔ آزاد" }).click();
    await expect(postCards(page)).toHaveCount(1);
    await expect(page.getByRole("link", { name: "قضیه جالب درباره جمع" })).toBeVisible();
  });

  test("tag and type query params seed selection and clear filters resets", async ({ page }) => {
    await page.goto("/community?tag=induction");
    await expect(postCards(page)).toHaveCount(1);
    await expect(page.getByRole("link", { name: "چطور اثبات استقرایی را شروع کنم؟" })).toBeVisible();
    await expect(page.getByText("فیلترهای فعال")).toBeVisible();
    await page.getByRole("button", { name: "پاکسازی فیلترها" }).first().click();
    await expect(postCards(page)).toHaveCount(3);

    await page.goto("/community?type=theorem");
    await expect(postCards(page)).toHaveCount(1);
    await expect(page.getByRole("link", { name: "قضیه جالب درباره جمع" })).toBeVisible();

    await page.goto("/community?tag=logic");
    await expect(page.getByRole("heading", { name: "گفتگویی پیدا نشد" })).toBeVisible();
  });

  test("search handles literal wildcard characters, empty state and search clear", async ({ page }) => {
    await page.goto("/community");
    await expect(postCards(page)).toHaveCount(3);
    const input = page.locator('input[placeholder="جستجو در عنوان یا متن پرسش‌ها..."]');

    await input.fill("استقرایی");
    await expect(postCards(page)).toHaveCount(1);
    await expect(page.getByRole("link", { name: "چطور اثبات استقرایی را شروع کنم؟" })).toBeVisible();

    await input.fill("%");
    await expect(page.getByRole("heading", { name: "گفتگویی پیدا نشد" })).toBeVisible();
    await page.getByRole("button", { name: "پاک کردن جستجو" }).click();
    await expect(postCards(page)).toHaveCount(3);

    await input.fill("_");
    await expect(page.getByRole("heading", { name: "گفتگویی پیدا نشد" })).toBeVisible();

    await input.fill("هیچ‌چیز");
    await expect(page.getByRole("heading", { name: "گفتگویی پیدا نشد" })).toBeVisible();
    await page.getByRole("button", { name: "پاکسازی فیلترها" }).first().click();
    await expect(postCards(page)).toHaveCount(3);
  });

  test("pagination loads the next page without duplicates", async ({ page, mock }) => {
    await mock.seed({ append: { forum_posts: extraPosts(45) } });
    await page.goto("/community");
    await expect(postCards(page)).toHaveCount(40);
    const more = page.getByRole("button", { name: "نمایش گفتگوهای بیشتر" });
    await expect(more).toBeVisible();
    await more.click();
    await expect(postCards(page)).toHaveCount(48);
    const titles = await postCards(page).locator("h2").allTextContents();
    expect(new Set(titles).size).toBe(48);
  });

  test("feed error state retries and recovers", async ({ page, mock }) => {
    await mock.fail({ match: "rpc/get_forum_feed", status: 500, times: 1 });
    await page.goto("/community");
    await expect(page.getByRole("heading", { name: "بارگذاری انجمن ناموفق بود" })).toBeVisible();
    await page.getByRole("button", { name: "تلاش مجدد" }).click();
    await expect(postCards(page)).toHaveCount(3);
  });

  test("feed navigation to post detail and back restores the feed", async ({ page }) => {
    await page.goto("/community");
    await page.getByRole("link", { name: "چطور اثبات استقرایی را شروع کنم؟" }).click();
    await expect(page).toHaveURL(new RegExp(`/community/${POST_IDS.inductionQuestion}$`));
    await expect(page.getByRole("heading", { level: 1, name: "چطور اثبات استقرایی را شروع کنم؟" })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/community$/);
    await expect(postCards(page)).toHaveCount(3);
  });

  test("guest like opens login prompt and authenticated user toggles like count", async ({ page }) => {
    await page.goto("/community");
    await page.getByRole("button", { name: "پسندیدن" }).first().click();
    await expect(page.getByRole("dialog").getByText("برای پسندیدن وارد شوید")).toBeVisible();
    await page.getByRole("button", { name: "انصراف" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("authenticated user toggles like and own post like stays disabled", async ({ page }) => {
    await page.bringToFront();
    await page.context().addCookies((await import("../fixtures/auth")).storageStateFor("onboarded").cookies);
    await page.goto("/community");
    await expect(postCards(page)).toHaveCount(3);
    const pinnedCard = page.locator('section[aria-label="فهرست گفتگوها"] article', {
      hasText: "چطور اثبات استقرایی را شروع کنم؟",
    });
    const like = pinnedCard.getByRole("button", { name: "پسندیدن" });
    await expect(like).toContainText("۵");
    await like.click();
    await expect(like).toContainText("۶");
    await like.click();
    await expect(like).toContainText("۵");

    const ownCard = page.locator('section[aria-label="فهرست گفتگوها"] article', {
      hasText: "اثبات من روی این قضیه گیر کرد",
    });
    await expect(ownCard.getByRole("button", { name: "پسندیدن" })).toBeDisabled();
  });

  test("composer guest prompt links to login with next", async ({ page }) => {
    await page.goto("/community/new");
    await expect(page.getByRole("heading", { level: 1, name: "ایجاد گفتگو" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "راهنمای نگارش" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "برای مشارکت وارد حساب کاربری شوید" })).toBeVisible();
    const loginLink = page.locator('a[href="/login?next=%2Fcommunity%2Fnew"]');
    await expect(loginLink).toBeVisible();
  });
});

test.describe("community composer authenticated flows", () => {
  test.use({ role: "onboarded" });

  test("composer validates title, body and tags before submit", async ({ page }) => {
    await page.goto("/community/new");
    await page.getByRole("button", { name: "انتشار گفتگو" }).click();
    await expect(appAlert(page)).toContainText("عنوان باید دست‌کم ۶ کاراکتر باشد.");

    await page.locator("#forum-post-title").fill("عنوان آزمایشی معتبر");
    await page.getByRole("button", { name: "انتشار گفتگو" }).click();
    await expect(appAlert(page)).toContainText("متن توضیحات باید دست‌کم ۱۰ کاراکتر باشد.");

    await page.locator("#forum-post-body").fill("این متن توضیحات کافی برای انتشار گفتگو است.");
    await page.getByRole("button", { name: "انتشار گفتگو" }).click();
    await expect(appAlert(page)).toContainText("دست‌کم یک برچسب انتخاب کنید.");
  });

  test("composer supports type, preview, Lean code and success navigation", async ({ page }) => {
    await page.goto("/community/new");
    await page.locator("#forum-post-title").fill("گفتگوی تازه درباره استقرا");
    await page.locator("#forum-post-body").fill("توضیح کامل درباره **استقرا** و $a + 0 = a$.");
    await page.getByRole("button", { name: "پیش‌نمایش زنده" }).click();
    await page.getByRole("button", { name: "قضیهٔ آزاد" }).click();
    await page.getByRole("button", { name: "مبانی" }).click();
    await page.getByRole("button", { name: "پیوست کد Lean 4" }).click();
    await expect(page.locator("#forum-post-body")).toBeVisible();
    await expect(page.getByRole("button", { name: "حذف کد Lean 4" })).toBeVisible();
    await page.getByRole("button", { name: "انتشار گفتگو" }).click();
    await expect(page).toHaveURL(/\/community\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1, name: "گفتگوی تازه درباره استقرا" })).toBeVisible();
  });

  test("composer shows submission failure and allows retry", async ({ page, mock }) => {
    await mock.fail({ match: "rest/v1/forum_posts", method: "POST", status: 500, times: 1 });
    await page.goto("/community/new");
    await page.locator("#forum-post-title").fill("گفتگوی ناموفق اولیه");
    await page.locator("#forum-post-body").fill("توضیح کافی برای تلاش ناموفق انتشار گفتگو.");
    await page.getByRole("button", { name: "مبانی" }).click();
    await page.getByRole("button", { name: "انتشار گفتگو" }).click();
    await expect(appAlert(page)).toContainText("انتشار گفتگو ناموفق بود. لطفاً دوباره تلاش کنید.");
    await expect(page).toHaveURL(/\/community\/new$/);
    await page.getByRole("button", { name: "انتشار گفتگو" }).click();
    await expect(page).toHaveURL(/\/community\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1, name: "گفتگوی ناموفق اولیه" })).toBeVisible();
  });
});
