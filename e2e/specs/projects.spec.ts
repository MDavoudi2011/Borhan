import { test, expect } from "../fixtures/test";

test.describe("projects directory", () => {
  test("guest sees public projects, search, tag filter and clear; private hidden @cross-browser", async ({ page }) => {
    await page.goto("/projects");
    await expect(page.getByRole("heading", { level: 1, name: "پروژه‌های برهان" })).toBeVisible();
    await expect(page.locator('a[href="/projects/sum-of-naturals"]').first()).toBeVisible();
    await expect(page.locator('a[href="/projects/logic-playground"]').first()).toBeVisible();
    await expect(page.locator('a[href="/projects/secret-lab"]')).toHaveCount(0);

    const search = page.getByPlaceholder("جستجو در عنوان یا خلاصهٔ پروژه‌ها...");
    await search.fill("منطق");
    await expect(page.locator('a[href="/projects/logic-playground"]').first()).toBeVisible();
    await expect(page.locator('a[href="/projects/sum-of-naturals"]')).toHaveCount(0);

    await page.getByRole("button", { name: "پاک کردن جستجو" }).click();
    await expect(page.locator('a[href="/projects/sum-of-naturals"]').first()).toBeVisible();

    await page.locator("aside button:visible").filter({ hasText: "نظریهٔ اعداد" }).click();
    await expect(page.locator('a[href="/projects/sum-of-naturals"]').first()).toBeVisible();
    await expect(page.locator('a[href="/projects/logic-playground"]')).toHaveCount(0);

    await page.getByRole("button", { name: "پاک‌سازی فیلترها" }).click();
    await expect(page.locator('a[href="/projects/logic-playground"]').first()).toBeVisible();
  });

  test("search with no match shows empty state and sort updates list", async ({ page }) => {
    await page.goto("/projects");
    await page.getByPlaceholder("جستجو در عنوان یا خلاصهٔ پروژه‌ها...").fill("zzzz-no-match");
    await expect(page.getByRole("heading", { name: "پروژه‌ای با این فیلتر پیدا نشد" })).toBeVisible();
    await page.getByRole("button", { name: "پاک‌سازی فیلترها" }).last().click();
    await expect(page.locator('a[href="/projects/sum-of-naturals"]').first()).toBeVisible();

    await page.locator("aside button:visible").filter({ hasText: "جدیدترین" }).click();
    const cards = page.locator('section[aria-label="فهرست پروژه‌ها"] article');
    await expect(cards.first()).toContainText("آزمایشگاه منطق");
  });

  test("guest star opens login prompt; private project shows not found", async ({ page }) => {
    await page.goto("/projects");
    const sumCard = page.locator("article", { has: page.locator('a[href="/projects/sum-of-naturals"]') });
    await sumCard.getByRole("button", { name: "ستاره‌دار کردن پروژه" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "برای مشارکت وارد حساب کاربری شوید" })).toBeVisible();
    await dialog.getByRole("button", { name: "بستن" }).click();

    await page.goto("/projects/secret-lab");
    await expect(page.getByRole("heading", { name: "پروژه یافت نشد" })).toBeVisible();
    await expect(page.getByRole("button", { name: "بازگشت به پروژه‌ها" })).toBeVisible();
  });

  test("directory load failure shows retry and recovers", async ({ page, mock }) => {
    await mock.fail({ match: "/rest/v1/projects", method: "GET", status: 500, body: { message: "boom" } });
    await page.goto("/projects");
    await expect(page.getByRole("heading", { name: "بارگذاری پروژه‌ها ناموفق بود" })).toBeVisible();
    await mock.clearFailures();
    await page.getByRole("button", { name: "تلاش مجدد" }).click();
    await expect(page.locator('a[href="/projects/sum-of-naturals"]').first()).toBeVisible();
  });

  test.describe("authenticated directory", () => {
    test.use({ role: "onboarded" });

    test("scope mine shows own projects and starred scope filters", async ({ page }) => {
      await page.goto("/projects?scope=mine");
      await expect(page.locator('a[href="/projects/logic-playground"]').first()).toBeVisible();
      await expect(page.locator('a[href="/projects/sum-of-naturals"]')).toHaveCount(0);
      await expect(page.locator('a[href="/projects/secret-lab"]')).toHaveCount(0);

      await page.goto("/projects");
      await page.locator("aside button:visible").filter({ hasText: "ستاره‌دارها" }).click();
      await expect(page.locator('a[href="/projects/sum-of-naturals"]').first()).toBeVisible();
      await expect(page.locator('a[href="/projects/logic-playground"]')).toHaveCount(0);
    });

    test("starring in directory persists to mock state", async ({ page, mock }) => {
      await page.goto("/projects");
      const sumCard = page.locator("article", { has: page.locator('a[href="/projects/sum-of-naturals"]') });
      const star = sumCard.getByRole("button", { name: "ستاره‌دار کردن پروژه" });
      await expect(star).toHaveAttribute("aria-pressed", "true");
      await star.click();
      await expect(star).toHaveAttribute("aria-pressed", "false");
      const state = await mock.state();
      expect(state.tables.projects.find((p: any) => p.slug === "sum-of-naturals").stars_count).toBe(11);
      expect(state.tables.project_stars.some((s: any) => s.project_id === "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa")).toBe(false);
    });
  });
});

