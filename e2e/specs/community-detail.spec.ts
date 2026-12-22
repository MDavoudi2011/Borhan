import { test, expect } from "../fixtures/test";
import { FIXTURE_USERS, MOCK_SITE_URL, POST_IDS } from "../fixtures/data";

const { inductionQuestion, stuckProof } = POST_IDS;
const ANSWER_ID = "e1111111-1111-4111-8111-111111111111";
const SEEDED_ANSWER_ID = "e2222222-2222-4222-8222-222222222222";

function appAlert(page: import("@playwright/test").Page) {
  return page.locator('[role="alert"]:not(#__next-route-announcer__)');
}

function answerCard(page: import("@playwright/test").Page, id: string) {
  return page.locator(`article#answer-${id}`);
}

function postMenu(page: import("@playwright/test").Page) {
  return page.locator('main button[aria-label="گزینه‌های بیشتر"]').first();
}

async function seedStuckProofAnswer(mock: import("../fixtures/test").MockControl) {
  await mock.seed({
    append: {
      forum_answers: [
        {
          id: SEEDED_ANSWER_ID,
          post_id: stuckProof,
          author_id: FIXTURE_USERS.second.id,
          body: "پاسخ دوم برای پذیرش به‌عنوان پاسخ برگزیده",
          lean_code: null,
          is_proof_verified: false,
          upvotes_count: 0,
          created_at: "2026-12-16T12:00:00.000Z",
          updated_at: "2026-12-16T12:00:00.000Z",
        },
      ],
    },
  });
}

