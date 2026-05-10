import { test, expect, ROUTES } from "./fixtures";

test("clicking header nav links navigates between sections", async ({ page }) => {
  await page.goto(ROUTES.home);
  await expect(page).toHaveTitle(/.+/);

  // Store homepage URL
  const homeURL = page.url();

  // Click "Forums" link in the header navigation
  const forumsLink = page.getByRole("link", { name: /forums/i });
  await expect(forumsLink).toBeVisible();
  await forumsLink.click();

  // Verify we navigated to discussions/forums
  await expect(page).toHaveURL(/discussions|forums/);
  await expect(page.url()).not.toBe(homeURL);
  await expect(page.getByRole("link").first()).toBeVisible();
});
