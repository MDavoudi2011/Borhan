import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "../fixtures/test";
import { FIXTURE_USERS, POST_IDS } from "../fixtures/data";

const { inductionQuestion, stuckProof } = POST_IDS;

test.describe("accessibility: axe scans and landmarks", () => {
  test.use({ role: "onboarded" });

  test("core routes have no serious or critical axe violations", async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const routes = [
      "/",
      "/login",
      "/signup",
      "/learn",
      "/learn/what-is-formal-proof",
      "/practice",
      "/practice/add-zero-right",
      "/projects",
      "/community",
      "/community/new",
      `/community/${inductionQuestion}`,
      "/leaderboard",
      "/profile",
      "/design-system",
    ];
    for (const route of routes) {
      await page.goto(route);
      await page.waitForLoadState("load");
      await page.waitForTimeout(300);
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical"
      );
      expect(
        serious,
        `${route}: ${JSON.stringify(
          serious.map((v) => ({
            id: v.id,
            impact: v.impact,
            targets: v.nodes.slice(0, 3).map((n) => n.target),
          })),
          null,
          2
        )}`
      ).toEqual([]);
    }
  });

  test("pages expose one main landmark and one h1", async ({ page }) => {
    for (const route of [
      "/",
      "/learn",
      "/practice",
      "/projects",
      "/community",
      "/leaderboard",
      "/profile",
    ]) {
      await page.goto(route);
      await expect(page.locator("main")).toHaveCount(1);
      await expect(page.locator("h1")).toHaveCount(1);
    }
  });
});

test.describe("accessibility: onboarding axe scan", () => {
  test.use({ role: "newUser" });

  test("onboarding route has no serious or critical axe violations", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/onboarding");
    await page.waitForLoadState("load");
    await page.waitForTimeout(300);
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    );
    expect(
      serious,
      JSON.stringify(
        serious.map((v) => ({
          id: v.id,
          impact: v.impact,
          targets: v.nodes.slice(0, 3).map((n) => n.target),
        })),
        null,
        2
      )
    ).toEqual([]);
  });
});

test.describe("accessibility: forms and validation", () => {
  test("login form labels and aria-invalid/aria-describedby wiring", async ({ page }) => {
    await page.goto("/login");
    const email = page.locator("#auth-email");
    const password = page.locator("#auth-password");
    await expect(page.locator('label[for="auth-email"]')).toBeVisible();
    await expect(page.locator('label[for="auth-password"]')).toBeVisible();
    await expect(email).toHaveAttribute("aria-invalid", "false");

    await page.getByRole("button", { name: "ورود", exact: true }).click();
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(email).toHaveAttribute("aria-describedby", "auth-email-error");
    await expect(page.locator("#auth-email-error")).toBeVisible();
    await expect(email).toBeFocused();
    await expect(password).toHaveAttribute("aria-invalid", "true");
    await expect(password).toHaveAttribute("aria-describedby", "auth-password-error");
  });

  test("keyboard-only navigation reaches login fields with a visible focus ring", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.locator("body").click();
    let reached = false;
    for (let i = 0; i < 25; i += 1) {
      await page.keyboard.press("Tab");
      const activeId = await page.evaluate(() => document.activeElement?.id ?? "");
      if (activeId === "auth-email") {
        reached = true;
        break;
      }
    }
    expect(reached).toBe(true);
    const ring = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const style = getComputedStyle(el);
      return style.boxShadow !== "none" || style.outlineStyle !== "none";
    });
    expect(ring).toBe(true);
  });

  test("onboarding profile validation exposes aria-invalid and describedby", async ({
    page,
  }) => {
    await page.context().addCookies(
      (await import("../fixtures/auth")).storageStateFor("newUser").cookies
    );
    await page.goto("/onboarding");
    const input = page.locator("#onboarding-display-name");
    await input.fill("x");
    await page.getByRole("button", { name: "ادامه" }).click();
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toHaveAttribute(
      "aria-describedby",
      "onboarding-display-name-error"
    );
    await expect(page.locator("#onboarding-display-name-error")).toBeVisible();
  });
});