test.describe("project create form", () => {
  test("guest gets login prompt", async ({ page }) => {
    await page.goto("/projects/new");
    await expect(page.getByRole("heading", { level: 1, name: "پروژهٔ جدید" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "برای ساخت پروژه وارد شوید" })).toBeVisible();
    await expect(page.locator('a[href="/login?next=/projects/new"]')).toBeVisible();
  });

  test.describe("authenticated creation", () => {
    test.use({ role: "onboarded" });

    test("validation errors and template selection", async ({ page }) => {
      await page.goto("/projects/new");
      await page.getByRole("button", { name: "ساخت پروژه" }).click();
      await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText("عنوان پروژه باید دست‌کم ۳ کاراکتر باشد.");
      await expect(page.getByRole("button", { name: /پروژهٔ چندفایله/ })).toHaveAttribute("aria-pressed", "false");
      await page.getByRole("button", { name: /پروژهٔ چندفایله/ }).click();
      await expect(page.getByRole("button", { name: /پروژهٔ چندفایله/ })).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("button", { name: /خصوصی/ }).click();
      await expect(page.getByRole("button", { name: /خصوصی/ })).toHaveAttribute("aria-pressed", "true");
    });

    test("create multi-file project navigates to workspace and persists", async ({ page, mock }) => {
      await page.goto("/projects/new");
      await page.getByRole("button", { name: /پروژهٔ چندفایله/ }).click();
      await page.locator("#project-title").fill("پروژهٔ آزمایشی چندفایله");
      await page.locator("#project-summary").fill("خلاصهٔ آزمایشی");
      await page.getByRole("button", { name: "ساخت پروژه" }).click();
      await expect(page).toHaveURL(/\/projects\/lean-project-[a-z0-9]+$/);
      await expect(page.getByRole("heading", { level: 1, name: "پروژهٔ آزمایشی چندفایله" })).toBeVisible();
      await expect(page.locator("aside").getByRole("button", { name: /Defs\.lean/ })).toBeVisible();
      await expect(page.locator("aside").getByRole("button", { name: /Main\.lean/ })).toBeVisible();
      const state = await mock.state();
      const created = state.tables.projects.find((p: any) => p.title === "پروژهٔ آزمایشی چندفایله");
      expect(created).toBeTruthy();
      expect(created.tags).toContain("algebra");
      expect(state.tables.project_files.filter((f: any) => f.project_id === created.id)).toHaveLength(2);
    });

    test("create failure shows server error", async ({ page, mock }) => {
      await mock.fail({ match: "/rest/v1/projects", method: "POST", status: 500, body: { message: "boom" } });
      await page.goto("/projects/new");
      await page.locator("#project-title").fill("پروژهٔ ناموفق");
      await page.getByRole("button", { name: "ساخت پروژه" }).click();
      await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText("ثبت پروژه ناموفق بود");
      await expect(page).toHaveURL(/\/projects\/new$/);
    });
  });
});

