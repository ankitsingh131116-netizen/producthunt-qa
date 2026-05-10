import { test, expect, ROUTES } from "./fixtures";

test("topic page shows subcategories and clicking one navigates away", async ({ page }) => {
  await page.goto(ROUTES.topicAI);

  // Page H1 heading shows the topic
  await expect(page.getByRole("heading", { name: "Artificial Intelligence", level: 1 })).toBeVisible();

  // Subcategory links are visible (AI Agents, LLMs, etc.)
  const subcategoryLink = page.getByRole("link", { name: /AI Agents/i }).first();
  await expect(subcategoryLink).toBeVisible();

  // Click a subcategory and verify URL changes away from the AI topic page
  const topicURL = page.url();
  await subcategoryLink.click();
  await expect(page).not.toHaveURL(topicURL);
});
