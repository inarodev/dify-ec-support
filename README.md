# SAMPLE SELECT SHOPの問い合わせボット

架空のアパレルセレクトショップ「SAMPLE SELECT SHOP」の問い合わせ対応を、Difyのチャットボットで自動化するポートフォリオ用のデモです。

## デモ

| 画面 | URL |
| --- | --- |
| ショップのページ（右下にチャット） | https://dify-ec-support.inaro.workers.dev |
| 管理画面 | https://dify-ec-support.inaro.workers.dev/admin |

- 管理画面のデモ用のIDとパスワードは、ログイン画面に表示しています。
- 名前や連絡先は、ダミー（例：山田花子、注文番号A-0001、hanako@example.com）で試してください。入力した内容は、管理画面でほかの閲覧者にも見えます。
- 問い合わせと会話ログは、毎日5時（日本時間）にダミーデータに戻ります。
- AIのモデルは無料枠で動かしているため、アクセスが集中すると応答しないことがあります。

### 試し方

1. ショップのページの「質問の例」を押すと、質問がコピーされてチャットが開きます。貼り付けて送ってください。
2. 「Mを頼んだのにLが届きました」のように人の対応が必要な質問では、名前・注文番号・連絡方法を聞かれます。答えると、受付番号と返答の目安が出ます。
3. 管理画面の問い合わせ一覧に、その受付番号が増えています。詳細では、ステータスや対応メモを変えられます。
4. ダッシュボードでは、ボットだけで解決できた割合と、日別・時間帯別・分類別の件数を見られます。

## できること

- Difyのチャットボットが、24時間問い合わせを受け付けて分類し、分類ごとに動きを変える
  - 送料・支払い・返品のルールや、商品のサイズ感・素材・お手入れは、ナレッジ（RAG）をもとにその場で答える
  - 「今注文したらいつ届く？」には、今の日時と営業日・休業日から、発送日と届く日の目安を計算して答える
  - 在庫は在庫APIで調べ、システム上の在庫数を伝えたうえで、スタッフの確認を受け付ける
- キャンセルや誤配送など人の対応が必要な問い合わせは、名前・注文番号・連絡方法などを聞き取り、管理画面に引き継ぐ。Slackにも通知できる（デモでは設定していない）
- スタッフは管理画面で、返答期限が近い順に対応する。ダッシュボードでは、ボットだけで解決できた割合などをグラフで見る

## 作った背景

EC担当だったころ、メールや電話の問い合わせ対応に時間を取られ、ほかの業務が圧迫されていました。一次対応をAIに任せれば、人はほかの業務に時間を使えると考えて作りました。

## 構成

```mermaid
flowchart LR
  customer["お客さん<br/>24時間問い合わせ"] --> demo["デモページ<br/>Next.js・noindex<br/>チャットを埋め込み"]
  demo -- 埋め込み --> dify["Difyチャットフロー<br/>分類・RAG・聞き取り<br/>Gemini Flash-Lite"]
  dify -- HTTPリクエスト --> api["Next.js API<br/>Cloudflare Workers<br/>在庫・問い合わせ・会話ログ"]
  api -. 通知できる .-> slack["Slack<br/>デモでは未設定"]
  api -- 保存 --> d1[("Cloudflare D1<br/>問い合わせ・会話ログ<br/>商品・在庫")]
  slack -. 通知を確認 .-> staff["スタッフ<br/>営業時間内に対応"]
  staff --> admin["管理画面<br/>一覧・ステータス・グラフ"]
  admin -- 読み書き --> d1
```

| 要素 | 使うもの |
| --- | --- |
| ボット | Dify（チャットフロー） |
| LLM | Gemini 3.5 Flash-Lite（回答）、Gemini 3.1 Flash-Lite（分類・抽出）。どちらも無料枠 |
| 画面・API | Next.js（App Router、TypeScript）、Tailwind CSS、shadcn/ui（スタッフ画面の部品）、Recharts（ダッシュボードのグラフ） |
| デプロイ | Cloudflare Workers |
| DB | Cloudflare D1 |
| 通知 | Slack（Incoming Webhook）。デモでは設定していない |

