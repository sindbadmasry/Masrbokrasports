import { expect, test } from "@playwright/test";

const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

test.describe("admin dashboard", () => {
  test("anonymous users are sent to the login page", async ({ page }) => {
    await page.goto("/admin/news");
    await expect(page).toHaveURL(/\/admin\/login/);
    const res = await page.request.get("/admin/export/subscribers", { maxRedirects: 0 });
    expect(res.status()).toBeGreaterThanOrEqual(300);
    expect(res.status()).toBeLessThan(400);
  });

  test("wrong password is rejected", async ({ page }) => {
    await page.goto("/admin/login");
    await page.fill("#email", "nobody@example.com");
    await page.fill("#password", "definitely-wrong-1");
    await page.click("button[type=submit]");
    await expect(page.locator("form [role=alert]")).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test.describe("signed in", () => {
    test.skip(!email || !password, "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD (a super admin) to run");

    test.beforeEach(async ({ page }) => {
      await page.goto("/admin/login");
      await page.fill("#email", email!);
      await page.fill("#password", password!);
      await page.click("button[type=submit]");
      await page.waitForURL(/\/admin$/);
    });

    test("publishing an article makes it public immediately", async ({ page }) => {
      const stamp = Date.now();
      await page.goto("/admin/news/new");
      await page.click("main form button[type=submit]");
      await expect(page.locator("main form [role=alert]").first()).toBeVisible();

      await page.fill("#f-title_ar", `خبر اختبار آلي ${stamp}`);
      await page.fill("#f-title_en", `E2E article ${stamp}`);
      await page.fill("#f-excerpt_ar", "مقتطف من الاختبار الآلي");
      await page.locator("#f-content_ar").click();
      await page.keyboard.type("محتوى الاختبار الآلي.");
      await page.selectOption("#f-status", "published");
      await page.click("main form button[type=submit]");
      await page.waitForURL(/\/admin\/news\/[0-9a-f-]{36}\?created=1/);

      await page.goto(`/en/news/e2e-article-${stamp}`);
      await expect(page.locator("h1")).toContainText(`E2E article ${stamp}`);
      await page.goto(`/ar/news/e2e-article-${stamp}`);
      await expect(page.locator("h1")).toContainText(`خبر اختبار آلي ${stamp}`);

      // Clean up through the admin UI so the public cache is revalidated too.
      await page.goto(`/admin/news?q=${stamp}`);
      page.once("dialog", (d) => d.accept());
      await page.locator("tbody tr").first().getByRole("button", { name: "حذف" }).click();
      await expect(page.locator("tbody tr", { hasText: String(stamp) })).toHaveCount(0);
      expect((await page.request.get(`/en/news/e2e-article-${stamp}`)).status()).toBe(404);
    });

    test("settings reject invalid values", async ({ page }) => {
      await page.goto("/admin/settings#theme");
      const panel = page.locator("#theme");
      const color = panel.locator("input[dir=ltr]:not([type])").first();
      await color.fill("not-a-color");
      await panel.getByRole("button", { name: "حفظ" }).click();
      await expect(panel.locator("[role=alert]").first()).toBeVisible();
    });

    test("main admin sections load", async ({ page }) => {
      for (const path of ["news", "matches", "players", "competitions", "polls", "comments", "media", "settings", "users", "audit"]) {
        const res = await page.goto(`/admin/${path}`);
        expect(res?.status(), path).toBe(200);
        await expect(page.locator("main h1")).toBeVisible();
      }
    });
  });
});
