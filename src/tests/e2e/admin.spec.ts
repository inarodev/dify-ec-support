import { expect, type Page, test } from "@playwright/test";
import { DEMO_USER } from "@/lib/demo-account";
import { STATUSES } from "@/lib/inquiry-status";
import {
  chooseStatus,
  login,
  NO_LOGIN,
  openFirstInquiry,
  STAFF_AUTH_FILE,
  submitLogin,
} from "@/tests/e2e/support/staff";

test.use({ storageState: STAFF_AUTH_FILE });

const STATUS_LABELS = Object.values(STATUSES);

test.describe("ログイン", () => {
  // このグループだけは、ログインしていない状態から始める
  test.use({ storageState: NO_LOGIN });

  test("ログインしていないと、一覧・詳細・ダッシュボードはログイン画面に移る", async ({
    page,
  }) => {
    for (const path of [
      "/admin",
      "/admin/inquiries",
      "/admin/inquiries/Q-000000-000",
      "/admin/dashboard",
    ]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login$/);
      await expect(
        page.getByRole("heading", { level: 1, name: "スタッフ画面にログイン" }),
      ).toBeVisible();
    }
  });

  test("パスワードが違うと、エラーを出してログインしない", async ({ page }) => {
    await submitLogin(page, "wrong-password");
    // getByRole("alert")だけだと、Next.jsがページ遷移の読み上げ用に置く要素も当たるので、文字で絞る
    await expect(
      page.getByRole("alert").filter({ hasText: "IDかパスワードが違います" }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/login$/);
    // 入れたIDは残り、パスワードだけ入れ直せばよい
    await expect(page.getByLabel("ID", { exact: true })).toHaveValue(DEMO_USER);

    // ログインできていないので、一覧を開くとログイン画面に戻る
    await page.goto("/admin/inquiries");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("正しいIDとパスワードでログインできる", async ({ page }) => {
    await login(page);
    await expect(
      page.getByRole("heading", { level: 1, name: "問い合わせ" }),
    ).toBeVisible();
  });
});

test("ログアウトすると、ログイン画面に移り、管理画面を開けなくなる", async ({
  page,
}) => {
  await page.goto("/admin/inquiries");
  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);

  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test.describe("問い合わせの一覧", () => {
  /** 絞り込みのタブ。タブの文字は「保留3」のように名前と件数なので、名前で始まるものを探す */
  const tab = (page: Page, label: string) =>
    page
      .getByRole("navigation", { name: "ステータスで絞り込む" })
      .getByRole("link", { name: new RegExp(`^${label}`) });

  /** タブに出ている件数 */
  async function countOf(page: Page, label: string) {
    return Number(await tab(page, label).locator("span").textContent());
  }

  // 表の行のうち、見出しの行（columnheader）を除いた、データの行（cell）だけ
  const dataRows = (page: Page) =>
    page.getByRole("row").filter({ has: page.getByRole("cell") });

  test("最初は「対応が必要」が選ばれ、タブの件数が合っている", async ({
    page,
  }) => {
    await page.goto("/admin/inquiries");
    await expect(
      page.getByRole("heading", { level: 1, name: "問い合わせ" }),
    ).toBeVisible();
    await expect(tab(page, "対応が必要")).toHaveAttribute(
      "aria-current",
      "page",
    );

    // 件数そのものは、ほかのテストがデータを足すと変わるので決め打ちしない。同じ画面の中で数が合うかを見る
    const [open, inProgress, onHold, done, all, active] = await Promise.all(
      [...STATUS_LABELS, "すべて", "対応が必要"].map((label) =>
        countOf(page, label),
      ),
    );
    expect(all).toBe(open + inProgress + onHold + done);
    expect(active).toBe(all - done);
  });

  test("ステータスのタブで絞り込める", async ({ page }) => {
    await page.goto("/admin/inquiries");
    for (const label of STATUS_LABELS) {
      await tab(page, label).click();
      // 押したタブが「今のページ」（aria-current）になるまで待つ。これで表も切り替わっている
      await expect(tab(page, label)).toHaveAttribute("aria-current", "page");
      await expect(page).toHaveURL(/\/admin\/inquiries\?status=\w+$/);

      const count = await countOf(page, label);
      if (count === 0) {
        await expect(
          page.getByText("該当する問い合わせはありません。"),
        ).toBeVisible();
        continue;
      }
      await expect(dataRows(page)).toHaveCount(count);
      // ステータスは表のいちばん右の列。どの行も、選んだステータスになっている
      const statuses = await dataRows(page)
        .locator("td:last-child")
        .allTextContents();
      expect(new Set(statuses)).toEqual(new Set([label]));
    }
  });
});

test.describe("問い合わせの詳細", () => {
  // 「対応の記録」のフォームがある枠。aria-labelledbyの付いた<section>はrole="region"
  const recordForm = (page: Page) =>
    page.getByRole("region", { name: "対応の記録" });
  const statusRadio = (page: Page, label: string) =>
    recordForm(page)
      .getByRole("radiogroup", { name: "ステータス" })
      .getByRole("radio", { name: label, exact: true });

  test("ステータスとメモを保存すると、再読み込みしても残る", async ({
    page,
  }) => {
    // 対応済みの問い合わせを1件選ぶ（API結合テストが足す問い合わせは未対応なので、重ならない）
    const id = await openFirstInquiry(page, "done");
    // 書き換えた問い合わせのIDを、レポート（playwright-report）に残す
    test
      .info()
      .annotations.push({ type: "書き換えた問い合わせ", description: id });
    const form = recordForm(page);
    const memo = form.getByLabel("対応メモ");
    const saveButton = form.getByRole("button", { name: "対応の記録を保存" });
    await expect(statusRadio(page, "対応済み")).toBeChecked();
    // 最後に元へ戻すため、元のメモを控えておく
    const originalMemo = await memo.inputValue();

    const newMemo = `E2Eテストで保存したメモ（${new Date().toISOString()}）`;
    await chooseStatus(page, "対応中");
    await memo.fill(newMemo);
    await saveButton.click();
    await expect(form.getByRole("status")).toHaveText("保存しました");

    await page.reload();
    await expect(statusRadio(page, "対応中")).toBeChecked();
    await expect(memo).toHaveValue(newMemo);
    // 見出しの横のステータスの表示も変わっている（この表示にはroleがないので、見出しのすぐ後ろの要素をCSSで探す）
    await expect(page.locator("h1 + span")).toHaveText("対応中");
    // 一覧の「対応中」のタブにも出る
    await page.goto("/admin/inquiries?status=in_progress");
    await expect(
      page.getByRole("table").getByRole("link", { name: id, exact: true }),
    ).toBeVisible();
    await page.goto(`/admin/inquiries/${id}`);

    // 元のステータスとメモに戻す
    await chooseStatus(page, "対応済み");
    await memo.fill(originalMemo);
    await saveButton.click();
    await expect(form.getByRole("status")).toHaveText("保存しました");
    await page.reload();
    await expect(statusRadio(page, "対応済み")).toBeChecked();
    await expect(memo).toHaveValue(originalMemo);
  });

  test("保留にして理由を選ばないと、入力エラーになり保存しない", async ({
    page,
  }) => {
    await openFirstInquiry(page, "done");
    const form = recordForm(page);

    await chooseStatus(page, "保留");
    // 保留を選ぶと、理由の選択が出る。「選んでください」のまま保存する
    await expect(form.getByLabel("保留の理由")).toHaveValue("");
    await form.getByRole("button", { name: "対応の記録を保存" }).click();
    // エラーは入力欄のすぐ下に出て、読み上げでも入力欄と結び付いている
    await expect(form.getByLabel("保留の理由")).toHaveAccessibleDescription(
      "保留にするときは、保留の理由を選んでください。",
    );

    // 理由が「その他」なら、メモも必要
    await form.getByLabel("保留の理由").selectOption({ label: "その他" });
    await form.getByRole("button", { name: "対応の記録を保存" }).click();
    await expect(form.getByLabel("理由のメモ")).toHaveAccessibleDescription(
      "保留の理由が「その他」のときは、理由のメモを書いてください。",
    );
    await expect(statusRadio(page, "保留")).toBeChecked();

    // 保存されていないので、再読み込みすると元の「対応済み」のまま
    await page.reload();
    await expect(statusRadio(page, "対応済み")).toBeChecked();
  });
});

test("知らない絞り込みや受付番号では、見つからないことを伝える", async ({
  page,
}) => {
  for (const path of [
    "/admin/inquiries?status=unknown",
    "/admin/inquiries/Q-000000-000",
    "/admin/inquiries/unknown",
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { level: 1, name: "ページが見つかりません" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "問い合わせの一覧へ" }),
    ).toBeVisible();
  }
});

test("ログインの期限が切れていたら、書いたメモを残したまま知らせる", async ({
  page,
}) => {
  await openFirstInquiry(page, "done");
  const form = page.getByRole("region", { name: "対応の記録" });
  await form.getByLabel("対応メモ").fill("書きかけのメモ");
  await page.context().clearCookies();
  await form.getByRole("button", { name: "対応の記録を保存" }).click();
  await expect(form.getByRole("status")).toContainText(
    "ログインの期限が切れました",
  );
  await expect(form.getByLabel("対応メモ")).toHaveValue("書きかけのメモ");
});

test("ダッシュボードに、割合とグラフ3つと表が出る", async ({ page }) => {
  await page.goto("/admin/dashboard");
  await expect(
    page.getByRole("heading", { level: 1, name: "ダッシュボード" }),
  ).toBeVisible();
  // いちばん上の「ボットだけで解決できた割合」に、〇〇%の数字が出る
  await expect(
    page
      .getByRole("region", { name: "ボットだけで解決できた割合" })
      .getByText(/^\d+%$/),
  ).toBeVisible();

  for (const title of ["日別の件数", "時間帯別の件数", "分類別の件数"]) {
    // 見出しを含む<section>を、グラフの枠として探す（枠にはroleがないので、CSSの要素名＋hasで絞る）
    const panel = page
      .locator("section")
      .filter({ has: page.getByRole("heading", { level: 2, name: title }) });
    // グラフはRechartsがSVGで描く。棒（.recharts-bar-rectangle）が描かれるまで待つ
    await expect(panel.locator("svg.recharts-surface")).toBeVisible();
    await expect
      .poll(() => panel.locator(".recharts-bar-rectangle").count())
      .toBeGreaterThan(0);

    // 「表で見る」を開くと、同じ数字の表が出る
    const table = panel.getByRole("table");
    await expect(table).toBeHidden();
    await panel.getByText("表で見る").click();
    await expect(table).toBeVisible();
    await expect(
      table.getByRole("columnheader", { name: "ボットで解決" }),
    ).toBeVisible();
    expect(
      await table
        .getByRole("row")
        .filter({ has: page.getByRole("cell") })
        .count(),
    ).toBeGreaterThan(0);
  }
});
