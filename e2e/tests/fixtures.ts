import { test as base, expect } from "@playwright/test";

export const ROUTES = {
  home: "/",
  product: "/posts/chatgpt",
  topicAI: "/topics/artificial-intelligence",
  search: "/search?q=productivity",
  discussions: "/discussions",
} as const;

/**
 * Custom test fixture that establishes a Cloudflare session before each test.
 * Navigates to a subpage that reliably loads, giving the browser context
 * valid Cloudflare clearance cookies for subsequent navigations.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.goto("/topics/artificial-intelligence");
    await expect(page.locator("body")).toContainText(/artificial intelligence|AI/i);
    await use(page);
  },
});

export { expect };
