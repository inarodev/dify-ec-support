// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- 下のファイルはビルドで作られるため、型を読めないことがある
// @ts-ignore `opennextjs-cloudflare build`で作られ、src/の外にあるので@/では書けない
import { default as handler } from "../.open-next/worker.js";
import { resetDemoData } from "@/lib/demo-reset";

export default {
  fetch: handler.fetch,

  async scheduled(_controller, env) {
    // awaitで待つのは、失敗したときに、Cloudflareの管理画面で失敗として見えるようにするため
    const { logs, inquiries } = await resetDemoData(env.DB);
    console.log(
      `デモのデータを戻しました（会話ログ${logs}件、問い合わせ${inquiries}件）`,
    );
  },
} satisfies ExportedHandler<CloudflareEnv>;
