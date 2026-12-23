// Cloudflare Workersの入口。OpenNextが作るWorker（fetch）に、Cron Triggersの処理（scheduled）を足す。
// wrangler.jsoncのmainでこのファイルを指定している
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- 下のファイルはビルドで作られるため、型を読めないことがある
// @ts-ignore `.open-next/worker.js`は`opennextjs-cloudflare build`で作られる
import { default as handler } from "../.open-next/worker.js";
import { resetDemoData } from "@/lib/demo-reset";

export default {
  fetch: handler.fetch,

  // 毎日決まった時刻に、デモのデータを初期状態に戻す（時刻はwrangler.jsoncのtriggers.crons）。
  // awaitで待ち、失敗したらエラーのまま終わらせる（Cloudflareの管理画面で失敗として見えるように）
  async scheduled(_controller, env) {
    const { logs, inquiries } = await resetDemoData(env.DB);
    console.log(
      `デモのデータを戻しました（会話ログ${logs}件、問い合わせ${inquiries}件）`,
    );
  },
} satisfies ExportedHandler<CloudflareEnv>;
