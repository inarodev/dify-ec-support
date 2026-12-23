import { defineConfig, devices } from "@playwright/test";

// E2Eテストとアクセシビリティのテストの設定。実行：npm run test:e2e
export default defineConfig({
  testDir: "./src/tests/e2e",
  // 手元のD1（問い合わせのデータ）をテストどうしで共有するので、1つずつ順に動かす
  fullyParallel: false,
  workers: 1,
  // 失敗をやり直しで隠さない
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3000",
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    // 失敗したときに、操作の記録（トレース）とスクリーンショットを残す
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // 開発サーバー（npm run dev）がすでに動いていれば、それを使う
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
  },
  projects: [
    // 管理画面に1回ログインして、ログイン状態（クッキー）をファイルに保存する。各テストはそれを読み込んで使い回す
    { name: "setup", testMatch: /.*\.setup\.ts/ },
    {
      name: "desktop",
      testMatch: /.*\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
    },
    // スマホの幅（390px）。ショップのページのテスト（shop〜.spec.ts）だけ動かす
    {
      name: "mobile",
      testMatch: /shop.*\.spec\.ts/,
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } },
    },
  ],
});
