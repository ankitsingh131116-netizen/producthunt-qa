import { test, expect, ROUTES } from "./fixtures";

test("product page shows details and upvote triggers auth prompt", async ({ page }) => {
  await page.goto(ROUTES.product);

  // Product content is visible
  await expect(page).toHaveTitle(/ChatGPT/i);
  await expect(page.locator("body")).toContainText(/ChatGPT/i);

  // Upvote button exists on the page
  const upvoteButton = page.getByRole("button", { name: /upvote/i }).first();
  await expect(upvoteButton).toBeVisible();

  // Click upvote -- should prompt login since we're not authenticated
  await upvoteButton.click();
  const authPrompt = page.locator("text=/sign up|log in|sign in/i").first();
  await expect(authPrompt).toBeVisible();
});
