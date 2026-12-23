// 問い合わせのステータスなどの値と表示名、管理画面で目立たせる条件。
// 何もimportしない（Node.jsで直接動くscripts/seed-dummy.tsや、ブラウザで動く入力フォームからも読み込めるようにするため）。

export const STATUSES = {
  open: "未対応",
  in_progress: "対応中",
  on_hold: "保留",
  done: "対応済み",
} as const;
export type Status = keyof typeof STATUSES;

export const HOLD_REASONS = {
  waiting_customer: "お客さまの返事待ち",
  waiting_store: "店舗の確認待ち",
  waiting_brand: "メーカー・ブランドへの確認待ち",
  other: "その他",
} as const;
export type HoldReason = keyof typeof HOLD_REASONS;

/** お客さまへの連絡方法 */
export const CONTACT_METHODS = {
  email: "メール",
  phone: "電話",
} as const;
export type ContactMethod = keyof typeof CONTACT_METHODS;

export const CONTACT_RECORDS = {
  emailed: "メール送信済み",
  called: "電話済み",
} as const;
export type ContactRecord = keyof typeof CONTACT_RECORDS;

// 在庫確認・入荷のお知らせで、店舗を確認した結果
export const STOCK_RESULTS = {
  secured: "確保済み",
  sold_in_store: "店舗で販売済み",
  reserved_item: "取り置き分だった",
} as const;
export type StockResult = keyof typeof STOCK_RESULTS;

/** 期限まで、この時間を切ったら「期限が近い」として目立たせる */
export const DUE_SOON_MS = 24 * 60 * 60 * 1000;

export type Urgency = {
  /** overdue：期限切れ、soon：期限が近い、null：目立たせない */
  level: "overdue" | "soon" | null;
  /** 保留のまま、期限切れか期限が近い */
  heldTooLong: boolean;
  /** 期限までの残り（ミリ秒）。期限切れなら負の数 */
  remainingMs: number;
};

/** 対応済みでない問い合わせを、期限で目立たせるかを決める */
export function urgencyOf(
  inquiry: { status: Status; due_at: string },
  now: Date,
): Urgency {
  const remainingMs = Date.parse(inquiry.due_at) - now.getTime();
  if (inquiry.status === "done")
    return { level: null, heldTooLong: false, remainingMs };
  const level =
    remainingMs < 0 ? "overdue" : remainingMs <= DUE_SOON_MS ? "soon" : null;
  return {
    level,
    heldTooLong: inquiry.status === "on_hold" && level !== null,
    remainingMs,
  };
}

/** 「あと3時間」「2時間超過」「3日超過」のような、期限までの残りの言い方（48時間以上は日数にする） */
export function remainingLabel(remainingMs: number): string {
  const minutes = Math.floor(Math.abs(remainingMs) / 60000);
  const hours = Math.floor(minutes / 60);
  const text =
    hours >= 48
      ? `${Math.floor(hours / 24)}日`
      : hours >= 1
        ? `${hours}時間`
        : `${minutes}分`;
  return remainingMs < 0 ? `${text}超過` : `あと${text}`;
}

/** 一覧の並び：対応済みでないものを期限が近い順に、対応済みは受付が新しい順にあとへ */
export function compareForList(
  a: { status: Status; due_at: string; received_at: string },
  b: { status: Status; due_at: string; received_at: string },
): number {
  const doneA = a.status === "done";
  const doneB = b.status === "done";
  if (doneA !== doneB) return doneA ? 1 : -1;
  if (!doneA) return a.due_at.localeCompare(b.due_at);
  return b.received_at.localeCompare(a.received_at);
}
