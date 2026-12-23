// 問い合わせ（inquiriesテーブル）の1行の型と、受付番号の形。
// 管理画面とダミーデータの両方で使う。scripts/seed-dummy.tsがNode.jsで直接読み込むので、importは拡張子.tsまで書く
import type { CategoryCode, Priority } from "@/lib/categories";
import type {
  ContactMethod,
  ContactRecord,
  HoldReason,
  Status,
  StockResult,
} from "@/lib/inquiry-status";

export type InquiryRow = {
  id: string;
  conversation_id: string | null;
  category: CategoryCode;
  priority: Priority;
  summary: string;
  order_number: string | null;
  customer_name: string;
  contact_method: ContactMethod;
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

/** 管理画面で、スタッフが書き換えられる項目（対応の記録） */
export type InquiryUpdate = Pick<
  InquiryRow,
  | "status"
  | "hold_reason"
  | "hold_note"
  | "contact_record"
  | "stock_result"
  | "staff_memo"
>;

/** 受付番号の、連番より前の部分（例：Q-261216-）。dateKeyは受付日（日本時間のYYYY-MM-DD） */
export function inquiryIdPrefix(dateKey: string): string {
  return `Q-${dateKey.slice(2).replaceAll("-", "")}-`;
}

/** 受付番号は「Q-受付日（日本時間のYYMMDD）-その日の連番3桁」（例：Q-261216-001） */
export function formatInquiryId(dateKey: string, seq: number): string {
  return `${inquiryIdPrefix(dateKey)}${String(seq).padStart(3, "0")}`;
}
