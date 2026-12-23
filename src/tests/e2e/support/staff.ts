import { expect, type Page } from "@playwright/test";
import { DEMO_PASSWORD, DEMO_USER } from "@/lib/demo-account";

export const STAFF_AUTH_FILE = "test-results/.auth/staff.json";

export const NO_LOGIN = { cookies: [], origins: [] };

export async function submitLogin(page: Page, password = DEMO_PASSWORD) {
  await page.goto("/admin/login");
  await page.getByLabel("ID", { exact: true }).fill(DEMO_USER);
  await page.getByLabel("パスワード", { exact: true }).fill(password);
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
}

export async function login(page: Page) {
  await submitLogin(page);
  await expect(page).toHaveURL(/\/admin\/inquiries$/);
  await expect(page.getByText(`${DEMO_USER}でログイン中`)).toBeVisible();
}

/** ラジオボタンは見えないように隠してあるので、人と同じくラベルを押す */
export async function chooseStatus(page: Page, label: string) {
  const group = page
    .getByRole("region", { name: "対応の記録" })
    .getByRole("radiogroup", { name: "ステータス" });
  await group.getByText(label, { exact: true }).click();
  await expect(
    group.getByRole("radio", { name: label, exact: true }),
  ).toBeChecked();
}

/** 受付番号はダミーデータを作り直すと変わるので、一覧の先頭を開いて受付番号を返す */
export async function openFirstInquiry(page: Page, status?: string) {
  await page.goto(
    status ? `/admin/inquiries?status=${status}` : "/admin/inquiries",
  );
  const link = page.getByRole("table").getByRole("link").first();
  const id = (await link.textContent())?.trim() ?? "";
  expect(id).toMatch(/^Q-/);
  await link.click();
  await expect(page.getByRole("heading", { level: 1, name: id })).toBeVisible();
  return id;
}
