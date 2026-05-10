import { test, expect, ROUTES } from "./fixtures";
import { devices } from "@playwright/test";

const { viewport, userAgent, isMobile, hasTouch, deviceScaleFactor } =
  devices["iPhone 13"];

test.use({ viewport, userAgent, isMobile, hasTouch, deviceScaleFactor });

test("mobile viewport shows product listings and hamburger menu", async ({ page }) => {
  await page.goto(ROUTES.home);

  await expect(page).toHaveTitle(/.+/);
  await expect(page.viewportSize()?.width).toBe(390);

  // Product launch heading visible on mobile
  await expect(page.getByRole("heading", { name: /top products launching today/i })).toBeVisible();

  // Hamburger menu icon is visible (replaces desktop nav)
  const hamburger = page.locator("button, [role='button']").filter({ has: page.locator("svg") }).first();
  await expect(hamburger).toBeVisible();
});
