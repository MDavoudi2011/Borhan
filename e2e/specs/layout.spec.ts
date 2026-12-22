import { test, expect } from "../fixtures/test";
import { storageStateFor } from "../fixtures/auth";
import { FIXTURE_USERS, POST_IDS } from "../fixtures/data";

test.describe("layout and navigation", () => {
  test("marketing layout uses site header and footer while app layout swaps chrome", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("header")).toBeVisible();
    const marketingNav = page.getByRole("navigation", { name: "ناوبری اصلی" });
    await expect(marketingNav).toBeVisible();
    await expect(marketingNav.getByRole("link", { name: "پروژه‌ها" })).toHaveAttribute(
      "href",
      "/projects"
    );
    await expect(marketingNav.getByRole("link", { name: "انجمن" })).toHaveAttribute(
      "href",
      "/community"
    );
    await expect(page.locator("footer")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "ناوبری اپلیکیشن" })).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "ناوبری پایین اپلیکیشن" })).toHaveCount(0);

    await page.goto("/projects");
    await expect(page.getByRole("navigation", { name: "ناوبری اپلیکیشن" })).toBeVisible();
    await expect(page.locator("footer")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "ناوبری اصلی" })).toHaveCount(0);
  });

  test("marketing header differs between guests and signed-in users", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "ورود / ثبت‌نام" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "شروع یادگیری" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "منوی حساب کاربری" })).toHaveCount(0);

    await page.context().addCookies(storageStateFor("onboarded").cookies);
    await page.goto("/");
    await expect(page.getByRole("button", { name: "ادامهٔ یادگیری" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "منوی حساب کاربری" })).toBeVisible();
    await expect(page.getByRole("button", { name: "ورود / ثبت‌نام" })).toHaveCount(0);
  });
});

