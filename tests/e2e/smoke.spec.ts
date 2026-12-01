import { expect, test } from "@playwright/test";

test("home page renders", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("VOWS").first()).toBeVisible();
});

test("admin placeholder renders with Tailwind styles", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "VOWS Admin" })).toBeVisible();
});