AIのモデルは無料枠のものを使っているため、混雑時はエラーが起きたり、口調の指示が守られなかったりすることがあります。分類と抽出もLLMノードで作り、失敗したら再試行し、それでもだめなら「混み合っています」と返します。

詳しくは[仕様書](docs/specification.md)を見てください。

## Difyのチャットフローの作り方

チャットフローは、Difyの画面で組み立てず、コードから作ったDSL（YAML）を読み込んでいます。プロンプトとコードノードをGitで管理し、テストできるようにするためです。

1. プロンプト（`dify/prompts/`）とコードノード（`dify/code/`）を書き、`npm test`でコードノードとDSLの形を確かめる
2. `npm run build:dify`で、`dify/inquiry-bot.yml`を作る
3. Difyの「DSLファイルをインポート」で読み込み、APIのシークレットを設定して公開する（手順は[Difyの設定手順](docs/dify-setup.md)）

ナレッジの商品データ（`knowledge/products.md`）とD1の商品・在庫も、`src/data/products.json`から作っています。チャットフローの流れは[チャットフローの設計](docs/chatflow-design.md)にまとめています。

## ファイル構成

| パス | 内容 |
| --- | --- |
| `src/app/` | ルーティング。ショップのページ、管理画面（`admin/`）、Difyから呼ぶAPI（`api/`） |
| `src/components/` | 画面の部品。ボタンや入力欄は`ui/`、ヘッダーなどの枠は`layout/`、ほかは機能ごと。商品の写真の代わりに、服の形をSVGで描く（`home/garment.tsx`） |
| `src/actions/`・`src/queries/`・`src/schemas/` | Server Actions、D1からのデータの取得、Zodでの入力チェック |
| `src/lib/` | 営業日の計算、商品の探し方、分類、ダッシュボードの集計、ダミーデータの生成、Slack通知などの共通の処理 |
| `src/dify/` | プロンプトとコードノードから、DSLを組み立てる |
| `src/data/products.json` | 商品データの元（4ブランド・20点）。価格・サイズ表・在庫数などをここで管理する |
| `src/data/holidays.json` | EC窓口と発送の休業日（祝日・年末年始） |
| `src/scripts/` | 商品データの生成、ダミーデータの投入、デプロイ後の動作確認 |
| `src/tests/` | APIの結合テストとE2Eテスト（ユニットのテストは、対象のファイルの隣） |
| `src/worker.ts` | Workersの入口。OpenNextが作るWorkerに、毎日データを初期化する処理（Cron Triggers）を足す |
| `dify/inquiry-bot.yml` | Difyのチャットフロー（DSL）。Difyに読み込む（`npm run build:dify`で生成） |
| `dify/prompts/` | チャットフローの各ノードのプロンプト |
| `dify/code/` | チャットフローのコードノード（DifyではJavaScriptしか動かせない） |
| `knowledge/rules.md` | ショップのルール。Difyのナレッジに登録する |
| `knowledge/products.md` | 商品データ。Difyのナレッジに登録する（`src/data/products.json`から生成） |
| `db/migrations/` | D1のテーブル定義 |
| `db/seed/products.sql` | D1に入れる商品と在庫（`src/data/products.json`から生成） |
| `wrangler.jsonc` | Cloudflare Workersの設定 |
| `AGENTS.md` | AIに渡す、コードの書き方のルール。言語やフレームワークごとのルールは`docs/typescript.md`など |
| `docs/specification.md` | 仕様書 |
| `docs/design.md` | スタッフ画面の見た目の決まり（ほかの2つのデモアプリと共通） |
| `docs/api.md` | APIの仕様 |
| `docs/chatflow-design.md` | チャットフローの設計 |
| `docs/dify-setup.md` | Difyの画面での設定手順（ナレッジの作成、DSLの読み込み） |
| `docs/slack-setup.md` | Slack通知の設定手順（デモでは未設定）と、毎日のデータの初期化 |
| `docs/test-questions.md` | ボットの動作確認に使う質問と、期待する答え |

