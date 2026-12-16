# API仕様

DifyのチャットフローからHTTPリクエストで呼ぶAPIです。実装は`src/app/api/`にあります。

## 共通

- 認証：ヘッダー`Authorization: Bearer <API_SECRET>`。Difyでは、HTTPリクエストの認証で「APIキー」「Bearer」を選び、APIキーにシークレットを入れる
- シークレットが違う、または未設定のときは`401 {"error":"unauthorized"}`
- 入力の誤りは`400`で、`details`にどの項目がなぜだめかを返す
- 省略できる項目は、送らなくても、空文字（`""`）でもよい（Difyで空の値が空文字になるため）
- 日時はUTCのISO 8601（例：`2026-12-16T02:00:00.000Z`）

## 在庫確認　GET /api/stock

商品・色・サイズから、システム上の在庫数を返します。実店舗と在庫を共有しているため、実際の在庫はスタッフが確認します。

| パラメーター | 必須 | 内容 |
| --- | --- | --- |
| `product` | ○ | 品番（`PF-001`）、商品名、「PLAINFOLDのクルーネックTシャツ」のような言い方 |
| `color` |  | 色。「黒」「紺」などのよくある言い方も受け付ける |
| `size` |  | サイズ。全角や「Mサイズ」「フリー」も受け付ける |

商品が1つに決まったとき（`200`）：

```json
{
  "found": true,
  "product": { "id": "PF-001", "name": "スビンコットン クルーネックTシャツ", "brand": "PLAINFOLD", "price": 7700 },
  "colors": ["ホワイト", "ブラック", "ネイビー"],
  "sizes": ["S", "M", "L", "XL"],
  "requested": { "color": "ブラック", "size": "M" },
  "color_offered": true,
  "size_offered": true,
  "items": [{ "color": "ブラック", "size": "M", "quantity": 0 }],
  "message": "スビンコットン クルーネックTシャツ（PF-001）のブラック・Mは、システム上の在庫がありません（0点）。",
  "note": "システム上の在庫数です。実店舗と在庫を共有しているため、実際の在庫はスタッフが確認してご連絡します。"
}
```

- 展開していない色・サイズを指定したときは、`color_offered`か`size_offered`が`false`になり、`message`に展開している色・サイズが入る
- 色やサイズを省略したときは、`items`に当てはまる組み合わせがすべて入る

商品が1つに決まらないとき（`200`）：

```json
{
  "found": false,
  "candidates": [
    { "id": "PF-001", "name": "スビンコットン クルーネックTシャツ", "brand": "PLAINFOLD" },
    { "id": "LW-001", "name": "ヘビーウェイト ビッグTシャツ", "brand": "LOFTWIDE" },
    { "id": "PT-001", "name": "コンパクト リブTシャツ", "brand": "PETALUNE" }
  ],
  "message": "「Tシャツ」に当てはまる商品が3点あります。どの商品か確認してください。"
}
```

## 問い合わせ登録　POST /api/inquiries

人に引き継ぐ問い合わせを保存し、受付番号と返答期限を返します。Slack通知をオンにしていれば、Slackにも通知します（`docs/slack-setup.md`。デモではオフ）。

| 項目 | 必須 | 内容 |
| --- | --- | --- |
| `category` | ○ | 分類。コード（`order_change`）でも日本語の名前（`注文の変更・キャンセル`）でもよい。人に引き継ぐ分類のみ |
| `summary` | ○ | 内容の要約（1000文字まで） |
| `customer_name` | ○ | 名前 |
| `contact_method` | ○ | `email`か`phone`（`メール`・`電話`でもよい） |
| `contact_value` | ○ | メールアドレスか電話番号（形をチェックする） |
| `conversation_id` |  | Difyの会話ID（`sys.conversation_id`） |
| `order_number` |  | 注文番号 |
| `preferred_time` |  | 電話がつながりやすい時間帯 |
| `product_id`・`color`・`size` |  | 在庫確認・入荷のお知らせのときの商品 |
| `system_stock` |  | 受け付けた時点のシステム上の在庫数（数値か数字の文字列） |

レスポンス（`201`）：

```json
{
  "inquiry_id": "Q-261219-001",
  "category": "order_change",
  "category_label": "注文の変更・キャンセル",
  "priority": "normal",
  "received_at": "2026-12-19T01:00:00.000Z",
  "due_at": "2026-12-21T09:00:00.000Z",
  "due_label": "翌営業日の12月21日（月）中",
  "after_hours": true,
  "reply_message": "受付番号Q-261219-001で承りました。翌営業日の12月21日（月）中に、担当者よりメールでご連絡します。"
}
```

- 受付番号は「Q-受付日（日本時間のYYMMDD）-その日の連番3桁」
- 返答期限：営業日の16時より前の受付は当日中、それ以降と休業日は翌営業日中（その日の18時）
- 優先度：誤配送・不良は`high`、それ以外は`normal`

## 会話ログ登録　POST /api/conversation-logs

ボットが答えるたびに呼びます。1会話1行にまとめ、ダッシュボードのグラフに使います。

| 項目 | 必須 | 内容 |
| --- | --- | --- |
| `conversation_id` | ○ | Difyの会話ID（`sys.conversation_id`） |
| `category` | ○ | 今回の分類。コードでも日本語の名前でもよい（`その他`も可） |
| `result` | ○ | `resolved`（ボットで解決）か`handed_off`（引き継ぎ）。日本語の`ボットで解決`・`引き継ぎ`でもよい |

レスポンス（`200`）：その会話の今の記録

```json
{ "conversation_id": "…", "category": "order_change", "result": "handed_off", "turns": 3, "started_at": "…", "updated_at": "…" }
```

- 結果：一度でも引き継いだら`handed_off`のまま
- 分類：引き継いだときはその分類。引き継ぎがなければ最初の分類（最初が`その他`なら、次に来た分類）

## 分類のコード

| コード | 名前 | 問い合わせ登録 |
| --- | --- | --- |
| `faq` | FAQ |  |
| `product` | 商品相談 |  |
| `shipping_date` | 発送日の確認 |  |
| `order_change` | 注文の変更・キャンセル | ○ |
| `delivery_trouble` | 配送トラブル | ○ |
| `wrong_or_defective` | 誤配送・不良 | ○ |
| `return_exchange` | 返品・交換 | ○ |
| `stock` | 在庫確認 | ○ |
| `restock` | 入荷・予約 | ○ |
| `account` | アカウント・システム | ○ |
| `complaint` | 要望・クレーム | ○ |
| `other` | その他 |  |