test.describe("project workspace guest", () => {
  test("guest sees project, tabs, comments login hint and fork prompt", async ({ page }) => {
    await page.goto("/projects/sum-of-naturals");
    await expect(page.getByRole("heading", { level: 1, name: "جمع اعداد طبیعی" })).toBeVisible();
    await expect(page.getByRole("button", { name: "ستاره‌دار کردن پروژه" })).toBeVisible();

    await page.getByRole("button", { name: /^گراف برهان/ }).click();
    await expect(page.getByRole("button", { name: /^گراف برهان/ })).toHaveAttribute("aria-current", "page");

    await page.getByRole("button", { name: /^نظرات/ }).click();
    await expect(page.getByText("قضایای مفیدی هستند، ممنون از اشتراک‌گذاری!")).toBeVisible();
    await expect(page.getByText("برای ثبت نظر وارد حساب کاربری خود شوید.")).toBeVisible();
    await expect(page.getByRole("button", { name: "حذف نظر" })).toHaveCount(0);

    await page.getByRole("button", { name: /^گفتگوها/ }).click();
    await expect(page.getByRole("heading", { name: "گفتگوهای مرتبط در انجمن" })).toBeVisible();

    await page.getByRole("button", { name: /^انشعاب/ }).click();
    await expect(page.getByRole("dialog").getByRole("heading", { name: "برای مشارکت وارد حساب کاربری شوید" })).toBeVisible();
  });

  test("missing project shows not found", async ({ page }) => {
    await page.goto("/projects/does-not-exist");
    await expect(page.getByRole("heading", { name: "پروژه یافت نشد" })).toBeVisible();
  });

  test("workspace load failure shows retry and recovers", async ({ page }) => {
    let failOnce = true;
    await page.route("**/api/projects/sum-of-naturals", async (route) => {
      if (failOnce) {
        failOnce = false;
        await route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "بارگذاری آزمایشی ناموفق" }) });
      } else {
        await route.continue();
      }
    });
    await page.goto("/projects/sum-of-naturals");
    await expect(page.getByRole("heading", { name: "خطا در بارگذاری پروژه" })).toBeVisible();
    await page.getByRole("button", { name: "تلاش مجدد" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "جمع اعداد طبیعی" })).toBeVisible();
  });
});