## 開発

Node.js 24以上で動かします。

```sh
npm install
cp .dev.vars.example .dev.vars   # ローカル用の設定（シークレットなど）
npm run db:migrate:local         # ローカルのD1にテーブルを作る
npm run db:seed:local            # 商品と在庫を入れる
npm run db:dummy:local           # ダッシュボード用のダミーの会話ログと問い合わせを入れる
npm run dev                      # http://localhost:3000
```

管理画面は`http://localhost:3000/admin`です。デモ用のIDとパスワードは、ログイン画面に表示しています（`src/lib/demo-account.ts`）。ログイン状態は署名付きのクッキーで持ち、署名の鍵は`API_SECRET`から作ります。

| コマンド | 内容 |
| --- | --- |
| `npm test` | ユニットのテスト（下の「テスト」） |
| `npm run format` | Prettierで整形する |
| `npm run typecheck`・`npm run lint` | 型チェックとESLint |
| `npm run preview` | Cloudflare Workersと同じ環境でローカル実行する |
| `npm run deploy` | Cloudflare Workersにデプロイする |
| `npm run generate:products` | `src/data/products.json`からナレッジとシードSQLを作り直す |
| `npm run build:dify` | プロンプトとコードノードから、DifyのDSL（`dify/inquiry-bot.yml`）を作り直す |
| `npm run db:dummy:local`・`npm run db:dummy:remote` | 今日を基準に、直近30日分のダミーの会話ログと問い合わせを作って入れる（今ある問い合わせと会話ログは消える） |
| `npm run smoke` | デプロイしたAPIの動作確認（`BASE_URL`と`API_SECRET`を指定） |

## テスト

| 種類 | コマンド | ツール | 確かめていること |
| --- | --- | --- | --- |
| 静的解析 | `npm run typecheck`・`npm run lint` | TypeScript、ESLint | 型エラーと書き方のルール |
| ユニット | `npm test` | Node.jsのテストランナー（`node --test`） | 営業日と返答期限の計算、入力チェック、商品の探し方、分類、受付番号の採番、ログインのクッキー、ダッシュボードの集計、ダミーデータと毎日の初期化、Slack通知の中身、色見本、DifyのコードノードとDSL |
| カバレッジ | `npm run test:coverage` | Node.jsのカバレッジ機能 | ユニットのテストが通った行・分岐の割合 |
| API結合 | `npm run test:api` | Node.jsのテストランナー＋開発サーバー＋ローカルのD1 | 3つのAPIの認証（401）、入力チェック（400）、在庫の検索、問い合わせと会話ログがD1に保存されること |
| E2E・アクセシビリティ | `npm run test:e2e` | Playwright、axe | ショップのページ（PCとスマホの幅）とチャットの開き方、管理画面のログイン・一覧・詳細の保存・ダッシュボード、各画面のアクセシビリティ（WCAG 2.2のレベルAA） |

- `npm test`は、`src/scripts/module-hooks.ts`で`@/`の別名などを解決してから動かします。
- API結合とE2Eは、開発サーバー（`npm run dev`）が動いている状態で実行します。API結合は`.dev.vars`の`API_SECRET`を使います。
- E2Eを初めて動かすときは、`npx playwright install chromium`でブラウザを入れます。
- API結合とE2EはローカルのD1に書き込むので、終わったら`npm run db:dummy:local`でダミーデータに戻します。
- GitHubにpushすると、GitHub Actions（`.github/workflows/ci.yml`）で静的解析とユニットのテストが動きます。

## ダミーデータについて

ショップ名・ブランド名・商品・住所・電話番号・メールアドレスは、すべて架空のダミーです。実在の地名や連絡先は使っていません（住所は「東京都XXX」、メールは例示用のドメイン`example.com`）。
