import { test, expect, ROUTES } from "./fixtures";

test("homepage loads with all major sections visible", async ({ page }) => {
  await page.goto(ROUTES.home);
  await expect(page).toHaveTitle(/.+/);

  // Header: navigation links (use data-test attributes to avoid ambiguity)
  await expect(page.locator('[data-test="header-nav-link-launches"]')).toBeVisible();
  await expect(page.getByRole("link", { name: /forums/i }).first()).toBeVisible();

  // Product launch sections: today, yesterday, last week, last month
  await expect(page.getByRole("heading", { name: /top products launching today/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /yesterday.s top products/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /last week.s top products/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /last month.s top products/i })).toBeVisible();

  // Trending forum threads sidebar
  await expect(page.getByRole("link", { name: /trending forum threads/i })).toBeVisible();

  // Footer
  await expect(page.getByRole("link", { name: "About" })).toBeVisible();
  await expect(page.getByRole("link", { name: "FAQ" })).toBeVisible();
});
