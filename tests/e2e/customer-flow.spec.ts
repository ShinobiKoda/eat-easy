import { expect, test } from "@playwright/test";

const email = process.env.E2E_TEST_EMAIL;
const password = process.env.E2E_TEST_PASSWORD;

test.describe("Authenticated customer flow", () => {
  test.skip(!email || !password, "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run authenticated customer flow");

  test("login -> browse restaurant -> add to cart -> checkout quote -> profile/rewards/assistant", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password!);
    await page.getByRole("button", { name: /Log in/i }).click();

    await expect(page).toHaveURL(/\/home/);
    await expect(page.getByRole("heading", { name: /^Hi / })).toBeVisible();

    await page.goto("/restaurants");
    await page.locator("a[href^='/restaurants/']").first().click();
    await expect(page).toHaveURL(/\/restaurants\/[^/]+$/);

    // Open the first dish detail page and add to cart.
    await page.locator("ul a[href^='/restaurants/']").first().click();
    await expect(page).toHaveURL(/\/restaurants\/[^/]+\/[^/]+$/);
    await page.getByRole("button", { name: /Add to cart/i }).click();

    await page.goto("/checkout");
    await expect(page.getByRole("heading", { name: "Checkout" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Pay ₦|Place free order/ })).toBeVisible();

    await page.goto("/profile");
    await expect(page.getByRole("heading", { name: "Your profile" })).toBeVisible();

    await page.goto("/rewards");
    await expect(page.getByRole("heading", { name: "Rewards" })).toBeVisible();

    await page.goto("/assistant");
    await expect(page.getByRole("heading", { name: "Smart Assistant" })).toBeVisible();
  });
});

