import {
  addDays,
  isWeekend,
  jstToIso,
  replyDue,
  toJst,
} from "@/lib/business-days";
import { type CategoryCode, hasProduct, priorityOf } from "@/lib/categories";
import { formatInquiryId } from "@/lib/inquiry-id";
import type { Status, StockResult, HoldReason } from "@/lib/inquiry-status";
import type { LogResult } from "@/schemas/conversation-log";
import type { InquiryRow } from "@/types/inquiry";
import type { Calendar } from "@/types/calendar";

/** ダッシュボードのグラフに空いた日が出ないよう、集計する日数にも同じ値を使う */
export const DEMO_DAYS = 30;

export type DummyProduct = {
  id: string;
  name: string;
  colors: string[];
  sizes: string[];
};

export type DummyLog = {
  conversation_id: string;
  category: CategoryCode;
  result: LogResult;
  turns: number;
  started_at: string;
  updated_at: string;
};

/** 種が同じなら毎回同じ並びになる乱数（mulberry32） */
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

function pick<T>(
  random: () => number,
  items: readonly (readonly [T, number])[],
): T {
  const total = items.reduce((sum, [, w]) => sum + w, 0);
  let r = random() * total;
  for (const [item, w] of items) {
    r -= w;
    if (r < 0) return item;
  }
  return items[items.length - 1][0];
}

const pickOne = <T>(random: () => number, items: readonly T[]): T =>
  items[Math.floor(random() * items.length)];

// 日本時間の0時〜23時。昼休みと夜に多くする
const HOUR_WEIGHTS = [
  3, 2, 1, 1, 1, 1, 1, 2, 4, 5, 6, 6, 9, 8, 6, 6, 6, 6, 7, 8, 10, 11, 10, 6,
];

// 分類、出やすさ、人に引き継ぐ割合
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
  delivery_trouble: [
    "注文した商品がまだ届かない",
    "追跡番号がわからない",
    "不在で受け取れず、再配達の方法を知りたい",
  ],
  wrong_or_defective: [
    "Mサイズを注文したがLサイズが届いた",
    "届いたニットに穴が開いていた",
    "注文と違う色の商品が届いた",
    "付属のベルトが入っていなかった",
  ],
  return_exchange: [
    "着てみたら大きかったので、小さいサイズに交換したい",
    "イメージと違ったので返品したい",
  ],
  account: [
    "パスワードを再設定してもログインできない",
    "注文の確認メールが届かない",
    "クーポンが使えない",
  ],
  complaint: [
    "購入した翌日にセール価格になった。差額を返してほしい",
    "前の問い合わせの返事が遅い",
    "大きいサイズをもっと増やしてほしい",
  ],
};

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
const PREFERRED_TIMES = [
  "平日の夕方",
  "平日の昼休み（12時〜13時）",
  "18時以降",
  "午前中",
];
const MEMOS = [
  "お客さまと電話で確認済み",
  "倉庫に確認のうえ連絡した",
  "次回の入荷予定を案内した",
  "交換品の発送手配済み",
];

const HOUR = 60 * 60 * 1000;

