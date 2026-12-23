import { expect, test } from "@playwright/test";
import { findA11yViolations } from "@/tests/e2e/support/axe";
import {
  chooseStatus,
  NO_LOGIN,
  openFirstInquiry,
  STAFF_AUTH_FILE,
  submitLogin,
} from "@/tests/e2e/support/staff";

// 管理画面のアクセシビリティ（axe、WCAG 2のA・AA）。違反がないことを期待する
test.use({ storageState: STAFF_AUTH_FILE });

test.describe("ログイン画面", () => {
  test.use({ storageState: NO_LOGIN });

  test("ログイン画面に違反がない", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(
      page.getByRole("heading", { level: 1, name: "スタッフ画面にログイン" }),
    ).toBeVisible();
    expect(await findA11yViolations(page)).toEqual([]);
  });

  test("ログインのエラーを出した状態でも違反がない", async ({ page }) => {
    await submitLogin(page, "wrong-password");
    await expect(
      page.getByRole("alert").filter({ hasText: "IDかパスワードが違います" }),
    ).toBeVisible();
    expect(await findA11yViolations(page)).toEqual([]);
  });
});

test("問い合わせの一覧に違反がない", async ({ page }) => {
  // 行の数が多い「すべて」で調べる
  await page.goto("/admin/inquiries?status=all");
  await expect(page.getByRole("table")).toBeVisible();
  expect(await findA11yViolations(page)).toEqual([]);
});

test("問い合わせの詳細に違反がない（保留の理由の選択を出した状態も）", async ({
  page,
}) => {
  // 対応済みの1件で調べる（保留を選ぶ前の状態から始めるため）
  await openFirstInquiry(page, "done");
  expect(await findA11yViolations(page)).toEqual([]);

  // 保留を選ぶと出る、理由の選択も調べる（保存はしない）
  await chooseStatus(page, "保留");
  await expect(page.getByLabel("保留の理由")).toBeVisible();
  expect(await findA11yViolations(page)).toEqual([]);
});

test("ダッシュボードに違反がない（「表で見る」を開いた状態）", async ({
  page,
}) => {
  await page.goto("/admin/dashboard");
  await expect(
    page.getByRole("heading", { level: 1, name: "ダッシュボード" }),
  ).toBeVisible();
  // グラフ（Recharts）が描かれ終わってから調べる
  await expect(page.locator("svg.recharts-surface")).toHaveCount(3);
  await expect
    .poll(() => page.locator(".recharts-bar-rectangle").count())
    .toBeGreaterThan(0);
  // 表も調べるため、3つの「表で見る」をすべて開く
  for (const summary of await page.getByText("表で見る").all())
    await summary.click();
  await expect(page.getByRole("table")).toHaveCount(3);

  expect(await findA11yViolations(page)).toEqual([]);
});
