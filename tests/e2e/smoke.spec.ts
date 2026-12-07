import { expect, test } from "@playwright/test";

test.describe("Public routes & auth guards", () => {
  test("landing page renders hero and navigation links", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Start ordering" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse menus" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Help & FAQ" })).toBeVisible();
  });

  test("restaurants page lists active restaurants", async ({ page }) => {
    await page.goto("/restaurants");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("a[href^='/restaurants/']").first()).toBeVisible();
  });

  test("help page filters FAQs by search query", async ({ page }) => {
    await page.goto("/help");
    await expect(page.getByRole("heading", { name: "How can we help?" })).toBeVisible();
    const search = page.getByPlaceholder(/Search questions/i);
    await search.fill("Paystack");
    await expect(page.getByRole("button", { name: /What payment methods are accepted/i })).toBeVisible();
  });

  test("unknown routes show custom 404 page", async ({ page }) => {
    const res = await page.goto("/this-page-does-not-exist-404");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Nothing on this plate" })).toBeVisible();
  });

  for (const protectedPath of ["/home", "/profile", "/rewards", "/assistant", "/orders", "/checkout"]) {
    test(`signed-out visitor to ${protectedPath} redirects to login`, async ({ page }) => {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(protectedPath)}`));
    });
  }
});

