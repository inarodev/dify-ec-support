import { expect, test } from "@playwright/test";
import { findA11yViolations } from "@/tests/e2e/support/axe";
import { waitForDifyBubble } from "@/tests/e2e/support/dify";

// ショップのページのアクセシビリティ（axe、WCAG 2のA・AA）。PCの幅とスマホの幅の両方で動く

test("ショップのページに、アクセシビリティの違反がない", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "サンプルショップです" }),
  ).toBeVisible();
  // Difyのバブルが出てから調べる（ページの要素がそろった状態にする。バブル自体は対象外）
  await waitForDifyBubble(page);
  await page.evaluate(() => document.fonts.ready);

  expect(await findA11yViolations(page)).toEqual([]);
});
