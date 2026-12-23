import { expect, test } from "@playwright/test";
import { findA11yViolations } from "@/tests/e2e/support/axe";
import { waitForDifyBubble } from "@/tests/e2e/support/dify";

test("ショップのページに、アクセシビリティの違反がない", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "サンプルショップです" }),
  ).toBeVisible();
  await waitForDifyBubble(page);
  await page.evaluate(() => document.fonts.ready);

  expect(await findA11yViolations(page)).toEqual([]);
});