test.describe("accessibility: modal dialogs", () => {
  test.use({ role: "onboarded" });

  test("edit profile modal traps focus, restores focus and closes on Escape", async ({
    page,
  }) => {
    await page.goto("/profile");
    const trigger = page.getByRole("button", { name: "ویرایش پروفایل" });
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(dialog).toHaveAttribute("aria-labelledby");

    const close = dialog.getByRole("button", { name: "بستن" }).first();
    const save = dialog.getByRole("button", { name: "ذخیرهٔ تغییرات" });
    await expect(close).toBeFocused();

    await page.keyboard.press("Shift+Tab");
    await expect(save).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("report modal exposes radiogroup semantics, traps focus and closes on Escape", async ({
    page,
  }) => {
    await page.goto(`/community/${inductionQuestion}`);
    const trigger = page.locator('main button[aria-label="گزارش تخلف"]').first();
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    const group = dialog.getByRole("radiogroup", { name: "علت گزارش" });
    await expect(group).toBeVisible();
    const radios = group.getByRole("radio");
    await expect(radios).toHaveCount(4);
    await expect(radios.first()).toBeChecked();
    await radios.nth(1).check();
    await expect(radios.nth(1)).toBeChecked();
    await expect(radios.first()).not.toBeChecked();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("open modal states have no serious or critical axe violations", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/profile");
    await page.getByRole("button", { name: "ویرایش پروفایل" }).click();
    const profileDialog = page.getByRole("dialog");
    await expect(profileDialog).toBeVisible();
    const profileResults = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .analyze();
    const profileSerious = profileResults.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    );
    expect(
      profileSerious,
      JSON.stringify(
        profileSerious.map((v) => ({
          id: v.id,
          impact: v.impact,
          targets: v.nodes.slice(0, 3).map((n) => n.target),
        })),
        null,
        2
      )
    ).toEqual([]);
    await page.keyboard.press("Escape");

    await page.goto(`/community/${inductionQuestion}`);
    await page.locator('main button[aria-label="گزارش تخلف"]').first().click();
    const reportDialog = page.getByRole("dialog");
    await expect(reportDialog).toBeVisible();
    const reportResults = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .analyze();
    const reportSerious = reportResults.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    );
    expect(
      reportSerious,
      JSON.stringify(
        reportSerious.map((v) => ({
          id: v.id,
          impact: v.impact,
          targets: v.nodes.slice(0, 3).map((n) => n.target),
        })),
        null,
        2
      )
    ).toEqual([]);
  });

  test("post actions menu supports roving keyboard focus and Escape restore", async ({
    page,
  }) => {
    await page.goto(`/community/${stuckProof}`);
    const trigger = page.locator('main button[aria-label="گزینه‌های بیشتر"]').first();
    await trigger.click();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    const edit = menu.getByRole("menuitem", { name: "ویرایش" });
    const del = menu.getByRole("menuitem", { name: "حذف" });
    await expect(edit).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(del).toBeFocused();
    await page.keyboard.press("Home");
    await expect(edit).toBeFocused();
    await page.keyboard.press("End");
    await expect(del).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(edit).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
});

test.describe("accessibility: widgets and keyboard behavior", () => {
  test("custom select exposes combobox/listbox ARIA and keyboard selection", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/community");
    const combobox = page.getByRole("combobox", { name: "مرتب‌سازی گفتگوها" });
    await expect(combobox).toBeVisible();
    await expect(combobox).toHaveAttribute("aria-expanded", "false");
    await combobox.focus();
    await page.keyboard.press("Enter");
    await expect(combobox).toHaveAttribute("aria-expanded", "true");
    const listbox = page.getByRole("listbox", { name: "مرتب‌سازی گفتگوها" });
    await expect(listbox).toBeVisible();
    const options = listbox.getByRole("option");
    await expect(options).toHaveCount(4);
    const activeBefore = await combobox.getAttribute("aria-activedescendant");
    expect(activeBefore).toBeTruthy();
    await page.keyboard.press("ArrowDown");
    await expect
      .poll(async () => combobox.getAttribute("aria-activedescendant"))
      .not.toBe(activeBefore);
    await page.keyboard.press("Escape");
    await expect(combobox).toHaveAttribute("aria-expanded", "false");
    await expect(combobox).toBeFocused();
  });

  test("leaderboard tabs expose tablist/tab roles and selection state", async ({
    page,
  }) => {
    await page.context().addCookies(
      (await import("../fixtures/auth")).storageStateFor("onboarded").cookies
    );
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/leaderboard");
    const tablist = page.getByRole("tablist", { name: "دسته‌بندی" });
    await expect(tablist).toBeVisible();
    const tabs = tablist.getByRole("tab");
    await expect(tabs).toHaveCount(3);
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "false");
    await expect(page.locator('section[aria-label="پیگیرترین‌های برهان"]')).toBeVisible();
  });

  test("Lean editor autocomplete exposes combobox/listbox/activedescendant", async ({
    page,
  }) => {
    await page.context().addCookies(
      (await import("../fixtures/auth")).storageStateFor("onboarded").cookies
    );
    await page.goto("/practice/add-zero-right");
    const editor = page.getByRole("combobox", { name: "ویرایشگر کد Lean 4" });
    await expect(editor).toBeVisible();
    await expect(editor).toHaveAttribute("aria-autocomplete", "list");
    await editor.focus();
    await page.keyboard.press("Control+Space");
    await expect(editor).toHaveAttribute("aria-expanded", "true");
    const listbox = page.getByRole("listbox", { name: "پیشنهادهای خودکار کد" });
    await expect(listbox).toBeVisible();
    await expect(listbox.getByRole("option").first()).toBeVisible();
    const firstActive = await editor.getAttribute("aria-activedescendant");
    expect(firstActive).toBeTruthy();
    await page.keyboard.press("ArrowDown");
    await expect
      .poll(async () => editor.getAttribute("aria-activedescendant"))
      .not.toBe(firstActive);
    await page.keyboard.press("Escape");
    await expect(editor).toHaveAttribute("aria-expanded", "false");
    await expect(listbox).toHaveCount(0);
  });

  test("lesson collapsible hint is inert until opened and Enter on a button does not advance", async ({
    page,
  }) => {
    await page.context().addCookies(
      (await import("../fixtures/auth")).storageStateFor("second").cookies
    );
    await page.goto("/learn/what-is-formal-proof");
    await expect(
      page.getByRole("heading", { name: "تفاوت اثبات روی کاغذ و اثبات صوری" })
    ).toBeVisible();

    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("Enter");
    await expect(page.getByText("انتخاب تاکتیک درست")).toBeVisible();

    const hintText = "تساوی‌های عددی با rfl بسته می‌شوند.";
    const inertPanel = page.locator("div[inert]").filter({ hasText: hintText });
    await expect(inertPanel).toHaveCount(1);
    await expect(inertPanel).toHaveAttribute("aria-hidden", "true");
    expect(await inertPanel.evaluate((el) => (el as HTMLElement).inert)).toBe(true);

    const hintButton = page.locator("footer").getByRole("button", { name: "راهنما" });
    await hintButton.focus();
    await page.keyboard.press("Enter");
    await expect(inertPanel).toHaveCount(0);
    await expect(page.getByText(hintText)).toBeVisible();
    await expect(page.getByText("انتخاب تاکتیک درست")).toBeVisible();
  });
});

test.describe("accessibility: reduced motion", () => {
  test("hero animation has a pause control and honors live reduced-motion changes", async ({
    page,
  }) => {
    await page.goto("/");
    const pause = page.getByRole("button", { name: "توقف پخش" });
    await expect(pause).toBeVisible();
    await expect(pause).toHaveAttribute("aria-pressed", "false");
    await pause.click();
    const resume = page.getByRole("button", { name: "ادامه پخش" });
    await expect(resume).toHaveAttribute("aria-pressed", "true");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.getByRole("button", { name: "توقف پخش" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "ادامه پخش" })).toHaveCount(0);
    await expect(page.locator("main")).toBeVisible();

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(page.getByRole("button", { name: /پخش/ })).toBeVisible();
  });

  test("reduced motion preference from load removes the hero animation control", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("button", { name: "توقف پخش" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "ادامه پخش" })).toHaveCount(0);
  });
});