test.describe("app navigation", () => {
  test.use({ role: "onboarded" });

  test("desktop top nav navigates and marks the active route", async ({ page }) => {
    await page.goto("/learn");
    const topNav = page.getByRole("navigation", { name: "ناوبری اپلیکیشن" });
    await expect(topNav).toBeVisible();
    await expect(topNav.getByRole("link", { name: "خانه" })).toHaveAttribute(
      "aria-current",
      "page"
    );

    await topNav.getByRole("link", { name: "پروژه‌ها" }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(topNav.getByRole("link", { name: "پروژه‌ها" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    await expect(topNav.getByRole("link", { name: "خانه" })).not.toHaveAttribute(
      "aria-current",
      "page"
    );

    await topNav.getByRole("link", { name: "انجمن" }).click();
    await expect(page).toHaveURL(/\/community$/);
    await expect(topNav.getByRole("link", { name: "انجمن" })).toHaveAttribute(
      "aria-current",
      "page"
    );

    await topNav.getByRole("link", { name: "رتبه‌بندی" }).click();
    await expect(page).toHaveURL(/\/leaderboard$/);
    await expect(topNav.getByRole("link", { name: "رتبه‌بندی" })).toHaveAttribute(
      "aria-current",
      "page"
    );

    await topNav.getByRole("link", { name: "تمرین" }).click();
    await expect(page).toHaveURL(/\/practice$/);
    await expect(topNav.getByRole("link", { name: "تمرین" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  test("user profile menu opens, closes, navigates by keyboard and signs out", async ({
    page,
  }) => {
    await page.goto("/projects");
    const trigger = page.getByRole("button", { name: "منوی حساب کاربری" });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");

    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByText(FIXTURE_USERS.onboarded.displayName)).toBeVisible();
    await expect(menu.getByText(FIXTURE_USERS.onboarded.email)).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "صفحهٔ پروفایل" })).toHaveAttribute(
      "href",
      "/profile"
    );
    await expect(menu.getByRole("menuitem", { name: "پروژه‌های من" })).toHaveAttribute(
      "href",
      "/projects?scope=mine"
    );
    await expect(menu.getByRole("menuitem", { name: "خروج از حساب" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    await trigger.click();
    await expect(menu).toBeVisible();
    await page.mouse.click(20, 400);
    await expect(menu).toHaveCount(0);

    await trigger.click();
    await page.keyboard.press("Tab");
    await expect(menu.getByRole("menuitem", { name: "صفحهٔ پروفایل" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByRole("menu")).toHaveCount(0);

    await page.getByRole("button", { name: "منوی حساب کاربری" }).click();
    await page.getByRole("menuitem", { name: "خروج از حساب" }).click();
    await expect(page.getByRole("button", { name: "منوی حساب کاربری" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "ورود", exact: true })).toBeVisible();
  });
});

test.describe("guest app chrome", () => {
  test.use({ role: "guest" });

  test("guest sees a login action instead of the account menu", async ({ page }) => {
    await page.goto("/projects");
    await expect(page.getByRole("navigation", { name: "ناوبری اپلیکیشن" })).toBeVisible();
    await expect(page.getByRole("button", { name: "ورود", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "منوی حساب کاربری" })).toHaveCount(0);
  });
});

test.describe("mobile navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("mobile nav drawer opens, traps focus, closes and locks scroll", async ({
    page,
  }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "باز کردن منو" });
    await expect(trigger).toBeVisible();
    await expect(page.getByRole("navigation", { name: "ناوبری اصلی" })).toHaveCount(0);
    const triggerBox = await trigger.boundingBox();
    expect(triggerBox!.width).toBeGreaterThanOrEqual(44);
    expect(triggerBox!.height).toBeGreaterThanOrEqual(44);

    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "منوی ناوبری" });
    await expect(dialog).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect
      .poll(() => page.evaluate(() => document.body.style.overflow))
      .toBe("hidden");

    const closeButton = dialog.getByRole("button", { name: "بستن منو" });
    const closeBox = await closeButton.boundingBox();
    expect(closeBox!.width).toBeGreaterThanOrEqual(44);
    expect(closeBox!.height).toBeGreaterThanOrEqual(44);

    const mobileNav = dialog.getByRole("navigation", { name: "ناوبری موبایل" });
    const links = mobileNav.getByRole("link");
    const linkCount = await links.count();
    expect(linkCount).toBeGreaterThan(0);
    for (let i = 0; i < linkCount; i += 1) {
      const box = await links.nth(i).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }

    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate(
        () => !!document.activeElement?.closest('[role="dialog"]')
      );
      expect(inside).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect
      .poll(() => page.evaluate(() => document.body.style.overflow))
      .toBe("");

    await trigger.click();
    await expect(dialog).toBeVisible();
    await dialog.locator('> div[aria-hidden="true"]').click({ position: { x: 10, y: 300 } });
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(dialog).toBeVisible();
    await mobileNav.getByRole("link", { name: "پروژه‌ها" }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(dialog).toHaveCount(0);
    await expect
      .poll(() => page.evaluate(() => document.body.style.overflow))
      .toBe("");
  });

  test("bottom nav navigates and marks active routes on mobile", async ({ page }) => {
    await page.context().addCookies(storageStateFor("onboarded").cookies);
    await page.goto("/learn");
    const bottomNav = page.getByRole("navigation", { name: "ناوبری پایین اپلیکیشن" });
    await expect(bottomNav).toBeVisible();
    await expect(page.getByRole("navigation", { name: "ناوبری اپلیکیشن" })).toHaveCount(0);
    await expect(bottomNav.getByRole("link", { name: "خانه" })).toHaveAttribute(
      "aria-current",
      "page"
    );

    for (const [label, path] of [
      ["تمرین", "/practice"],
      ["انجمن", "/community"],
      ["رتبه‌بندی", "/leaderboard"],
      ["پروفایل", "/profile"],
    ] as const) {
      const link = bottomNav.getByRole("link", { name: label });
      const box = await link.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      await link.click();
      await expect(page).toHaveURL(new RegExp(path.replace("/", "\\/") + "$"));
      await expect(link).toHaveAttribute("aria-current", "page");
    }
  });
});

test.describe("breadcrumbs", () => {
  test("community and project pages render breadcrumb navigation", async ({ page }) => {
    await page.goto("/community/" + POST_IDS.inductionQuestion);
    const detailBreadcrumb = page.getByRole("navigation", { name: "مسیر صفحه" });
    await expect(detailBreadcrumb).toBeVisible();
    await expect(detailBreadcrumb.getByRole("link", { name: "انجمن" })).toHaveAttribute(
      "href",
      "/community"
    );

    await page.goto("/community/new");
    const newBreadcrumb = page.getByRole("navigation", { name: "مسیر صفحه" });
    await expect(newBreadcrumb).toBeVisible();
    await expect(newBreadcrumb.getByRole("link", { name: "انجمن" })).toHaveAttribute(
      "href",
      "/community"
    );
    await expect(newBreadcrumb).toContainText("ایجاد گفتگو");

    await page.goto("/projects/new");
    const projectBreadcrumb = page.getByRole("navigation", { name: "مسیر صفحه" });
    await expect(projectBreadcrumb).toBeVisible();
    await expect(projectBreadcrumb.getByRole("link", { name: "پروژه‌ها" })).toHaveAttribute(
      "href",
      "/projects"
    );
    await expect(projectBreadcrumb).toContainText("پروژهٔ جدید");
  });
});

test.describe("theme", () => {
  test("theme toggle persists across reloads and pages without a flash", async ({
    page,
  }) => {
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).not.toHaveClass(/dark/);
    await page.getByRole("button", { name: "تغییر به حالت تیره" }).first().click();
    await expect(html).toHaveClass(/dark/);
    await expect(
      page.getByRole("button", { name: "تغییر به حالت روشن" }).first()
    ).toBeVisible();
    expect(
      await page.evaluate(() => window.localStorage.getItem("borhan_theme"))
    ).toBe("dark");

    await page.reload();
    await expect(html).toHaveClass(/dark/);

    await page.goto("/projects");
    await expect(html).toHaveClass(/dark/);
    await expect(
      page.getByRole("button", { name: "تغییر به حالت روشن" }).first()
    ).toBeVisible();
    await page.getByRole("button", { name: "تغییر به حالت روشن" }).first().click();
    await expect(html).not.toHaveClass(/dark/);
    expect(
      await page.evaluate(() => window.localStorage.getItem("borhan_theme"))
    ).toBe("light");
    await page.reload();
    await expect(html).not.toHaveClass(/dark/);
  });
});

test.describe("responsive layout", () => {
  test.use({ role: "onboarded" });

  const viewports = [
    { name: "desktop", width: 1440, height: 900 },
    { name: "tablet", width: 820, height: 1180 },
    { name: "mobile", width: 390, height: 844 },
  ] as const;

  const routes = ["/", "/learn", "/practice", "/projects", "/community", "/leaderboard", "/profile"];

  for (const viewport of viewports) {
    test("renders all core routes without overflow at " + viewport.name, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      for (const route of routes) {
        await page.goto(route);
        await expect(page.locator("main").first(), route).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        expect(overflow, route).toBeLessThanOrEqual(1);

        if (route === "/") {
          if (viewport.width >= 768) {
            await expect(
              page.getByRole("navigation", { name: "ناوبری اصلی" }),
              route
            ).toBeVisible();
            await expect(
              page.getByRole("button", { name: "باز کردن منو" }),
              route
            ).toHaveCount(0);
          } else {
            await expect(
              page.getByRole("button", { name: "باز کردن منو" }),
              route
            ).toBeVisible();
            await expect(
              page.getByRole("navigation", { name: "ناوبری اصلی" }),
              route
            ).toHaveCount(0);
          }
          await expect(page.locator("footer"), route).toBeVisible();
        } else if (viewport.width >= 1024) {
          await expect(
            page.getByRole("navigation", { name: "ناوبری اپلیکیشن" }),
            route
          ).toBeVisible();
          await expect(
            page.getByRole("navigation", { name: "ناوبری پایین اپلیکیشن" }),
            route
          ).toHaveCount(0);
        } else {
          await expect(
            page.getByRole("navigation", { name: "ناوبری پایین اپلیکیشن" }),
            route
          ).toBeVisible();
          await expect(
            page.getByRole("navigation", { name: "ناوبری اپلیکیشن" }),
            route
          ).toHaveCount(0);
        }
      }
    });
  }
});

test.describe("not-found recovery", () => {
  test("404 page navigates back home and to guarded learn", async ({ page }) => {
    await page.goto("/this-page-does-not-exist");
    await expect(
      page.getByRole("heading", { name: "صفحهٔ مورد نظر پیدا نشد" })
    ).toBeVisible();
    await page.getByRole("button", { name: "صفحهٔ اصلی" }).click();
    await expect(page).toHaveURL(/localhost:3100\/$/);
    await expect(page.locator("header")).toBeVisible();

    await page.goto("/this-page-does-not-exist");
    await page.getByRole("button", { name: "رفتن به مسیر یادگیری" }).click();
    await expect(page).toHaveURL(/\/login\?next=(%2F|\/)learn/);
  });
});
