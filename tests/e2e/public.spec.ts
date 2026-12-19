import { expect, test } from "@playwright/test";

test.describe("public site", () => {
  test("home renders in Arabic RTL with working navigation", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("main")).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Main" });
    const links = nav.locator("a");
    expect(await links.count()).toBeGreaterThan(3);
    // Every main navigation link leads to a page that loads.
    for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) {
      const res = await page.request.get(href);
      expect(res.status(), href).toBe(200);
    }
    expect(errors).toEqual([]);
  });

  test("language switch keeps the page and flips direction", async ({ page }) => {
    await page.goto("/ar/news");
    await page.locator('header a[hreflang="en"]').click();
    await expect(page).toHaveURL(/\/en\/news$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("mobile menu opens, navigates and closes", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/en");
    await page.getByRole("button", { name: /menu/i }).click();
    const drawer = page.locator("#mobile-nav");
    await expect(drawer).toBeVisible();
    await drawer.getByRole("link", { name: "Matches" }).click();
    await expect(page).toHaveURL(/\/en\/matches/);
    await expect(drawer).toBeHidden();
  });

  test("unknown pages return a real 404", async ({ page }) => {
    const res = await page.goto("/en/this-page-does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("link", { name: /home/i }).first()).toBeVisible();
  });

  test("SEO endpoints are served", async ({ request }) => {
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");
    const robots = await request.get("/robots.txt");
    expect(await robots.text()).toContain("Disallow: /admin");
    const feed = await request.get("/feed.xml");
    expect(feed.headers()["content-type"]).toContain("xml");
  });

  test("news article has structured data and metadata", async ({ page }) => {
    await page.goto("/en/news");
    const href = await page.locator('main a[href^="/en/news/"]').first().getAttribute("href");
    await page.goto(href!);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(ld.some((s) => s.includes("NewsArticle"))).toBe(true);
  });
});
