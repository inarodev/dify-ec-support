import { test as setup } from "@playwright/test";
import { login, STAFF_AUTH_FILE } from "@/tests/e2e/support/staff";

// 管理画面のテストの前に1回だけ動く（playwright.config.tsのsetupプロジェクト）。
// ログインしたクッキーをファイルに保存し、各テストはtest.use({ storageState })で読み込む。
// テストごとにログイン画面を操作しなくて済む
setup("管理画面にログインして、ログイン状態を保存する", async ({ page }) => {
  await login(page);
  await page.context().storageState({ path: STAFF_AUTH_FILE });
});
