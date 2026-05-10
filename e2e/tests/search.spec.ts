import { test, expect, ROUTES } from "./fixtures";

test("search loads results and clicking a result navigates to it", async ({ page }) => {
  await page.goto(ROUTES.search);
  await expect(page).toHaveTitle(/.+/);

  // Search results are displayed with product links
  const firstResult = page.locator("a[href*='/products/']").first();
  await expect(firstResult).toBeVisible();

  // Click the first product result
  await firstResult.click();

  // Verify we navigated to a product page
  await expect(page).toHaveURL(/\/products\//);
});
