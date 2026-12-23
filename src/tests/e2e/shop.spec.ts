import { expect, type Page, test } from "@playwright/test";
import { waitForDifyBubble } from "@/tests/e2e/support/dify";

// LLMの無料枠を使わないよう、チャットにメッセージは送らず、窓を開くところまでにする

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

const chatWindowOf = (page: Page) =>
  page.locator("#dify-chatbot-bubble-window");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("見出しと商品20点が表示される", async ({ page }) => {
  await expect(
    page.getByRole("heading", { level: 1, name: "サンプルショップです" }),
  ).toBeVisible();

  const items = page.getByRole("region", { name: /商品一覧/ });
  await expect(items.getByRole("heading", { level: 2 })).toContainText("20点");
  // 商品の中にも色のリストがあるので、直下の項目だけ数える
  await expect(
    items.getByRole("list").first().locator(":scope > li"),
  ).toHaveCount(20);
});

test("横にはみ出さない", async ({ page }) => {
  await waitForDifyBubble(page);
  // 文字の幅で折り返しが変わるので、フォントの読み込みを待つ
  await page.evaluate(() => document.fonts.ready);
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});

test("管理画面へのリンクがない", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('a[href*="/admin"]')).toHaveCount(0);
});

test("Difyのチャットのバブルが出る", async ({ page }) => {
  await waitForDifyBubble(page);
  await expect(chatWindowOf(page)).toBeHidden();
});

test("Difyのチャットの窓（iframe）は1つだけ作られる", async ({ page }) => {
  await waitForDifyBubble(page);
  // Difyのスクリプトが2回動くと、窓があとから増えることがある。通信が落ち着くまで待ってから数える
  await page.waitForLoadState("networkidle");
  await expect(page.locator("#dify-chatbot-bubble-button")).toHaveCount(1);
  await expect(page.locator("#dify-chatbot-bubble-window")).toHaveCount(1);
});

test("「チャットを開く」を押すと、チャットの窓が開く", async ({ page }) => {
  await waitForDifyBubble(page);
  await page.getByRole("button", { name: "チャットを開く" }).click();
  await expect(chatWindowOf(page)).toBeVisible();
});

test("質問の例を押すと、質問をコピーしてチャットの窓を開き、案内を出す", async ({
  page,
}) => {
  await waitForDifyBubble(page);
  const guide = page.getByRole("complementary", {
    name: "サイズと在庫は、チャットで相談できます",
  });
  const chatWindow = chatWindowOf(page);

  await guide.getByRole("button", { name: "送料はいくらですか？" }).click();
  await expect(chatWindow).toBeVisible();
  // 「チャットを開く」のボタンにも、空の知らせの欄がある
  await expect(guide.getByRole("status").filter({ hasText: /./ })).toHaveText(
    "質問をコピーしました。チャットの入力欄に貼り付けて送ってください。",
  );
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "送料はいくらですか？",
  );

  // 窓が開いたまま別の例を押しても、窓は閉じない（バブルのボタンをもう一度押すと閉じてしまうため、押さない作り）。
  // 開いた窓がボタンに重なってクリックできないことがあるので、キーボード（Enter）で押す
  await guide
    .getByRole("button", { name: "今注文したら、いつ届きますか？" })
    .press("Enter");
  // コピーは非同期で終わるので、クリップボードの中身が変わるまで繰り返し確かめる（expect.poll）
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("今注文したら、いつ届きますか？");
  await expect(chatWindow).toBeVisible();
});

test("キーボードで、最初に「本文へ移動」を使える", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "キーボードを使わない");
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "本文へ移動" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();
});

test("ないURLでは、404のページとトップへのリンクを出す", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { level: 1, name: "ページが見つかりません" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "トップへ戻る" }).click();
  await expect(page).toHaveURL(/\/$/);
});
