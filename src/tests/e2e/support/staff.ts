import { expect, type Page } from "@playwright/test";
import { DEMO_PASSWORD, DEMO_USER } from "@/lib/admin/demo-account";

// ログイン済みの状態（クッキー）を保存するファイル。test-results/はgitに入れないので、ここに置く
export const STAFF_AUTH_FILE = "test-results/.auth/staff.json";

// ログインしていない状態。test.use({ storageState: NO_LOGIN })で、保存したログイン状態を使わずに始める
export const NO_LOGIN = { cookies: [], origins: [] };

/** ログイン画面でIDとパスワードを入れて、ログインボタンを押す */
export async function submitLogin(page: Page, password = DEMO_PASSWORD) {
  await page.goto("/admin/login");
  // getByLabelは、<label>の文字で入力欄を探す。exact: trueで「ID」と完全に一致するものだけにする
  await page.getByLabel("ID", { exact: true }).fill(DEMO_USER);
  await page.getByLabel("パスワード", { exact: true }).fill(password);
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
}

/** 正しいIDとパスワードでログインし、一覧が開くまで待つ */
export async function login(page: Page) {
  await submitLogin(page);
  await expect(page).toHaveURL(/\/admin\/inquiries$/);
  await expect(page.getByText(`${DEMO_USER}でログイン中`)).toBeVisible();
}

/**
 * 詳細ページの「対応の記録」で、ステータスを選ぶ。
 * ラジオボタン本体は見えないように隠し（sr-only）、外側の<label>を押す作りなので、人と同じく<label>の文字を押す
 * （隠したラジオボタンを直接check()すると、上に重なる<label>がクリックを受けると判定されて失敗する）
 */
export async function chooseStatus(page: Page, label: string) {
  const group = page
    .getByRole("region", { name: "対応の記録" })
    .getByRole("group", { name: "ステータス" });
  await group.getByText(label, { exact: true }).click();
  await expect(
    group.getByRole("radio", { name: label, exact: true }),
  ).toBeChecked();
}

/**
 * 一覧の表から、問い合わせの詳細ページを1件開き、受付番号を返す。
 * IDは決め打ちしない（ダミーデータは作り直すと変わるため）。statusで一覧のタブを選べる
 */
export async function openFirstInquiry(page: Page, status?: string) {
  await page.goto(
    status ? `/admin/inquiries?status=${status}` : "/admin/inquiries",
  );
  // 表の中のリンクは、受付番号（Q-…）のリンクだけ
  const link = page.getByRole("table").getByRole("link").first();
  const id = (await link.textContent())?.trim() ?? "";
  expect(id).toMatch(/^Q-/);
  await link.click();
  await expect(page.getByRole("heading", { level: 1, name: id })).toBeVisible();
  return id;
}
