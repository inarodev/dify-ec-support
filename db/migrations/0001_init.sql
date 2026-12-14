-- 最初のテーブル定義。日時はすべてUTCのISO 8601文字列（例：2026-12-16T02:00:00.000Z）で持ち、表示するときに日本時間に直す

-- 商品（在庫APIの参照先）。商品の詳しい説明はDifyのナレッジ側に持たせる
CREATE TABLE products (
  id TEXT PRIMARY KEY,            -- 品番（例：PF-001）
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  category TEXT NOT NULL,         -- トップス／ボトムス／アウター／小物
  item_type TEXT NOT NULL,        -- Tシャツ、シャツなど
  gender TEXT NOT NULL,           -- レディース／メンズ／ユニセックス
  price INTEGER NOT NULL          -- 税込の価格（円）
);

-- 在庫（システム上の在庫数。実店舗と共有しているため、実際の在庫とずれることがある）
CREATE TABLE stocks (
  product_id TEXT NOT NULL REFERENCES products (id),
  color TEXT NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity >= 0),
  PRIMARY KEY (product_id, color, size)
);

-- 人に引き継いだ問い合わせ（管理画面の一覧・詳細）
CREATE TABLE inquiries (
  id TEXT PRIMARY KEY,            -- 受付番号（例：Q-261216-001）
  conversation_id TEXT,           -- Difyの会話ID
  category TEXT NOT NULL,         -- 分類のコード（src/lib/categories.ts）
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('high', 'normal')),
  summary TEXT NOT NULL,          -- 内容の要約
  order_number TEXT,
  customer_name TEXT NOT NULL,
  contact_method TEXT NOT NULL CHECK (contact_method IN ('email', 'phone')),
  contact_value TEXT NOT NULL,    -- メールアドレスか電話番号
  preferred_time TEXT,            -- 電話がつながりやすい時間帯
  product_id TEXT,                -- 在庫確認・入荷のお知らせのときの商品
  color TEXT,
  size TEXT,
  system_stock INTEGER,           -- 受け付けた時点のシステム上の在庫数
  received_at TEXT NOT NULL,
  due_at TEXT NOT NULL,           -- 返答期限
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'on_hold', 'done')),
  hold_reason TEXT CHECK (hold_reason IN ('waiting_customer', 'waiting_store', 'waiting_brand', 'other')),
  hold_note TEXT,                 -- 保留理由が「その他」のときのメモ
  contact_record TEXT CHECK (contact_record IN ('emailed', 'called')),
  stock_result TEXT CHECK (stock_result IN ('secured', 'sold_in_store', 'reserved_item')),
  staff_memo TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX inquiries_received_at ON inquiries (received_at);
CREATE INDEX inquiries_status_due_at ON inquiries (status, due_at);

-- すべての会話の分類と結果（ダッシュボード）。1会話1行で、会話IDごとに上書きする
CREATE TABLE conversation_logs (
  conversation_id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('resolved', 'handed_off')),
  turns INTEGER NOT NULL DEFAULT 1, -- この会話でボットが答えた回数
  started_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX conversation_logs_started_at ON conversation_logs (started_at);
