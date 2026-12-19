import { expect, test } from "@playwright/test";

test.describe("fan interaction", () => {
  test("contact form validates and saves a message", async ({ page }) => {
    await page.goto("/en/contact");
    const form = page.locator("main form").filter({ has: page.locator("#c-message") });
    await form.locator("button[type=submit]").click();
    await expect(form.locator("[role=alert]").first()).toBeVisible();
    await page.fill("#c-name", "E2E Tester");
    await page.fill("#c-email", "e2e@example.com");
    await page.fill("#c-subject", "Automated test");
    await page.fill("#c-message", "This message was sent by the end-to-end test suite.");
    await form.locator("button[type=submit]").click();
    await expect(form.locator("[role=status]")).toContainText("Your message has been sent");
  });

  test("a visitor can vote only once per poll", async ({ browser }) => {
    const vote = async () => {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await page.goto("/en");
      const poll = page.locator("[data-poll]").first();
      await poll.scrollIntoViewIfNeeded();
      await poll.locator("input[type=radio]").first().check();
      await poll.getByRole("button", { name: /vote/i }).click();
      const text = await poll.locator("[role=status]").innerText();
      await ctx.close();
      return text;
    };
    // The first vote may already exist from an earlier run; the second must always be refused,
    // even from a fresh browser with empty storage.
    expect(await vote()).toMatch(/Thanks for voting|already voted/);
    expect(await vote()).toContain("already voted");
  });
});