test.describe("community post detail guest, rendering and reports", () => {
  test("detail renders post, accepted answer, sidebar, breadcrumb and related links", async ({ page }) => {
    await page.goto(`/community/${inductionQuestion}`);
    await expect(page.getByRole("heading", { level: 1, name: "چطور اثبات استقرایی را شروع کنم؟" })).toBeVisible();
    await expect(page.getByText("در اثبات‌های استقرایی نمی‌دانم از کجا شروع کنم. پیشنهادی دارید؟")).toBeVisible();
    await expect(page.getByText("علی رضایی").first()).toBeVisible();
    await expect(page.getByText("پاسخ برگزیده")).toBeVisible();
    await expect(answerCard(page, ANSWER_ID)).toContainText(
      "ابتدا حالت پایه را بررسی کنید و سپس از فرض استقرا استفاده کنید."
    );
    const sidebar = page.getByRole("complementary", { name: "مشخصات گفتگو و گفتگوهای مرتبط" });
    await expect(sidebar.getByText("گفتگوهای مرتبط")).toBeVisible();
    await expect(sidebar.locator('a[href="/community?tag=tactics"]')).toBeVisible();
    await expect(page.locator('a[href="/community"]').first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "پاسخ‌ها" })).toBeVisible();
  });

  test("stuck proof post renders lean code runner and linked lesson", async ({ page }) => {
    await page.goto(`/community/${stuckProof}`);
    await expect(page.getByRole("heading", { level: 1, name: "اثبات من روی این قضیه گیر کرد" })).toBeVisible();
    await expect(page.getByRole("button", { name: "اجرا" })).toBeVisible();
    await expect(page.locator('a[href="/learn/anatomy-of-proof"]').first()).toBeVisible();
    await expect(page.getByText("هنوز پاسخی ثبت نشده است")).toBeVisible();
  });

  test("guest composer prompt links to login with next and report prompts login", async ({ page }) => {
    await page.goto(`/community/${inductionQuestion}`);
    await expect(page.getByRole("heading", { name: "برای مشارکت وارد حساب کاربری شوید" })).toBeVisible();
    await expect(page.locator(`a[href="/login?next=/community/${inductionQuestion}"]`)).toBeVisible();
    await page.locator('main button[aria-label="گزارش تخلف"]').first().click();
    await expect(page.getByRole("dialog").getByText("برای مشارکت وارد شوید")).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "انصراف" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("lean runner shows verified success and mapped failure output", async ({ page }) => {
    let checkPayload: any = null;
    await page.route("**/api/lean/check", async (route) => {
      checkPayload = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          accomplished: true,
          goals: [],
          engine: "local-fallback",
        }),
      });
    });
    await page.goto(`/community/${stuckProof}`);
    await page.getByRole("button", { name: "اجرا" }).click();
    await expect(page.getByText("اثبات کامل و بدون خطاست", { exact: false })).toBeVisible();
    expect(checkPayload?.mode).toBe("community");
    expect(checkPayload?.code).toContain("theorem test");

    await page.unroute("**/api/lean/check");
    await page.route("**/api/lean/check", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: false,
          accomplished: false,
          goals: [
            {
              caseLabel: null,
              hypotheses: [{ name: "a", type: "Nat" }],
              target: "a + 0 = a",
            },
          ],
          error: { line: 2, messageFa: "خطای آزمایشی داور" },
          engine: "local-fallback",
        }),
      });
    });
    await page.getByRole("button", { name: "اجرای مجدد" }).click();
    await expect(appAlert(page)).toContainText("خطای آزمایشی داور");
    await expect(appAlert(page)).toContainText("خط ۲");
    await expect(page.getByText("هدف‌های باز باقی‌مانده")).toBeVisible();
    await expect(page.getByText("⊢")).toBeVisible();
  });

  test("markdown and LaTeX render XSS-safe content", async ({ page, mock }) => {
    const xssId = "d4444444-4444-4444-8444-444444444444";
    await mock.seed({
        append: {
          forum_posts: [
            {
              id: xssId,
              author_id: FIXTURE_USERS.second.id,
              title: "گفتگوی امنیتی با فرمول",
              body: "متن **پررنگ** و $a + 0 = a$ <script>window.__xss = 1</script> <img src=x onerror=\"window.__xss = 2\">",
              lean_code: null,
              post_type: "discussion",
              tags: ["basics"],
              linked_lesson_slug: null,
              linked_exercise_slug: null,
              linked_project_id: null,
              is_pinned: false,
              is_closed: false,
              accepted_answer_id: null,
              has_verified_proof: false,
              upvotes_count: 1,
              answers_count: 0,
              created_at: "2026-12-18T10:00:00.000Z",
              updated_at: "2026-12-18T10:00:00.000Z",
            },
          ],
        },
    });
    await page.goto(`/community/${xssId}`);
    await expect(page.getByRole("heading", { level: 1, name: "گفتگوی امنیتی با فرمول" })).toBeVisible();
    await expect(page.getByText("پررنگ")).toBeVisible();
    expect(await page.locator("main script").count()).toBe(0);
    expect(await page.locator('main img[src="x"]').count()).toBe(0);
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
  });

  test("mobile detail layout renders post, tags and composer prompt", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/community/${inductionQuestion}`);
    await expect(page.getByRole("heading", { level: 1, name: "چطور اثبات استقرایی را شروع کنم؟" })).toBeVisible();
    await expect(page.locator('main a[href="/community?tag=tactics"]:visible').first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "برای مشارکت وارد حساب کاربری شوید" })).toBeVisible();
  });
});

test.describe("community detail authenticated owner flows", () => {
  test.use({ role: "onboarded" });

  test("owner edits post with validation, success and failure retry", async ({ page, mock }) => {
    await page.goto(`/community/${stuckProof}`);
    await postMenu(page).click();
    await page.getByRole("menuitem", { name: "ویرایش" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("ویرایش")).toBeVisible();
    const titleInput = dialog.locator('input[type="text"]');
    await titleInput.fill("کوتاه");
    await dialog.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(appAlert(page)).toContainText("عنوان باید دست‌کم ۶ کاراکتر باشد.");
    await titleInput.fill("عنوان ویرایش‌شده برای گفتگو");
    await dialog.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "عنوان ویرایش‌شده برای گفتگو" })).toBeVisible();

    await postMenu(page).click();
    await page.getByRole("menuitem", { name: "ویرایش" }).click();
    await mock.fail({ match: "rest/v1/forum_posts", method: "PATCH", status: 500, times: 1 });
    await dialog.locator('input[type="text"]').fill("عنوان ناموفق برای ویرایش");
    await dialog.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(appAlert(page)).toContainText("ذخیرهٔ تغییرات ناموفق بود. لطفاً دوباره تلاش کنید.");
    await dialog.getByRole("button", { name: "انصراف" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "عنوان ویرایش‌شده برای گفتگو" })).toBeVisible();
  });

  test("owner deletes post with failure then redirects to feed", async ({ page, mock }) => {
    await page.goto(`/community/${stuckProof}`);
    await postMenu(page).click();
    await page.getByRole("menuitem", { name: "حذف" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("حذف این گفتگو")).toBeVisible();
    await mock.fail({ match: "rest/v1/forum_posts", method: "DELETE", status: 500, times: 1 });
    await dialog.getByRole("button", { name: "حذف", exact: true }).click();
    await expect(appAlert(page)).toContainText("حذف ناموفق بود. لطفاً دوباره تلاش کنید.");
    await dialog.getByRole("button", { name: "حذف", exact: true }).click();
    await expect(page).toHaveURL(`${MOCK_SITE_URL}/community`);
    await expect(page.getByRole("heading", { level: 1, name: "انجمن برهان" })).toBeVisible();
  });

  test("other user likes, reports with duplicate and error paths", async ({ page }) => {
    await page.goto(`/community/${inductionQuestion}`);
    await expect(page.locator('main button[aria-label="گزینه‌های بیشتر"]')).toHaveCount(0);

    const like = page.locator('main button[aria-label="پسندیدن"]').first();
    await expect(like).toContainText("۵");
    await like.click();
    await expect(like).toContainText("۶");
    await like.click();
    await expect(like).toContainText("۵");

    await page.locator('main button[aria-label="گزارش تخلف"]').first().click();
    let dialog = page.getByRole("dialog");
    await expect(dialog.getByText("گزارش تخلف")).toBeVisible();
    const radiogroup = dialog.getByRole("radiogroup", { name: "علت گزارش" });
    await expect(radiogroup.getByRole("radio")).toHaveCount(4);
    await radiogroup.getByRole("radio", { name: "ادبیات نامناسب یا بی‌احترامی" }).check();
    await dialog.getByRole("textbox", { name: "توضیح تکمیلی" }).fill("توضیح آزمایشی گزارش");
    await dialog.getByRole("button", { name: "ارسال گزارش" }).click();
    await expect(dialog.getByText("گزارش شما با موفقیت ثبت شد. سپاس از همراهی شما.")).toBeVisible();
    await dialog.getByRole("button", { name: "بستن" }).last().click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.locator('main button[aria-label="گزارش تخلف"]').first().click();
    dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "ارسال گزارش" }).click();
    await expect(dialog.locator('[role="alert"]')).toContainText("شما قبلاً این مورد را گزارش کرده‌اید.");
    await dialog.getByRole("button", { name: "انصراف" }).click();

    await page.route("**/api/community/reports", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "خطای ثبت گزارش آزمایشی" }),
      });
    });
    await answerCard(page, ANSWER_ID).getByRole("button", { name: "گزارش تخلف" }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "ارسال گزارش" }).click();
    await expect(dialog.locator('[role="alert"]')).toContainText("خطای ثبت گزارش آزمایشی");
    await page.unroute("**/api/community/reports");
  });

  test("create answer validates, shows server error and retries successfully", async ({ page, mock }) => {
    await page.goto(`/community/${inductionQuestion}`);
    const composer = page.locator("#answer-composer");
    await expect(composer.getByRole("heading", { name: "پاسخ شما" })).toBeVisible();
    const textarea = composer.locator("textarea").first();
    await composer.getByRole("button", { name: "ارسال پاسخ" }).click();
    await expect(composer.locator('[role="alert"]')).toContainText("متن پاسخ باید دست‌کم ۴ کاراکتر باشد.");
    await textarea.fill("کم");
    await composer.getByRole("button", { name: "ارسال پاسخ" }).click();
    await expect(composer.locator('[role="alert"]')).toContainText("متن پاسخ باید دست‌کم ۴ کاراکتر باشد.");
    await textarea.fill("پاسخ آزمایشی کاربر برای این گفتگو");
    await mock.fail({ match: "rest/v1/forum_answers", method: "POST", status: 500, times: 1 });
    await composer.getByRole("button", { name: "ارسال پاسخ" }).click();
    await expect(composer.locator('[role="alert"]')).toContainText("ثبت پاسخ ناموفق بود. لطفاً دوباره تلاش کنید.");
    await expect(textarea).toHaveValue("پاسخ آزمایشی کاربر برای این گفتگو");
    await composer.getByRole("button", { name: "ارسال پاسخ" }).click();
    await expect(page.getByText("پاسخ آزمایشی کاربر برای این گفتگو")).toBeVisible();
    await expect(page.getByText("هنوز پاسخی ثبت نشده است")).toHaveCount(0);
  });

  test("post author accepts and unaccepts an answer with reputation updates", async ({ page, mock }) => {
    await seedStuckProofAnswer(mock);
    await page.goto(`/community/${stuckProof}`);
    const card = answerCard(page, SEEDED_ANSWER_ID);
    await expect(card).toContainText("پاسخ دوم برای پذیرش به‌عنوان پاسخ برگزیده");
    await card.getByRole("button", { name: "انتخاب به‌عنوان پاسخ برگزیده" }).click();
    await expect(card.getByText("پاسخ برگزیده", { exact: true })).toBeVisible();
    await expect(card.getByRole("button", { name: "لغو انتخاب برگزیده" })).toBeVisible();
    let state = await mock.state();
    expect(state.tables.profiles.find((p: any) => p.id === FIXTURE_USERS.second.id).reputation).toBe(38);

    await card.getByRole("button", { name: "لغو انتخاب برگزیده" }).click();
    await expect(card.getByText("پاسخ برگزیده", { exact: true })).toHaveCount(0);
    await expect(card.getByRole("button", { name: "انتخاب به‌عنوان پاسخ برگزیده" })).toBeVisible();
    state = await mock.state();
    expect(state.tables.profiles.find((p: any) => p.id === FIXTURE_USERS.second.id).reputation).toBe(18);
  });
});

test.describe("community detail closed post and non-author rules", () => {
  test.use({ role: "second" });

  test("non-author answer owner does not see accept button", async ({ page, mock }) => {
    await seedStuckProofAnswer(mock);
    await page.goto(`/community/${stuckProof}`);
    await expect(answerCard(page, SEEDED_ANSWER_ID)).toBeVisible();
    await expect(page.getByRole("button", { name: "انتخاب به‌عنوان پاسخ برگزیده" })).toHaveCount(0);
  });
});

test.describe("community detail admin moderation and answer edit/delete", () => {
  test.use({ role: "admin" });

  test("admin closes and reopens post with moderation failure path", async ({ page, mock }) => {
    await page.goto(`/community/${inductionQuestion}`);
    await postMenu(page).click();
    await expect(page.getByRole("menuitem", { name: "برداشتن سنجاق" })).toBeVisible();
    await mock.fail({ match: "rest/v1/forum_posts", method: "PATCH", status: 500, times: 1 });
    await page.getByRole("menuitem", { name: "بستن گفتگو" }).click();
    await expect(appAlert(page)).toContainText("تغییر وضعیت گفتگو ناموفق بود. لطفاً دوباره تلاش کنید.");
    await expect(page.locator("#answer-composer")).toBeVisible();

    await postMenu(page).click();
    await page.getByRole("menuitem", { name: "بستن گفتگو" }).click();
    await expect(page.getByText("این گفتگو توسط مدیر بسته شده است و امکان ارسال پاسخ جدید وجود ندارد.")).toBeVisible();
    await expect(page.locator("#answer-composer")).toHaveCount(0);
    await expect(page.getByText("بسته‌شده").first()).toBeVisible();

    await postMenu(page).click();
    await page.getByRole("menuitem", { name: "بازگشایی گفتگو" }).click();
    await expect(page.getByText("این گفتگو توسط مدیر بسته شده است و امکان ارسال پاسخ جدید وجود ندارد.")).toHaveCount(0);
    await expect(page.locator("#answer-composer")).toBeVisible();
  });

  test("admin edits own answer with validation, failure and success", async ({ page, mock }) => {
    await page.goto(`/community/${inductionQuestion}`);
    const card = answerCard(page, ANSWER_ID);
    await card.getByRole("button", { name: "گزینه‌های بیشتر" }).click();
    await page.getByRole("menuitem", { name: "ویرایش" }).click();
    const textarea = card.locator("textarea").first();
    await textarea.fill("کم");
    await card.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(card.locator('[role="alert"]')).toContainText("متن پاسخ باید دست‌کم ۴ کاراکتر باشد.");
    await textarea.fill("پاسخ ویرایش‌شده توسط مدیر برای گفتگو");
    await mock.fail({ match: "rest/v1/forum_answers", method: "PATCH", status: 500, times: 1 });
    await card.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(card.locator('[role="alert"]')).toContainText("ذخیرهٔ ویرایش پاسخ ناموفق بود.");
    await card.getByRole("button", { name: "ذخیرهٔ تغییرات" }).click();
    await expect(card).toContainText("پاسخ ویرایش‌شده توسط مدیر برای گفتگو");
    await expect(card.locator("textarea")).toHaveCount(0);
  });

  test("admin deletes own answer with failure then success", async ({ page, mock }) => {
    await page.goto(`/community/${inductionQuestion}`);
    const card = answerCard(page, ANSWER_ID);
    await card.getByRole("button", { name: "گزینه‌های بیشتر" }).click();
    await page.getByRole("menuitem", { name: "حذف" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("حذف پاسخ")).toBeVisible();
    await mock.fail({ match: "rest/v1/forum_answers", method: "DELETE", status: 500, times: 1 });
    await dialog.getByRole("button", { name: "حذف", exact: true }).click();
    await expect(appAlert(page)).toContainText("حذف ناموفق بود. لطفاً دوباره تلاش کنید.");
    await dialog.getByRole("button", { name: "حذف", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(answerCard(page, ANSWER_ID)).toHaveCount(0);
    await expect(page.getByText("هنوز پاسخی ثبت نشده است")).toBeVisible();
  });

  test("closed post hides composer and rejects direct answer submission", async ({ page, mock }) => {
    await mock.seed({
      update: [
        {
          table: "forum_posts",
          match: { id: stuckProof },
          patch: { is_closed: true },
        },
      ],
    });
    await page.goto(`/community/${stuckProof}`);
    await expect(page.getByText("این گفتگو توسط مدیر بسته شده است و امکان ارسال پاسخ جدید وجود ندارد.")).toBeVisible();
    await expect(page.locator("#answer-composer")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "نوشتن پاسخ" })).toHaveCount(0);
    const res = await page.request.post(`${MOCK_SITE_URL}/api/community/answers`, {
      headers: { Origin: MOCK_SITE_URL, "Content-Type": "application/json" },
      data: { postId: stuckProof, body: "تلاش برای پاسخ در گفتگوی بسته", leanCode: null },
    });
    expect(res.status()).toBe(403);
    const payload = await res.json();
    expect(payload.error).toContain("این گفتگو بسته شده است");
  });
});
