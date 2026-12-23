# Slack通知と、データの初期化

## Slack通知

人に引き継いだ問い合わせを登録すると、Slackのチャンネルに通知できます（`src/lib/slack.ts`）。デモでは設定しておらず、通知はオフです。使うときは、下の手順でWebhook URLを登録し、`SLACK_NOTIFY`を`on`にしてデプロイします。

- 載せるもの：受付番号、分類、優先度、返答期限、内容の要約、管理画面の詳細ページへのリンク
- 載せないもの：名前や連絡先などの個人情報（管理画面で見る）
- オン・オフ：`wrangler.jsonc`の`SLACK_NOTIFY`（`on`か`off`。デモでは`off`）。Webhook URLのシークレットがないときは、`on`でも送らない
- 送れなかったとき：問い合わせの登録はそのまま成功させ、Workersのログにエラーを残す

### Incoming Webhookの作り方

Webhook URLはシークレットです。リポジトリやチャットに貼らず、Workersのシークレットに入れます。

1. デモ用のSlackワークスペースに、通知を受けるチャンネル（例：`#問い合わせ`）を作る
2. Slackのアプリの管理画面（https://api.slack.com/apps）で「Create New App」→「From scratch」を選び、アプリ名（例：SAMPLE SELECT SHOP通知）とワークスペースを決めて作る
3. 左のメニューの「Incoming Webhooks」で、「Activate Incoming Webhooks」をオンにする
4. 下の「Add New Webhook」を押し、1.のチャンネルを選んで許可する
5. できたWebhook URLの「Copy」を押す
6. ターミナルで、コピーしたURLをシークレットに登録する（画面にURLは出ない）

   ```sh
   pbpaste | npx wrangler secret put SLACK_WEBHOOK_URL
   ```

7. `wrangler.jsonc`の`SLACK_NOTIFY`を`on`にして、デプロイする（`npm run deploy`）

手元（`npm run dev`）でも試すときは、`.dev.vars`の`SLACK_WEBHOOK_URL`にURLを入れ、`SLACK_NOTIFY=on`にします。

## データの初期化（Cron Triggers）

毎日、日本時間の5時（UTCの20時）に、問い合わせと会話ログを消し、その日を基準にしたダミーデータに入れ替えます。

- 入口：`src/worker.ts`（OpenNextが作るWorkerに、`scheduled`の処理を足したもの）
- 中身：`src/lib/demo-reset.ts`。`npm run db:dummy:remote`と同じデータを、D1の`batch`で入れる（全部成功するか全部取り消される）
- 時刻：`wrangler.jsonc`の`triggers.crons`（UTCで書く）
- 手元で試すとき：`npx opennextjs-cloudflare build`のあと、`npx wrangler dev --test-scheduled`で動かし、`http://localhost:8787/__scheduled?cron=0+20+*+*+*`を開く（ローカルのD1が入れ替わる）
- 結果：Cloudflareの管理画面のWorkersの「ログ」で、「デモのデータを戻しました」の行を確かめる
