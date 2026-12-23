import { test as setup } from "@playwright/test";
import { login, STAFF_AUTH_FILE } from "@/tests/e2e/support/staff";

// テストごとにログイン画面を操作しなくて済むように、クッキーをファイルに保存する
setup("管理画面にログインして、ログイン状態を保存する", async ({ page }) => {
  await login(page);
  await page.context().storageState({ path: STAFF_AUTH_FILE });
});
