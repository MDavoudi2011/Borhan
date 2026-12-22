import { test, expect } from "../fixtures/test";
import { FIXTURE_USERS } from "../fixtures/data";

const P1 = "66666666-6666-4666-8666-666666666661";
const P2 = "66666666-6666-4666-8666-666666666662";
const P3 = "66666666-6666-4666-8666-666666666663";
const P4 = "66666666-6666-4666-8666-666666666664";

function profileRow(
  id: string,
  displayName: string,
  xp: number,
  streak: number,
  reputation: number
) {
  return {
    id,
    display_name: displayName,
    avatar_url: null,
    xp,
    streak,
    reputation,
    role: "user",
    onboarding_completed: true,
    skill_level: 1,
    placement_lesson_slug: null,
    created_at: "2026-11-02T09:00:00.000Z",
    updated_at: "2026-11-02T09:00:00.000Z",
  };
}

function sidebarTabs(page: import("@playwright/test").Page) {
  return page.locator('[role="tablist"][aria-orientation="vertical"]');
}

function mobileTabs(page: import("@playwright/test").Page) {
  return page.locator('[role="tablist"]:not([aria-orientation])');
}

function podium(page: import("@playwright/test").Page) {
  return page.locator('[aria-label="سه نفر برتر"]');
}

test.describe("leaderboard", () => {
  test.use({ role: "onboarded" });

  test("guest redirects to login while authenticated viewers see spotlight, podium and category tabs with public data only", async ({
    page,
    mock,
  }) => {
    await mock.seed({
      append: {
        profiles: [
          profileRow(P1, "پرستار پیگیر", 10, 100, 0),
          profileRow(P2, "ستاره انجمن", 10, 0, 500),
        ],
      },
    });

    await page.goto("/leaderboard");
    await expect(page.getByRole("heading", { name: "رتبه‌بندی", level: 1 })).toBeVisible();
    const spotlight = page.locator('section[aria-label="جایگاه فعلی شما"]');
    await expect(spotlight).toBeVisible();
    await expect(spotlight).toContainText(FIXTURE_USERS.onboarded.displayName);

    await expect(sidebarTabs(page)).toBeVisible();
    const xpTab = sidebarTabs(page).getByRole("tab", { name: "امتیاز کل" });
    await expect(xpTab).toHaveAttribute("aria-selected", "true");

    await expect(podium(page)).toBeVisible();
    await expect(podium(page)).toContainText("مدیر برهان");
    await expect(podium(page)).toContainText("۸۸۰");
    await expect(podium(page).locator('[aria-label="رتبه ۱"]')).toBeVisible();
    await expect(podium(page).locator('[aria-label="رتبه ۲"]')).toBeVisible();
    await expect(podium(page).locator('[aria-label="رتبه ۳"]')).toBeVisible();

    const xpSection = page.locator('section[aria-label="برترین‌های امتیاز کل"]');
    await expect(xpSection).toBeVisible();
    const p1Row = xpSection.locator(`a[href="/u/${P1}"]`);
    const p2Row = xpSection.locator(`a[href="/u/${P2}"]`);
    await expect(p1Row).toContainText("پرستار پیگیر");
    await expect(p1Row).toContainText("۴");
    await expect(p1Row).toContainText("۱۰");
    await expect(p2Row).toContainText("ستاره انجمن");
    await expect(p2Row).toContainText("۵");
    const p1Box = await p1Row.boundingBox();
    const p2Box = await p2Row.boundingBox();
    expect(p1Box && p2Box && p1Box.y < p2Box.y).toBeTruthy();

    await sidebarTabs(page).getByRole("tab", { name: "استمرار روزانه" }).click();
    await expect(
      sidebarTabs(page).getByRole("tab", { name: "استمرار روزانه" })
    ).toHaveAttribute("aria-selected", "true");
    const streakSection = page.locator('section[aria-label="پیگیرترین‌های برهان"]');
    await expect(streakSection).toBeVisible();
    await expect(podium(page)).toContainText("پرستار پیگیر");
    await expect(podium(page)).toContainText("۱۰۰");
    await expect(streakSection.locator(`a[href="/u/${FIXTURE_USERS.second.id}"]`)).toContainText(
      "علی رضایی"
    );

    await sidebarTabs(page).getByRole("tab", { name: "فعال‌ترین در انجمن" }).click();
    const communitySection = page.locator(
      'section[aria-label="مشارکت‌کنندگان برتر انجمن"]'
    );
    await expect(communitySection).toBeVisible();
    await expect(podium(page)).toContainText("ستاره انجمن");
    await expect(podium(page)).toContainText("۵۰۰");
    await expect(communitySection.locator(`a[href="/u/${P2}"]`)).toHaveCount(0);

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toContain(FIXTURE_USERS.onboarded.email);
    expect(bodyText).not.toContain(FIXTURE_USERS.admin.email);
    expect(bodyText).not.toContain(FIXTURE_USERS.second.email);
  });

  test("guest is redirected to login from leaderboard", async ({ page, mock }) => {
    void mock;
    await page.context().clearCookies();
    await page.goto("/leaderboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fleaderboard$/);
    await expect(page.getByRole("heading", { name: "ورود به برهان" })).toBeVisible();
  });

  test("keyboard activation switches sidebar tabs", async ({ page, mock }) => {
    await mock.seed({
      append: {
        profiles: [profileRow(P1, "پرستار پیگیر", 10, 100, 0)],
      },
    });
    await page.goto("/leaderboard");
    await expect(podium(page)).toBeVisible();
    const streakTab = sidebarTabs(page).getByRole("tab", { name: "استمرار روزانه" });
    await streakTab.focus();
    await page.keyboard.press("Enter");
    await expect(streakTab).toHaveAttribute("aria-selected", "true");
    await expect(
      page.locator('section[aria-label="پیگیرترین‌های برهان"]')
    ).toBeVisible();
    const communityTab = sidebarTabs(page).getByRole("tab", {
      name: "فعال‌ترین در انجمن",
    });
    await communityTab.focus();
    await page.keyboard.press("Space");
    await expect(communityTab).toHaveAttribute("aria-selected", "true");
    await expect(
      page.locator('section[aria-label="مشارکت‌کنندگان برتر انجمن"]')
    ).toBeVisible();
  });

  test("mobile tabs switch categories and desktop sidebar is hidden", async ({
    page,
    mock,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mock.seed({
      append: {
        profiles: [
          profileRow(P1, "پرستار پیگیر", 10, 100, 0),
          profileRow(P2, "ستاره انجمن", 10, 0, 500),
        ],
      },
    });
    await page.goto("/leaderboard");
    await expect(page.getByRole("heading", { name: "رتبه‌بندی", level: 1 })).toBeVisible();
    await expect(sidebarTabs(page)).toBeHidden();
    await expect(mobileTabs(page)).toBeVisible();
    await expect(mobileTabs(page).getByRole("tab", { name: "امتیاز کل" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await mobileTabs(page).getByRole("tab", { name: "انجمن" }).click();
    await expect(
      page.locator('section[aria-label="مشارکت‌کنندگان برتر انجمن"]')
    ).toBeVisible();
    await expect(podium(page)).toContainText("ستاره انجمن");
    await mobileTabs(page).getByRole("tab", { name: "استمرار" }).click();
    await expect(
      page.locator('section[aria-label="پیگیرترین‌های برهان"]')
    ).toBeVisible();
  });

  test("authenticated user sees current rank spotlight, you badge and row links to public profile", async ({
    page,
    mock,
    role,
  }) => {
    void role;
    await mock.seed({
      append: {
        profiles: [
          profileRow(P3, "قهرمان اول", 900, 0, 0),
          profileRow(P4, "قهرمان دوم", 890, 0, 0),
        ],
      },
    });
    await page.goto("/leaderboard");
    const spotlight = page.locator('section[aria-label="جایگاه فعلی شما"]');
    await expect(spotlight).toBeVisible();
    await expect(spotlight).toContainText(FIXTURE_USERS.onboarded.displayName);
    await expect(spotlight).toContainText("رتبهٔ");
    await expect(spotlight).toContainText("۴");

    const xpSection = page.locator('section[aria-label="برترین‌های امتیاز کل"]');
    const myRow = xpSection.locator(
      `a[href="/u/${FIXTURE_USERS.onboarded.id}"]`
    );
    await expect(myRow).toBeVisible();
    await expect(myRow).toContainText(FIXTURE_USERS.onboarded.displayName);
    await expect(myRow).toContainText("شما");
    await expect(myRow).toContainText("۴۲۰");

    await myRow.click();
    await expect(page).toHaveURL(
      new RegExp("/u/" + FIXTURE_USERS.onboarded.id)
    );
    await expect(
      page.getByRole("heading", { name: FIXTURE_USERS.onboarded.displayName, level: 1 })
    ).toBeVisible();
  });

  test("API failure shows error state and retry recovers", async ({ page, mock }) => {
    await mock.fail({
      match: "rpc/get_leaderboard_entries",
      method: "POST",
      status: 500,
      times: 5,
    });
    await page.goto("/leaderboard");
    await expect(
      page.getByText("دریافت اطلاعات رتبه‌بندی با خطا روبه‌رو شد.")
    ).toBeVisible();
    const retry = page.getByRole("button", { name: "تلاش مجدد" });
    await expect(retry).toBeVisible();
    await mock.clearFailures();
    await retry.click();
    await expect(podium(page)).toBeVisible();
    await expect(podium(page)).toContainText("مدیر برهان");
  });

  test("loading skeleton shows while the leaderboard request is in flight", async ({
    page,
  }) => {
    await page.route("**/api/leaderboard**", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          entries: [
            {
              user_id: FIXTURE_USERS.admin.id,
              display_name: "مدیر برهان",
              avatar_url: null,
              xp: 880,
              streak: 9,
              reputation: 120,
              posts_count: 0,
              answers_count: 0,
              rank: 1,
            },
          ],
          myRank: null,
        }),
      });
    });
    await page.goto("/leaderboard", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".animate-pulse").first()).toBeVisible();
    await expect(page.getByText("مدیر برهان").first()).toBeVisible();
  });

  test("empty states per category link to the right call to action", async ({
    page,
  }) => {
    await page.route("**/api/leaderboard**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ entries: [], myRank: null }),
      })
    );
    await page.goto("/leaderboard");
    await expect(
      page.getByRole("heading", { name: "رتبه‌بندی امتیاز هنوز آغاز نشده است" })
    ).toBeVisible();
    const learnCta = page.getByRole("button", { name: "شروع یادگیری" });
    await expect(learnCta).toHaveAttribute("href", "/learn");

    await sidebarTabs(page).getByRole("tab", { name: "استمرار روزانه" }).click();
    await expect(
      page.getByRole("heading", { name: "هنوز استمرار فعالی ثبت نشده است" })
    ).toBeVisible();
    const practiceCta = page.getByRole("button", { name: "حل چالش روزانه" });
    await expect(practiceCta).toHaveAttribute("href", "/practice");

    await sidebarTabs(page).getByRole("tab", { name: "فعال‌ترین در انجمن" }).click();
    await expect(
      page.getByRole("heading", { name: "هنوز فعالیتی در انجمن امتیاز نگرفته است" })
    ).toBeVisible();
    const communityCta = page.getByRole("button", { name: "ورود به انجمن" });
    await expect(communityCta).toHaveAttribute("href", "/community");
  });

  test("fewer than three entries render as rows without a podium", async ({
    page,
  }) => {
    await page.route("**/api/leaderboard**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          entries: [
            {
              user_id: P1,
              display_name: "نفر اول",
              avatar_url: null,
              xp: 50,
              streak: 2,
              reputation: 0,
              posts_count: 0,
              answers_count: 0,
              rank: 1,
            },
            {
              user_id: P2,
              display_name: "نفر دوم",
              avatar_url: null,
              xp: 30,
              streak: 1,
              reputation: 0,
              posts_count: 0,
              answers_count: 0,
              rank: 2,
            },
          ],
          myRank: null,
        }),
      })
    );
    await page.goto("/leaderboard");
    await expect(podium(page)).toHaveCount(0);
    const xpSection = page.locator('section[aria-label="برترین‌های امتیاز کل"]');
    await expect(xpSection.locator(`a[href="/u/${P1}"]`)).toContainText("نفر اول");
    await expect(xpSection.locator(`a[href="/u/${P2}"]`)).toContainText("نفر دوم");
    await expect(xpSection.locator("li")).toHaveCount(2);
  });
});