test.describe("project workspace authenticated", () => {
  test.use({ role: "onboarded" });

  test("owner edits notes and saves; save failure keeps draft and retries", async ({ page, mock }) => {
    await page.goto("/projects/logic-playground");
    await expect(page.getByRole("heading", { level: 1, name: "آزمایشگاه منطق" })).toBeVisible();
    await mock.fail({ match: "/rest/v1/projects", method: "PATCH", status: 500, body: { message: "boom" }, times: 1 });
    await page.getByRole("button", { name: "ویرایش" }).click();
    const notes = page.getByLabel("یادداشت و صورت مسئله").last();
    const nextNotes = "# یادداشت تازه\n\nمتن آزمایشی";
    await notes.fill(nextNotes);
    await page.getByRole("button", { name: "ذخیره", exact: true }).click();
    await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)').first()).toBeVisible();
    await expect(notes).toHaveValue(nextNotes);
    await mock.clearFailures();
    await page.getByRole("button", { name: "ذخیره", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("ذخیره شد");
    const state = await mock.state();
    expect(state.tables.projects.find((p: any) => p.slug === "logic-playground").notes_md).toContain("یادداشت تازه");
  });

  test("owner adds, renames, deletes and saves files with validation", async ({ page, mock }) => {
    await page.goto("/projects/logic-playground");
    await expect(page.getByRole("heading", { level: 1, name: "آزمایشگاه منطق" })).toBeVisible();
    await page.getByRole("button", { name: "افزودن فایل جدید" }).click();
    const newFileInput = page.getByPlaceholder("Lemmas.lean");
    await newFileInput.fill("bad name");
    await page.getByRole("button", { name: "افزودن", exact: true }).click();
    await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText("نام فایل باید فقط شامل");
    await newFileInput.fill("Lemmas");
    await page.getByRole("button", { name: "افزودن", exact: true }).click();
    await expect(page.locator("aside").getByRole("button", { name: "Lemmas.lean" })).toBeVisible();

    await page.getByRole("button", { name: "افزودن فایل جدید" }).click();
    await page.getByPlaceholder("Lemmas.lean").fill("Lemmas.lean");
    await page.getByRole("button", { name: "افزودن", exact: true }).click();
    await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText("فایلی با این نام وجود دارد.");
    await page.getByRole("button", { name: "انصراف" }).click();

    const logicRow = page.locator("aside div.group", { hasText: "Logic.lean" });
    await logicRow.getByRole("button", { name: "تغییر نام فایل" }).click();
    const renameInput = page.locator("aside input[dir=ltr]").first();
    await renameInput.fill("Logic2.lean");
    await renameInput.press("Enter");
    await expect(page.locator("aside").getByRole("button", { name: "Logic2.lean" })).toBeVisible();

    const lemmasRow = page.locator("aside div.group", { hasText: "Lemmas.lean" });
    await lemmasRow.getByRole("button", { name: "حذف فایل" }).click();
    await expect(page.locator("aside").getByRole("button", { name: "Lemmas.lean" })).toHaveCount(0);

    await page.locator("aside").getByRole("button", { name: "Logic2.lean" }).click();
    await page.getByRole("button", { name: "ذخیره", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("ذخیره شد");
    await expect.poll(async () => {
      const state = await mock.state();
      return state.tables.project_files.filter((f: any) => f.project_id === "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb").map((f: any) => f.name);
    }).toEqual(["Logic2.lean"]);
  });

  test("star and fork update state; star failure rolls back error", async ({ page, mock }) => {
    await page.goto("/projects/sum-of-naturals");
    const star = page.getByRole("button", { name: "ستاره‌دار کردن پروژه" });
    await expect(star).toHaveAttribute("aria-pressed", "true");
    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "false");
    await expect(star).toContainText("۱۱");

    await mock.fail({ match: "/rpc/toggle_project_star", method: "POST", status: 500, body: { message: "boom" }, times: 1 });
    await star.click();
    await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)').first()).toBeVisible();
    await expect(star).toHaveAttribute("aria-pressed", "false");
    await expect(star).toContainText("۱۱");
    await mock.clearFailures();
    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "true");
    await expect(star).toContainText("۱۲");

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "دانلود .lean" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("sum-of-naturals.lean");

    await page.getByRole("button", { name: /^انشعاب/ }).click();
    await expect(page).toHaveURL(/\/projects\/sum-of-naturals-fork$/);
    await expect(page.getByRole("heading", { level: 1, name: /جمع اعداد طبیعی/ })).toBeVisible();
    const state = await mock.state();
    const fork = state.tables.projects.find((p: any) => p.slug === "sum-of-naturals-fork");
    expect(fork).toBeTruthy();
    expect(fork.forked_from_id).toBe("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
  });

  test("comments create, validation, failure and delete own comment", async ({ page, mock }) => {
    await page.goto("/projects/sum-of-naturals");
    await page.getByRole("button", { name: /^نظرات/ }).click();
    await expect(page.getByText("قضایای مفیدی هستند، ممنون از اشتراک‌گذاری!")).toBeVisible();
    const textarea = page.getByPlaceholder(/نظر خود را بنویسید/);
    await textarea.fill("x");
    await page.getByRole("button", { name: "ثبت نظر" }).click();
    await expect(page.getByText("متن نظر باید دست‌کم ۲ کاراکتر باشد.")).toBeVisible();

    await mock.fail({ match: "/rest/v1/project_comments", method: "POST", status: 500, body: { message: "boom" }, times: 1 });
    await textarea.fill("نظر آزمایشی تازه");
    await page.getByRole("button", { name: "ثبت نظر" }).click();
    await expect(page.getByText("ثبت نظر ناموفق بود.")).toBeVisible();
    await mock.clearFailures();
    await page.getByRole("button", { name: "ثبت نظر" }).click();
    const article = page.locator("article", { hasText: "نظر آزمایشی تازه" });
    await expect(article).toBeVisible();
    const state = await mock.state();
    expect(state.tables.project_comments.some((c: any) => c.body === "نظر آزمایشی تازه")).toBe(true);

    await article.getByRole("button", { name: "حذف نظر" }).click();
    await expect(article).toHaveCount(0);
    const after = await mock.state();
    expect(after.tables.project_comments.some((c: any) => c.body === "نظر آزمایشی تازه")).toBe(false);
  });

  test("non-owner cannot open settings; owner edits settings and deletes project", async ({ page, mock }) => {
    await page.goto("/projects/sum-of-naturals");
    await expect(page.getByRole("button", { name: "تنظیمات پروژه" })).toHaveCount(0);

    await page.goto("/projects/logic-playground");
    await page.getByRole("button", { name: "تنظیمات پروژه" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "تنظیمات پروژه" })).toBeVisible();
    await dialog.locator("#edit-project-title").fill("ab");
    await dialog.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText("عنوان پروژه باید دست‌کم ۳ کاراکتر باشد.");
    await dialog.locator("#edit-project-title").fill("آزمایشگاه منطق ویرایش‌شده");
    await dialog.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "آزمایشگاه منطق ویرایش‌شده" })).toBeVisible();

    await page.getByRole("button", { name: "تنظیمات پروژه" }).click();
    const dialog2 = page.getByRole("dialog");
    await dialog2.locator("#edit-project-summary").fill("خلاصهٔ تغییر یافته");
    await dialog2.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "آزمایشگاه منطق ویرایش‌شده" })).toBeVisible();
    await expect.poll(async () => {
      const state = await mock.state();
      return state.tables.projects.find((p: any) => p.slug === "logic-playground").summary;
    }).toBe("خلاصهٔ تغییر یافته");

    await page.getByRole("button", { name: "تنظیمات پروژه" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "حذف کامل پروژه" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "تأیید حذف" }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect.poll(async () => {
      const state = await mock.state();
      return state.tables.projects.some((p: any) => p.slug === "logic-playground");
    }).toBe(false);
  });

  test("verify project shows server error then succeeds and persists verified state", async ({ page, mock }) => {
    await page.goto("/projects/logic-playground");
    await expect(page.getByRole("heading", { level: 1, name: "آزمایشگاه منطق" })).toBeVisible();
    await page.route("**/api/projects/*/verify", (route) =>
      route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "خطای بررسی آزمایشی" }) })
    );
    await page.getByRole("button", { name: "بررسی کل پروژه" }).click();
    await expect(page.getByText("خطای بررسی آزمایشی")).toBeVisible();
    await expect.poll(async () => {
      const state = await mock.state();
      return state.tables.projects.find((p: any) => p.slug === "logic-playground").is_verified;
    }).toBe(false);

    await page.unroute("**/api/projects/*/verify");
    await page.getByRole("button", { name: "بررسی کل پروژه" }).click();
    await expect(page.getByText("همهٔ فایل‌های پروژه بدون خطا و بدون sorry تأیید شدند.")).toBeVisible({ timeout: 20000 });
    await expect.poll(async () => {
      const state = await mock.state();
      return state.tables.projects.find((p: any) => p.slug === "logic-playground").is_verified;
    }).toBe(true);
  });
});
