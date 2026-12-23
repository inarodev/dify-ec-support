export const STATUSES = {
  open: "未対応",
  in_progress: "対応中",
  on_hold: "保留",
  done: "対応済み",
} as const;
export type Status = keyof typeof STATUSES;

/** 一覧の絞り込み */
export const INQUIRY_FILTERS = {
  active: "対応が必要",
  ...STATUSES,
  all: "すべて",
} as const;
export type InquiryFilter = keyof typeof INQUIRY_FILTERS;

export function matchesFilter(filter: InquiryFilter, status: Status): boolean {
  if (filter === "all") return true;
  return filter === "active" ? status !== "done" : status === filter;
}

export const HOLD_REASONS = {
  waiting_customer: "お客さまの返事待ち",
  waiting_store: "店舗の確認待ち",
  waiting_brand: "メーカー・ブランドへの確認待ち",
  other: "その他",
} as const;
export type HoldReason = keyof typeof HOLD_REASONS;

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

export const STOCK_RESULTS = {
  secured: "確保済み",
  sold_in_store: "店舗で販売済み",
  reserved_item: "取り置き分だった",
} as const;
export type StockResult = keyof typeof STOCK_RESULTS;

const DUE_SOON_MS = 24 * 60 * 60 * 1000;

export type Urgency = {
  level: "overdue" | "soon" | null;
  /** 保留のまま、期限切れか期限が近い */
  heldTooLong: boolean;
  /** 期限までの残り（ミリ秒）。期限切れなら負の数 */
  remainingMs: number;
};

function levelOf(remainingMs: number): Urgency["level"] {
  if (remainingMs < 0) return "overdue";
  return remainingMs <= DUE_SOON_MS ? "soon" : null;
}

export function urgencyOf(
  inquiry: { status: Status; due_at: string },
  now: Date,
): Urgency {
  const remainingMs = Date.parse(inquiry.due_at) - now.getTime();
  if (inquiry.status === "done") {
    return { level: null, heldTooLong: false, remainingMs };
  }
  const level = levelOf(remainingMs);
  return {
    level,
    heldTooLong: inquiry.status === "on_hold" && level !== null,
    remainingMs,
  };
}

function durationLabel(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  const hours = Math.floor(minutes / 60);
  if (hours >= 48) return `${Math.floor(hours / 24)}日`;
  return hours >= 1 ? `${hours}時間` : `${minutes}分`;
}

export function remainingLabel(remainingMs: number): string {
  const duration = durationLabel(Math.abs(remainingMs));
  return remainingMs < 0 ? `${duration}超過` : `あと${duration}`;
}

type Sortable = { status: Status; due_at: string; received_at: string };

/** 対応済みでないものを期限が近い順に、対応済みは受付が新しい順でその後ろに並べる */
export function compareForList(a: Sortable, b: Sortable): number {
  const isDoneA = a.status === "done";
  const isDoneB = b.status === "done";
  if (isDoneA !== isDoneB) return isDoneA ? 1 : -1;
  if (!isDoneA) return a.due_at.localeCompare(b.due_at);
  return b.received_at.localeCompare(a.received_at);
}
