// 管理画面で使う、問い合わせと会話ログの読み書き（D1）
import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { CategoryCode } from "@/lib/categories";
import { type Dashboard, type LogRow, summarize } from "@/lib/dashboard";
import type { ContactRecord, HoldReason, Status, StockResult } from "@/lib/inquiry-status";
import { shopCalendar } from "@/lib/shop-calendar";

export type InquiryRow = {
  id: string;
  conversation_id: string | null;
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

const db = () => getCloudflareContext().env.DB;

/** 一覧。直近60日に受け付けたものだけ（デモのデータは毎日作り直すので、それより古いものはない） */
export async function listInquiries(): Promise<InquiryRow[]> {
  const since = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
  const { results } = await db()
    .prepare("SELECT * FROM inquiries WHERE received_at >= ?1 ORDER BY received_at DESC")
    .bind(since)
    .all<InquiryRow>();
  return results;
}

export async function getInquiry(id: string): Promise<InquiryRow | null> {
  return db().prepare("SELECT * FROM inquiries WHERE id = ?1").bind(id).first<InquiryRow>();
}

export type InquiryUpdate = {
  status: Status;
  hold_reason: HoldReason | null;
  hold_note: string | null;
  contact_record: ContactRecord | null;
  stock_result: StockResult | null;
  staff_memo: string | null;
};

/** 対応の記録を保存する。見つからなければfalse */
export async function updateInquiry(id: string, update: InquiryUpdate): Promise<boolean> {
  const result = await db()
    .prepare(
      `UPDATE inquiries SET status = ?2, hold_reason = ?3, hold_note = ?4, contact_record = ?5,
         stock_result = ?6, staff_memo = ?7, updated_at = ?8
       WHERE id = ?1`,
    )
    .bind(
      id,
      update.status,
      update.hold_reason,
      update.hold_note,
      update.contact_record,
      update.stock_result,
      update.staff_memo,
      new Date().toISOString(),
    )
    .run();
  return result.meta.changes > 0;
}

/** ダッシュボード：直近30日の会話ログを集計する */
export async function loadDashboard(now: Date): Promise<Dashboard> {
  const since = new Date(now.getTime() - 31 * 24 * 60 * 60 * 1000).toISOString();
  const { results } = await db()
    .prepare("SELECT category, result, started_at FROM conversation_logs WHERE started_at >= ?1")
    .bind(since)
    .all<LogRow>();
  return summarize(results, now, 30, shopCalendar);
}
