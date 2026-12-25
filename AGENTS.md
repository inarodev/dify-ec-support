# SAMPLE SELECT SHOPの問い合わせボット

架空のアパレルセレクトショップの問い合わせ対応を、Difyのチャットボットで自動化するデモ。ショップのページ、スタッフの管理画面、Difyから呼ぶAPIを、1つのNext.jsにまとめてCloudflare Workersで公開する。

## 最初に読むもの

計画やコードを書く前に、必ず全部読む。会話が要約されて中身が手元にないときは、もう一度読む。

- どの案件でも：`docs/typescript.md`、`docs/markup.md`、`docs/tailwind.md`
- Next.jsの案件：`docs/nextjs.md`、`docs/react.md`
- Astroの案件：`docs/astro.md`（Reactの部品を使うときは`docs/react.md`も）
- 資料：`docs/specification.md`（仕様）、`docs/design.md`（スタッフ画面の見た目。3つのアプリで共通）、`docs/api.md`（Difyから呼ぶAPI）、`docs/chatflow-design.md`（チャットフロー）

資料とルールが食い違うときは、資料を優先する。

## コマンド

- 開発：`npm run dev`
- 整形：`npm run format`
- 確認：`npm run lint`、`npm run typecheck`、`npm run build`、`npm test`
- 開発サーバーを動かして確認：`npm run test:api`、`npm run test:e2e`

ないコマンドは、`docs/nextjs.md`か`docs/astro.md`の「土台」を見て最初に足す。

## 作業のルール

- 新しいファイルを作る前に、似た部品や関数がないか探す
- ライブラリの追加（ルールに出てくるものは除く）、階層の変更、頼まれていないリファクタリングは、始める前にユーザーに聞く
- 既存の書き方とルールが食い違うときは、勝手に統一せず、ユーザーに聞く
- ルールどおりに書くとエラーになるときは、入っている版の公式ドキュメントに合わせて直し、完了の報告で伝える
- パッケージはnpmで入れる。pnpm・yarn・bunは使わない
- 終わったら「整形」を実行し、「確認」のコマンドをすべて通す

## Gitと点検

- 作業は`develop`ブランチで行う（なければ`main`から作る）。`main`には直接コミットしない。案件でブランチの決まりがあるときは、そちらに従う
- リポジトリやコミットがまだないときは、土台を作る前に`git init -b main`し、ルールと資料だけを`chore: ルールと資料を追加`で`main`にコミットしてから`develop`を作る（`main`への直接のコミットは、この1回だけ）
- 部品やセクションが1つできるごとに、「整形」と`lint`・`typecheck`を通してコミットし、それから次を書く。まとめて書いて、あとで分けない
- コミットメッセージは「種類: 内容」の1行で、内容は日本語で書く（`feat: お知らせ一覧を追加`）。種類は`feat`・`fix`・`style`・`refactor`・`docs`・`chore`から選ぶ
- ページが1つできるごとに、「最初に読むもの」の`docs/`を開いて読み直し（覚えていても省かない）、そのページのコードがルールどおりかを点検して、違う所を直す。送信完了や404のような小さいページは、次のページとまとめてよい
- サブエージェントが使えるなら、`docs/`を全部読んでから点検するように伝えて、点検を任せる
- pushと`main`へのマージは、頼まれたときだけ行う

## コードの置き方

- コードは必ずTypeScriptで書く（`.ts`・`.tsx`・`.astro`）。`.js`・`.jsx`は作らない。例外は、ツールが求める設定ファイル（`eslint.config.mjs`など）だけ
- コードは`src/`の中に置く。外に置くのは、設定ファイル、`public/`、`.env`だけ
- フォルダは、必要になったものだけ作る

## このプロジェクトだけの決まり

- UIライブラリ：スタッフ画面はshadcn/ui（Base UI版）。グラフだけRecharts。入れ方・寸法・色は`docs/design.md`に従う。`src/components/ui/`のshadcn/uiの部品は公式の書き方のまま残し、`docs/`の書き方のルールに合わせて書き換えない
- `docs/design.md`にない部品（`radio-group`・`table`・`collapsible`）も、同じ決まりで直して使う
- ショップのページは`docs/design.md`の対象外で、shadcn/uiを使わない。書体と文字の大きさは、`ShopFrame`の`data-theme="shop"`と`globals.css`で切り替える
- 書体は`src/app/layout.tsx`でなく、スタッフ画面は`src/app/admin/layout.tsx`、ショップは`ShopFrame`で読み込む（日本語の書体は重いので、もう一方のページに読み込ませない）。日本語の書体には`preload: false`を付ける（ないと、`subsets`が`latin`だけでも、使わない字まで先読みされる）
- `"use cache"`と`cacheComponents`は使わない。公開先のCloudflare（OpenNext）がまだ完全には対応していない。管理画面のデータはDifyと毎日の初期化でいつでも変わるので、毎回DBから読む
- ショップとスタッフ画面でページの枠が違うので、`<header>`・`<main>`・`<footer>`は`src/app/layout.tsx`でなく、`(shop)`・`admin/(staff)`・`admin/login`のそれぞれの`layout.tsx`に置く
- デザインのデータはない。`docs/design.md`と今の見た目を正とし、変えるときは報告する。セクションに英語の見出しは付けない（404とエラーのページには付ける）
- 全ページがnoindexなので、`sitemap.ts`は空の一覧を返す
- `dify/`には、Difyに読み込ませるものだけを置く（プロンプト、コードノードのJavaScript、生成したDSL）。コードノードはDifyがJavaScriptしか動かせないので`.js`のままにする。整形すると中身が変わり、Difyへの読み込み直しが要るので、`dify/`は整形しない
- `dify/prompts/`・`dify/code/`・`knowledge/`を変えたら`npm run build:dify`でDSLを作り直し、Difyへの読み込み直しが要ることを報告する
- 商品と在庫は`src/data/products.json`が元。変えたら`npm run generate:products`で作り直す
- リポジトリは公開する。シークレットと実在の個人情報を入れない。ダミーは、住所は「東京都XXX」、電話は`03-XXXX-XXXX`、メールは`example.com`にする

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
