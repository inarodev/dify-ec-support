// 管理画面で使う、問い合わせと会話ログの読み書き（D1）
import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { type Dashboard, type LogRow, summarize } from "@/lib/dashboard";
import { DEMO_DAYS } from "@/lib/dummy-data";
import type { InquiryRow, InquiryUpdate } from "@/lib/inquiry-row";
import { shopCalendar } from "@/lib/shop-calendar";

const DAY_MS = 24 * 60 * 60 * 1000;

const db = () => getCloudflareContext().env.DB;

/** 一覧。直近60日に受け付けたものだけ（デモのデータは毎日作り直すので、それより古いものはない） */
export async function listInquiries(): Promise<InquiryRow[]> {
  const since = new Date(Date.now() - 60 * DAY_MS).toISOString();
  const { results } = await db()
    .prepare(
      "SELECT * FROM inquiries WHERE received_at >= ?1 ORDER BY received_at DESC",
    )
    .bind(since)
    .all<InquiryRow>();
  return results;
}

export async function getInquiry(id: string): Promise<InquiryRow | null> {
  return db()
    .prepare("SELECT * FROM inquiries WHERE id = ?1")
    .bind(id)
    .first<InquiryRow>();
}

/** 対応の記録を保存する。見つからなければfalse */
export async function updateInquiry(
  id: string,
  update: InquiryUpdate,
): Promise<boolean> {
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

/** ダッシュボード：直近DEMO_DAYS日（日本時間の日付で区切る）の会話ログを集計する */
export async function loadDashboard(now: Date): Promise<Dashboard> {
  // 期間は日本時間の日付で区切るので、「今から24時間×日数」の範囲とはずれる。余裕を持って1日多めに読み、期間外の行はsummarizeで除く
  const since = new Date(
    now.getTime() - (DEMO_DAYS + 1) * DAY_MS,
  ).toISOString();
  const { results } = await db()
    .prepare(
      "SELECT category, result, started_at FROM conversation_logs WHERE started_at >= ?1",
    )
    .bind(since)
    .all<LogRow>();
  return summarize(results, now, DEMO_DAYS, shopCalendar);
}
