import type { CategoryCode } from "@/lib/categories";
import type {
  ContactMethod,
  ContactRecord,
  HoldReason,
  Status,
  StockResult,
} from "@/lib/inquiry-status";
import type { NewInquiry } from "@/schemas/inquiry";

export type Priority = "high" | "normal";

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

/** 受け付けた問い合わせに、保存するときの値を足したもの */
export type InquiryToInsert = NewInquiry & {
  priority: Priority;
  received_at: string;
  due_at: string;
};

export type Urgency = {
  level: "overdue" | "soon" | null;
  /** 保留のまま、期限切れか期限が近い */
  heldTooLong: boolean;
  /** 期限までの残り（ミリ秒）。期限切れなら負の数 */
  remainingMs: number;
};
