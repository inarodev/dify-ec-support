// デモ用のダミーの会話ログと問い合わせを、実行した日を基準に作る。
// 固定の日付で作ると、日がたつにつれてグラフが空いていくため、毎回「今日までの直近の日数分」を作る。
// 同じ日に作れば同じ中身になる（乱数の種を日付から作るため）。手順7のCronでも、この関数でデータを戻す。
// importは拡張子.tsまで書く（Node.jsのテストでも、Next.jsのビルドでも読めるようにするため）
import { type Calendar, replyDue, toJst } from "./business-days.ts";
import { type CategoryCode, priorityOf } from "./categories.ts";
import type { ContactRecord, HoldReason, Status, StockResult } from "./inquiry-status.ts";

export type DummyProduct = { id: string; name: string; colors: string[]; sizes: string[] };

export type DummyLog = {
  conversation_id: string;
  category: CategoryCode;
  result: "resolved" | "handed_off";
  turns: number;
  started_at: string;
  updated_at: string;
};

export type DummyInquiry = {
  id: string;
  conversation_id: string;
  category: CategoryCode;
  priority: "high" | "normal";
  summary: string;
  order_number: string | null;
  customer_name: string;
  contact_method: "email" | "phone";
  contact_value: string;
  preferred_time: string | null;
  product_id: string | null;
  color: string | null;
  size: string | null;
  system_stock: number | null;
  received_at: string;
  due_at: string;
  status: Status;
  hold_reason: HoldReason | null;
  hold_note: string | null;
  contact_record: ContactRecord | null;
  stock_result: StockResult | null;
  staff_memo: string | null;
  updated_at: string;
};