function statusFor(random: () => number, dueAt: number, now: number): Status {
  // 古いものが残っていると、対応していないショップに見えるため
  if (dueAt < now - 2 * 24 * HOUR) return "done";
  // 一覧の「期限切れ」の印が見えるように、期限を過ぎたばかりのものは少しだけ残す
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
 * 固定の日付だと、日がたつにつれてグラフが空いていくので、実行した日までの直近days日分を作る。
 * 乱数の種を日付から作るので、同じ日なら同じ中身になる
 */
export function generateDummyData(options: {
  now: Date;
  days: number;
  calendar: Calendar;
  products: DummyProduct[];
}): { logs: DummyLog[]; inquiries: InquiryRow[] } {
  const { now, days, calendar, products } = options;
  const today = toJst(now).dateKey;
  const random = randomFrom(seedOf(today));
  const logs: DummyLog[] = [];
  const pending: Omit<InquiryRow, "id">[] = [];

  for (let offset = days - 1; offset >= 0; offset--) {
    const dateKey = addDays(today, -offset);
    const count = (isWeekend(dateKey) ? 18 : 12) + Math.floor(random() * 11);

    for (let n = 1; n <= count; n++) {
      const hour = pick(
        random,
        HOUR_WEIGHTS.map((w, h) => [h, w] as const),
      );
      const minute = Math.floor(random() * 60);
      const startedAt = Date.parse(jstToIso(dateKey, hour, minute));
      if (startedAt > now.getTime()) continue;

      const [category, , handoffRate] = pick(
        random,
        CATEGORY_WEIGHTS.map((c) => [c, c[1]] as const),
      );
      const isHandedOff = random() < handoffRate;
      const turns = isHandedOff
        ? 3 + Math.floor(random() * 4)
        : 1 + Math.floor(random() * 3);
      const updatedAt = Math.min(
        startedAt + turns * (40 + Math.floor(random() * 80)) * 1000,
        now.getTime(),
      );
      // Difyの本物の会話と見分けられるように「dummy-」で始める
      const conversationId = `dummy-${dateKey}-${String(n).padStart(2, "0")}`;

      logs.push({
        conversation_id: conversationId,
        category,
        result: isHandedOff ? "handed_off" : "resolved",
        turns,
        started_at: new Date(startedAt).toISOString(),
        updated_at: new Date(updatedAt).toISOString(),
      });
      if (isHandedOff) {
        pending.push(
          makeInquiry(random, {
            category,
            conversationId,
            receivedAt: updatedAt,
            now,
            calendar,
            products,
          }),
        );
      }
    }
  }

  return { logs, inquiries: numberInquiries(pending) };
}

type ProductChoice = Pick<InquiryRow, "product_id" | "color" | "size"> & {
  summary: string;
};

function chooseProduct(
  random: () => number,
  category: CategoryCode,
  products: DummyProduct[],
): ProductChoice {
  if (!hasProduct(category)) {
    const summary = pickOne(random, SUMMARIES[category] ?? ["問い合わせ"]);
    return { product_id: null, color: null, size: null, summary };
  }
  const { id, name, colors, sizes } = pickOne(random, products);
  const color = pickOne(random, colors);
  const size = pickOne(random, sizes);
  const request =
    category === "stock" ? "の在庫を確認したい" : "が入荷したら知らせてほしい";
  const summary = `${name}（${id}）の${color}・${size}${request}`;
  return { product_id: id, color, size, summary };
}

function chooseHoldReason(random: () => number): HoldReason {
  return pick(random, [
    ["waiting_customer", 4],
    ["waiting_store", 3],
    ["waiting_brand", 2],
    ["other", 1],
  ] as const);
}

function chooseStockResult(random: () => number): StockResult {
  return pick(random, [
    ["secured", 6],
    ["sold_in_store", 3],
    ["reserved_item", 1],
  ] as const);
}

const ORDER_CATEGORIES: readonly CategoryCode[] = [
  "order_change",
  "delivery_trouble",
  "wrong_or_defective",
  "return_exchange",
];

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
): Omit<InquiryRow, "id"> {
  const { category, conversationId, receivedAt, now, calendar, products } =
    input;
  const due = replyDue(calendar, new Date(receivedAt));
  const dueAt = Date.parse(due.dueAt);
  const status = statusFor(random, dueAt, now.getTime());

  const name = pickOne(random, NAMES);
  const isEmail = random() < 0.55;
  const contactValue = isEmail
    ? `customer${String(Math.floor(random() * 900) + 100)}@example.com`
    : `090-0000-${String(Math.floor(random() * 9000) + 1000)}`;
  const { summary, ...product } = chooseProduct(random, category, products);
  const holdReason = status === "on_hold" ? chooseHoldReason(random) : null;
  const isDone = status === "done";
  const updatedAt = isDone
    ? Math.min(
        receivedAt + (2 + Math.floor(random() * 20)) * HOUR,
        now.getTime(),
      )
    : receivedAt;
  const orderNumber = ORDER_CATEGORIES.includes(category)
    ? `A-${1000 + Math.floor(random() * 9000)}`
    : null;
  const preferredTime = isEmail ? null : pickOne(random, PREFERRED_TIMES);
  const isStock = category === "stock";
  const stockQuantity = isStock ? 1 + Math.floor(random() * 3) : 0;
  const contactRecord = isEmail ? "emailed" : "called";

  return {
    conversation_id: conversationId,
    category,
    priority: priorityOf(category),
    summary,
    order_number: orderNumber,
    customer_name: name,
    contact_method: isEmail ? "email" : "phone",
    contact_value: contactValue,
    preferred_time: preferredTime,
    ...product,
    system_stock: product.product_id ? stockQuantity : null,
    received_at: new Date(receivedAt).toISOString(),
    due_at: due.dueAt,
    status,
    hold_reason: holdReason,
    hold_note: holdReason === "other" ? "配送業者に調査を依頼中" : null,
    contact_record: isDone ? contactRecord : null,
    stock_result: isDone && isStock ? chooseStockResult(random) : null,
    staff_memo: isDone && random() < 0.5 ? pickOne(random, MEMOS) : null,
    updated_at: new Date(updatedAt).toISOString(),
  };
}

function numberInquiries(items: Omit<InquiryRow, "id">[]): InquiryRow[] {
  const sorted = [...items].sort((a, b) =>
    a.received_at.localeCompare(b.received_at),
  );
  const counters = new Map<string, number>();
  return sorted.map((item) => {
    const day = toJst(new Date(item.received_at)).dateKey;
    const next = (counters.get(day) ?? 0) + 1;
    counters.set(day, next);
    return { id: formatInquiryId(day, next), ...item };
  });
}

function sqlValue(value: string | number | null): string {
  if (value === null) return "NULL";
  if (typeof value === "number") return String(value);
  return `'${value.replaceAll("'", "''")}'`;
}

function insertSql(
  table: string,
  rows: Record<string, string | number | null>[],
): string[] {
  return rows.map((row) => {
    const columns = Object.keys(row);
    return `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map((c) => sqlValue(row[c])).join(", ")});`;
  });
}

/** 閲覧者が書き込んだ内容も含めて、すべて消してから入れ直すSQL */
export function toReplaceSql(data: {
  logs: DummyLog[];
  inquiries: InquiryRow[];
}): string[] {
  return [
    "DELETE FROM inquiries;",
    "DELETE FROM conversation_logs;",
    ...insertSql("conversation_logs", data.logs),
    ...insertSql("inquiries", data.inquiries),
  ];
}
