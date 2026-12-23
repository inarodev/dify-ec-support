import type { CategoryCode, Priority } from "@/lib/categories";
import type {
  ContactMethod,
  ContactRecord,
  HoldReason,
  Status,
  StockResult,
} from "@/lib/inquiry-status";

/** inquiriesテーブルの1行 */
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
