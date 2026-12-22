import { Buffer } from "node:buffer";
import { test, expect } from "../fixtures/test";
import {
  AUTH_COOKIE_NAME,
  buildAuthUser,
  buildSession,
  storageStateFor,
} from "../fixtures/auth";
import { FIXTURE_USERS, POST_IDS } from "../fixtures/data";

function appAlert(page: import("@playwright/test").Page) {
  return page.locator('[role="alert"]:not(#__next-route-announcer__)');
}

test.describe("profile hub", () => {
  test.use({ role: "onboarded" });

  test("loads identity, join date, stats and own projects @cross-browser", async ({ page }) => {
    await page.goto("/profile");
    await expect(
      page.getByRole("heading", { name: FIXTURE_USERS.onboarded.displayName })
    ).toBeVisible();
    await expect(page.getByText(FIXTURE_USERS.onboarded.email)).toBeVisible();
    await expect(page.getByText(/عضویت از/)).toBeVisible();

    const main = page.locator("main");
    await expect(main.getByText("۴۲۰", { exact: true })).toBeVisible();
    await expect(main.getByText("روز پیوسته", { exact: true })).toBeVisible();
    await expect(main.getByText("۱ از ۱۲")).toBeVisible();
    await expect(main.getByText("۳۴", { exact: true })).toBeVisible();

    const projects = page.locator('section[aria-label="پروژه‌های من"]');
    await expect(projects).toBeVisible();
    const projectLink = projects.locator('a[href="/projects/logic-playground"]');
    await expect(projectLink).toContainText("آزمایشگاه منطق");

    await expect(page.getByRole("button", { name: "ویرایش پروفایل" })).toBeVisible();
    await expect(page.getByRole("button", { name: "تغییر رمز عبور" })).toBeVisible();
    await expect(page.getByRole("group", { name: "ظاهر برنامه" })).toBeVisible();
    await expect(page.getByRole("button", { name: "خروج از حساب" })).toBeVisible();
  });

  test("edit profile validates empty name, saves changes and updates the header", async ({
    page,
  }) => {
    await page.goto("/profile");
    await page.getByRole("button", { name: "ویرایش پروفایل" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");

    const nameInput = dialog.locator("#edit-profile-name");
    await expect(nameInput).toHaveValue(FIXTURE_USERS.onboarded.displayName);
    await nameInput.fill("   ");
    await dialog.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(dialog.getByRole("alert")).toContainText(
      "لطفاً نام نمایشی معتبر وارد کنید."
    );
    await expect(dialog).toBeVisible();

    await nameInput.fill("سارا تازه");
    await dialog.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "سارا تازه" })).toBeVisible();
    await expect(page.getByRole("button", { name: "منوی حساب کاربری" })).toContainText(
      "سارا تازه"
    );

    await page.reload();
    await expect(page.getByRole("heading", { name: "سارا تازه" })).toBeVisible();
  });

  test("edit profile failure shows an alert and retry succeeds", async ({
    page,
    mock,
  }) => {
    await page.goto("/profile");
    await page.getByRole("button", { name: "ویرایش پروفایل" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.locator("#edit-profile-name").fill("نام آزمایشی");
    await mock.fail({
      match: "rest/v1/profiles",
      method: "POST",
      status: 500,
      times: 2,
    });
    await dialog.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(dialog.getByRole("alert")).toContainText(
      "ذخیرهٔ تغییرات پروفایل انجام نشد. لطفاً دوباره تلاش کنید."
    );
    await mock.clearFailures();
    await dialog.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "نام آزمایشی" })).toBeVisible();
  });

  test("avatar validation, upload and removal update the profile", async ({
    page,
    mock,
  }) => {
    await page.goto("/profile");
    await page.getByRole("button", { name: "ویرایش پروفایل" }).click();
    const dialog = page.getByRole("dialog");
    const fileInput = dialog.locator('input[type="file"]');

    await fileInput.setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("not an image"),
    });
    await expect(dialog.getByRole("alert")).toContainText(
      "فقط تصاویر با فرمت JPG، PNG، WebP یا GIF مجاز هستند."
    );

    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64"
    );
    await fileInput.setInputFiles({
      name: "avatar.png",
      mimeType: "image/png",
      buffer: png,
    });
    await expect(dialog.getByRole("alert")).toHaveCount(0);
    await expect(dialog.locator('img[src^="blob:"]')).toBeVisible();
    await dialog.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(dialog).toHaveCount(0);

    const calls = await mock.calls();
    expect(calls.some((c: any) => c.kind === "storage-upload")).toBeTruthy();
    let state = await mock.state();
    let profile = state.tables.profiles.find(
      (p: any) => p.id === FIXTURE_USERS.onboarded.id
    );
    expect(String(profile.avatar_url)).toContain(
      "/storage/v1/object/public/avatars/"
    );

    await page.getByRole("button", { name: "ویرایش پروفایل" }).click();
    const reopen = page.getByRole("dialog");
    await expect(reopen.getByRole("button", { name: "حذف تصویر" })).toBeVisible();
    await reopen.getByRole("button", { name: "حذف تصویر" }).click();
    await reopen.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(reopen).toHaveCount(0);
    state = await mock.state();
    profile = state.tables.profiles.find(
      (p: any) => p.id === FIXTURE_USERS.onboarded.id
    );
    expect(profile.avatar_url).toBeNull();
  });

  test("password modal validates, updates and handles server failure", async ({
    page,
    mock,
  }) => {
    await page.goto("/profile");
    await page.getByRole("button", { name: "تغییر رمز عبور" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "تغییر رمز عبور" })).toBeVisible();

    await dialog.locator("#modal-new-password").fill("short");
    await dialog.locator("#modal-confirm-password").fill("short");
    await dialog.getByRole("button", { name: "ذخیرهٔ رمز عبور" }).click();
    await expect(dialog.getByRole("alert")).toContainText(
      "رمز عبور باید دست‌کم ۸ کاراکتر باشد."
    );

    await dialog.locator("#modal-new-password").fill("newpassword123");
    await dialog.locator("#modal-confirm-password").fill("different123");
    await dialog.getByRole("button", { name: "ذخیرهٔ رمز عبور" }).click();
    await expect(dialog.getByRole("alert")).toContainText(
      "رمز عبور و تکرار آن یکسان نیستند."
    );

    await mock.fail({
      match: "/auth/v1/user",
      method: "PUT",
      status: 500,
      body: { msg: "boom" },
      times: 1,
    });
    await dialog.locator("#modal-confirm-password").fill("newpassword123");
    await dialog.getByRole("button", { name: "ذخیرهٔ رمز عبور" }).click();
    await expect(dialog.getByRole("alert")).toBeVisible();
    await mock.clearFailures();

    await dialog.getByRole("button", { name: "ذخیرهٔ رمز عبور" }).click();
    await expect(dialog.getByRole("status")).toContainText(
      "رمز عبور با موفقیت ذخیره شد."
    );
    await expect(dialog).toHaveCount(0, { timeout: 5000 });
  });

  test("google-only accounts see the set-password flow", async ({ page }) => {
    await page.context().clearCookies();
    const session = buildSession("onboarded");
    const googleUser = {
      ...buildAuthUser("onboarded"),
      app_metadata: { provider: "google", providers: ["google"] },
      identities: [
        {
          id: FIXTURE_USERS.onboarded.id,
          user_id: FIXTURE_USERS.onboarded.id,
          identity_data: { email: FIXTURE_USERS.onboarded.email, sub: FIXTURE_USERS.onboarded.id },
          provider: "google",
        },
      ],
    };
    session.user = googleUser as typeof session.user;
    await page.context().addCookies([
      {
        name: AUTH_COOKIE_NAME,
        value: "base64-" + Buffer.from(JSON.stringify(session), "utf8").toString("base64url"),
        domain: "localhost",
        path: "/",
      },
    ]);
    await page.route("**/auth/v1/user", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(googleUser),
        });
        return;
      }
      await route.continue();
    });
    await page.goto("/profile");
    await expect(page.getByRole("button", { name: "تعیین رمز عبور" })).toBeVisible();
    await page.getByRole("button", { name: "تعیین رمز عبور" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "تعیین رمز عبور" })).toBeVisible();
    await expect(dialog).toContainText("با تعیین رمز عبور می‌توانید علاوه بر گوگل");
  });

  test("theme control and header toggle persist across reloads", async ({ page }) => {
    await page.goto("/profile");
    const group = page.getByRole("group", { name: "ظاهر برنامه" });
    await expect(group.getByRole("button", { name: "روشن" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await group.getByRole("button", { name: "تیره" }).click();
    await expect(group.getByRole("button", { name: "تیره" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(await page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(true);
    expect(await page.evaluate(() => window.localStorage.getItem("borhan_theme"))).toBe("dark");

    await page.reload();
    await expect(
      page.getByRole("group", { name: "ظاهر برنامه" }).getByRole("button", { name: "تیره" })
    ).toHaveAttribute("aria-pressed", "true");
    const headerToggle = page.getByRole("button", { name: "تغییر به حالت روشن" });
    await expect(headerToggle).toBeVisible();
    await headerToggle.click();
    await expect(page.getByRole("button", { name: "تغییر به حالت تیره" })).toBeVisible();
    expect(await page.evaluate(() => window.localStorage.getItem("borhan_theme"))).toBe("light");
  });

  test("modal traps focus, closes on Escape and restores focus on mobile", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/profile");
    const trigger = page.getByRole("button", { name: "ویرایش پروفایل" });
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate(
        () => document.activeElement?.closest('[role="dialog"]') !== null
      );
      expect(inside).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("logout clears the session and re-protects the profile route", async ({
    page,
  }) => {
    await page.goto("/profile");
    await page.getByRole("button", { name: "خروج از حساب" }).click();
    await expect(page).toHaveURL(/localhost:3100\/$/);
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/login\?next=%2Fprofile$/);
  });
});

test.describe("public profile", () => {
  test.use({ role: "guest" });

  test("shows public identity, projects and recent discussions without private data", async ({
    page,
  }) => {
    await page.goto("/u/" + FIXTURE_USERS.second.id);
    await expect(
      page.getByRole("heading", { name: FIXTURE_USERS.second.displayName, level: 1 })
    ).toBeVisible();
    await expect(page.getByText(/عضویت از/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "پروژه‌های عمومی" })).toBeVisible();
    const projectLink = page.locator('a[href="/projects/sum-of-naturals"]');
    await expect(projectLink.first()).toContainText("جمع اعداد طبیعی");
    const postLink = page.locator(`a[href="/community/${POST_IDS.inductionQuestion}"]`);
    await expect(postLink).toBeVisible();
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toContain(FIXTURE_USERS.second.email);
  });

  test("hides private projects and shows admin badge", async ({ page }) => {
    await page.goto("/u/" + FIXTURE_USERS.admin.id);
    await expect(
      page.getByRole("heading", { name: FIXTURE_USERS.admin.displayName, level: 1 })
    ).toBeVisible();
    await expect(page.getByText("مدیر", { exact: true })).toBeVisible();
    await expect(page.getByText("آزمایشگاه خصوصی")).toHaveCount(0);
    await expect(
      page.getByText("این کاربر هنوز پروژهٔ عمومی منتشر نکرده است.")
    ).toBeVisible();
  });

  test("invalid user id shows not found with back link", async ({ page }) => {
    await page.goto("/u/not-a-uuid");
    await expect(
      page.getByRole("heading", { name: "کاربر مورد نظر یافت نشد", level: 1 })
    ).toBeVisible();
    const back = page.getByRole("button", { name: "بازگشت به پروژه‌ها" });
    await expect(back).toHaveAttribute("href", "/projects");
  });

  test("API failure shows retry card and recovers on retry", async ({
    page,
  }) => {
    let failOnce = true;
    await page.route("**/api/users/**", async (route) => {
      if (failOnce) {
        failOnce = false;
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: "boom" }),
        });
        return;
      }
      await route.continue();
    });
    await page.goto("/u/" + FIXTURE_USERS.second.id);
    await expect(page.getByText("خطا در بارگذاری پروفایل")).toBeVisible();
    await page.getByRole("button", { name: "تلاش مجدد" }).click();
    await expect(
      page.getByRole("heading", { name: FIXTURE_USERS.second.displayName, level: 1 })
    ).toBeVisible();
  });

  test("guest star click opens login prompt modal", async ({ page }) => {
    await page.goto("/u/" + FIXTURE_USERS.second.id);
    await page.getByRole("button", { name: "ستاره‌دار کردن پروژه" }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "برای مشارکت وارد حساب کاربری شوید" })
    ).toBeVisible();
    const login = dialog.getByRole("button", { name: "ورود / ثبت‌نام" });
    await expect(login).toHaveAttribute(
      "href",
      "/login?next=/u/" + FIXTURE_USERS.second.id
    );
    await dialog.getByRole("button", { name: "انصراف" }).click();
    await expect(dialog).toHaveCount(0);
  });

  test("own public profile links to settings and authenticated users can star", async ({
    page,
  }) => {
    await page.context().clearCookies();
    await page.context().addCookies(storageStateFor("second").cookies);
    await page.goto("/u/" + FIXTURE_USERS.second.id);
    const settings = page.getByRole("button", { name: "تنظیمات پروفایل" });
    await expect(settings).toHaveAttribute("href", "/profile");
    const starButton = page.getByRole("button", { name: "ستاره‌دار کردن پروژه" }).first();
    await starButton.click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});
