import { expect, test } from "@playwright/test";
import { findA11yViolations } from "./support/axe";

// ショップのページのアクセシビリティ（axe、WCAG 2のA・AA）。PCの幅とスマホの幅の両方で動く

test("ショップのページに、アクセシビリティの違反がない", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "サンプルショップです" })).toBeVisible();
  // Difyのバブルが出てから調べる（ページの要素がそろった状態にする。バブル自体は対象外）
  await expect(page.locator("#dify-chatbot-bubble-button")).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready);

  expect(await findA11yViolations(page)).toEqual([]);
});