test.describe("accessibility: mobile navigation drawer axe scan", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("open mobile drawer has no serious or critical axe violations", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.getByRole("button", { name: "باز کردن منو" }).click();
    const dialog = page.getByRole("dialog", { name: "منوی ناوبری" });
    await expect(dialog).toBeVisible();
    const results = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .analyze();
    const serious = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical"
    );
    expect(
      serious,
      JSON.stringify(
        serious.map((v) => ({
          id: v.id,
          impact: v.impact,
          targets: v.nodes.slice(0, 3).map((n) => n.target),
        })),
        null,
        2
      )
    ).toEqual([]);
  });
});

test.describe("accessibility: touch targets", () => {
  test("login controls meet the 44px minimum on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/login");
    const emailBox = await page.locator("#auth-email").boundingBox();
    expect(emailBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    const passwordBox = await page.locator("#auth-password").boundingBox();
    expect(passwordBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    const toggle = page.locator('button[aria-label="نمایش رمز عبور"]');
    const toggleBox = await toggle.boundingBox();
    expect(toggleBox?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(toggleBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    const submit = page.getByRole("button", { name: "ورود", exact: true });
    const submitBox = await submit.boundingBox();
    expect(submitBox?.height ?? 0).toBeGreaterThanOrEqual(44);
  });
});