/** 種から毎回同じ並びの乱数（0以上1未満）を作る（mulberry32） */
function randomFrom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOf(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** 重みの付いた候補から1つ選ぶ */
function pick<T>(random: () => number, items: readonly (readonly [T, number])[]): T {
  const total = items.reduce((sum, [, w]) => sum + w, 0);
  let r = random() * total;
  for (const [item, w] of items) {
    r -= w;
    if (r < 0) return item;
  }
  return items[items.length - 1]![0];
}

const pickOne = <T>(random: () => number, items: readonly T[]): T => items[Math.floor(random() * items.length)]!;

// 時間帯ごとの来やすさ（日本時間の0時〜23時）。昼休みと夜（20時〜23時）に多く、深夜・早朝は少ない
const HOUR_WEIGHTS = [3, 2, 1, 1, 1, 1, 1, 2, 4, 5, 6, 6, 9, 8, 6, 6, 6, 6, 7, 8, 10, 11, 10, 6];

// 分類の出やすさと、人に引き継ぐ割合
const CATEGORY_WEIGHTS: readonly (readonly [CategoryCode, number, number])[] = [
  ["faq", 30, 0],
  ["product", 15, 0],
  ["shipping_date", 10, 0],
  ["order_change", 8, 0.65],
  ["delivery_trouble", 7, 0.55],
  ["wrong_or_defective", 4, 0.8],
  ["return_exchange", 7, 0.35],
  ["stock", 8, 0.3],
  ["restock", 3, 0.3],
  ["account", 4, 0.25],
  ["complaint", 2, 0.45],
  ["other", 2, 0],
];

const SUMMARIES: Partial<Record<CategoryCode, string[]>> = {
  order_change: [
    "注文をキャンセルしたい",
    "届け先の住所を変更したい",
    "ラッピングを追加したい",
    "2つの注文をまとめて送ってほしい",
    "配達日を変更したい",
  ],
  delivery_trouble: ["注文した商品がまだ届かない", "追跡番号がわからない", "不在で受け取れず、再配達の方法を知りたい"],
  wrong_or_defective: [
    "Mサイズを注文したがLサイズが届いた",
    "届いたニットに穴が開いていた",
    "注文と違う色の商品が届いた",
    "付属のベルトが入っていなかった",
  ],
  return_exchange: ["着てみたら大きかったので、小さいサイズに交換したい", "イメージと違ったので返品したい"],
  account: ["パスワードを再設定してもログインできない", "注文の確認メールが届かない", "クーポンが使えない"],
  complaint: [
    "購入した翌日にセール価格になった。差額を返してほしい",
    "前の問い合わせの返事が遅い",
    "大きいサイズをもっと増やしてほしい",
  ],
};

// ダミーの名前（架空）
const NAMES = [
  "山田花子",
  "佐藤一郎",
  "鈴木美咲",
  "高橋健太",
  "田中由美",
  "伊藤翔",
  "渡辺さくら",
  "中村大輔",
  "小林葵",
  "加藤拓海",
  "吉田結衣",
  "山本陽介",
];
const PREFERRED_TIMES = ["平日の夕方", "平日の昼休み（12時〜13時）", "18時以降", "午前中"];
const MEMOS = ["お客さまと電話で確認済み", "倉庫に確認のうえ連絡した", "次回の入荷予定を案内した", "交換品の発送手配済み"];

const HOUR = 60 * 60 * 1000;

function addDays(dateKey: string, days: number): string {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * 期限と今の時刻から、それらしいステータスを決める。
 * 期限から2日以上たったものはすべて対応済み（古いものが残っていると、対応していないショップに見えるため）。
 * 期限を過ぎたばかりのものは少しだけ残し、一覧の「期限切れ」の印が見えるようにする
 */
function statusFor(random: () => number, dueAt: number, now: number): Status {
  if (dueAt < now - 2 * 24 * HOUR) return "done";
  if (dueAt < now) {
    return pick(random, [
      ["done", 80],
      ["in_progress", 8],
      ["on_hold", 8],
      ["open", 4],
    ] as const);
  }
  return pick(random, [
    ["open", 50],
    ["in_progress", 25],
    ["on_hold", 15],
    ["done", 10],
  ] as const);
}

/**
 * 今日（日本時間）を含む直近days日分のダミーデータを作る。今の時刻より後の会話は作らない。
 * 会話IDは「dummy-」で始める（Difyの本物の会話と見分けるため）
 */
export function generateDummyData(options: {
  now: Date;
  days: number;
  calendar: Calendar;
  products: DummyProduct[];
}): { logs: DummyLog[]; inquiries: DummyInquiry[] } {
  const { now, days, calendar, products } = options;
  const today = toJst(now).dateKey;
  const random = randomFrom(seedOf(today));
  const logs: DummyLog[] = [];
  const pending: Omit<DummyInquiry, "id">[] = [];

  for (let offset = days - 1; offset >= 0; offset--) {
    const dateKey = addDays(today, -offset);
    const weekday = new Date(`${dateKey}T00:00:00Z`).getUTCDay();
    // 土日は少し多め
    const count = weekday === 0 || weekday === 6 ? 18 + Math.floor(random() * 11) : 12 + Math.floor(random() * 11);

    for (let n = 1; n <= count; n++) {
      const hour = pick(
        random,
        HOUR_WEIGHTS.map((w, h) => [h, w] as const),
      );
      const minute = Math.floor(random() * 60);
      // 日本時間のdateKeyのhour時minute分を、UTCの時刻にする
      const startedAt = Date.parse(`${dateKey}T00:00:00Z`) + (hour - 9) * HOUR + minute * 60 * 1000;
      if (startedAt > now.getTime()) continue;

      const [category, , handoffRate] = pick(
        random,
        CATEGORY_WEIGHTS.map((c) => [c, c[1]] as const),
      );
      const handedOff = random() < handoffRate;
      const turns = handedOff ? 3 + Math.floor(random() * 4) : 1 + Math.floor(random() * 3);
      const updatedAt = Math.min(startedAt + turns * (40 + Math.floor(random() * 80)) * 1000, now.getTime());
      const conversationId = `dummy-${dateKey}-${String(n).padStart(2, "0")}`;

      logs.push({
        conversation_id: conversationId,
        category,
        result: handedOff ? "handed_off" : "resolved",
        turns,
        started_at: new Date(startedAt).toISOString(),
        updated_at: new Date(updatedAt).toISOString(),
      });
      if (handedOff) pending.push(makeInquiry(random, { category, conversationId, receivedAt: updatedAt, now, calendar, products }));
    }
  }

  return { logs, inquiries: numberInquiries(pending) };
}

function makeInquiry(
  random: () => number,
  input: {
    category: CategoryCode;
    conversationId: string;
    receivedAt: number;
    now: Date;
    calendar: Calendar;
    products: DummyProduct[];
  },
): Omit<DummyInquiry, "id"> {
  const { category, conversationId, receivedAt, now, calendar, products } = input;
  const due = replyDue(calendar, new Date(receivedAt));
  const dueAt = Date.parse(due.dueAt);
  const status = statusFor(random, dueAt, now.getTime());

  const name = pickOne(random, NAMES);
  const method = random() < 0.55 ? "email" : "phone";
  const contactValue =
    method === "email"
      ? `customer${String(Math.floor(random() * 900) + 100)}@example.com`
      : `090-0000-${String(Math.floor(random() * 9000) + 1000)}`;

  // 在庫確認・入荷は商品を決め、要約にも入れる
  const withProduct = category === "stock" || category === "restock";
  const product = withProduct ? pickOne(random, products) : null;
  const color = product ? pickOne(random, product.colors) : null;
  const size = product ? pickOne(random, product.sizes) : null;
  const summary = product
    ? category === "stock"
      ? `${product.name}（${product.id}）の${color}・${size}の在庫を確認したい`
      : `${product.name}（${product.id}）の${color}・${size}が入荷したら知らせてほしい`
    : pickOne(random, SUMMARIES[category] ?? ["問い合わせ"]);

  const needsOrder = ["order_change", "delivery_trouble", "wrong_or_defective", "return_exchange"].includes(category);
  const holdReason: HoldReason | null =
    status === "on_hold"
      ? pick(random, [
          ["waiting_customer", 4],
          ["waiting_store", 3],
          ["waiting_brand", 2],
          ["other", 1],
        ] as const)
      : null;
  const done = status === "done";
  const updatedAt = done ? Math.min(receivedAt + (2 + Math.floor(random() * 20)) * HOUR, now.getTime()) : receivedAt;

  return {
    conversation_id: conversationId,
    category,
    priority: priorityOf(category),
    summary,
    order_number: needsOrder ? `A-${1000 + Math.floor(random() * 9000)}` : null,
    customer_name: name,
    contact_method: method,
    contact_value: contactValue,
    preferred_time: method === "phone" ? pickOne(random, PREFERRED_TIMES) : null,
    product_id: product?.id ?? null,
    color,
    size,
    system_stock: product ? (category === "stock" ? 1 + Math.floor(random() * 3) : 0) : null,
    received_at: new Date(receivedAt).toISOString(),
    due_at: due.dueAt,
    status,
    hold_reason: holdReason,
    hold_note: holdReason === "other" ? "配送業者に調査を依頼中" : null,
    contact_record: done ? (method === "email" ? "emailed" : "called") : null,
    stock_result:
      done && category === "stock"
        ? pick(random, [
            ["secured", 6],
            ["sold_in_store", 3],
            ["reserved_item", 1],
          ] as const)
        : null,
    staff_memo: done && random() < 0.5 ? pickOne(random, MEMOS) : null,
    updated_at: new Date(updatedAt).toISOString(),
  };
}

/** 受付番号を、受付日（日本時間）ごとに受け付けた順で振る（例：Q-261216-001） */
function numberInquiries(items: Omit<DummyInquiry, "id">[]): DummyInquiry[] {
  const sorted = [...items].sort((a, b) => a.received_at.localeCompare(b.received_at));
  const counters = new Map<string, number>();
  return sorted.map((item) => {
    const day = toJst(new Date(item.received_at)).dateKey.slice(2).replaceAll("-", "");
    const next = (counters.get(day) ?? 0) + 1;
    counters.set(day, next);
    return { id: `Q-${day}-${String(next).padStart(3, "0")}`, ...item };
  });
}

const sqlValue = (value: string | number | null): string =>
  value === null ? "NULL" : typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`;

function insertSql(table: string, rows: Record<string, string | number | null>[]): string[] {
  return rows.map((row) => {
    const columns = Object.keys(row);
    return `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map((c) => sqlValue(row[c]!)).join(", ")});`;
  });
}

/**
 * 問い合わせと会話ログを、すべて消してからダミーデータに入れ替えるSQL。
 * デモは毎日この状態に戻す（閲覧者が書き込んだ内容や、テストで入った問い合わせも消える）
 */
export function toReplaceSql(data: { logs: DummyLog[]; inquiries: DummyInquiry[] }): string[] {
  return [
    "DELETE FROM inquiries;",
    "DELETE FROM conversation_logs;",
    ...insertSql("conversation_logs", data.logs),
    ...insertSql("inquiries", data.inquiries),
  ];
}
