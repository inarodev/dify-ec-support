import { toJst } from "@/lib/business-days";
import type { Priority } from "@/lib/categories";
import { formatInquiryId, inquiryIdPrefix } from "@/lib/inquiry-id";
import type { InquiryRecord, NewInquiry } from "@/schemas/inquiry";

export type InquiryToInsert = NewInquiry & {
  priority: Priority;
  received_at: string;
  due_at: string;
};

const MAX_ATTEMPTS = 3;

const INSERT_SQL = `
  INSERT INTO inquiries (
    id, conversation_id, category, priority, summary, order_number, customer_name,
    contact_method, contact_value, preferred_time, product_id, color, size, system_stock,
    received_at, due_at, updated_at
  ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?15)
`;

const UPDATE_SQL = `
  UPDATE inquiries SET
    status = ?2, hold_reason = ?3, hold_note = ?4, contact_record = ?5,
    stock_result = ?6, staff_memo = ?7, updated_at = ?8
  WHERE id = ?1
`;

/** 受付番号を採番して保存し、受付番号を返す */
export async function insertInquiry(
  db: D1Database,
  inquiry: InquiryToInsert,
): Promise<string> {
  const { dateKey } = toJst(new Date(inquiry.received_at));
  const prefix = inquiryIdPrefix(dateKey);

  // 同時に受け付けて番号がぶつかることがあるので、番号を取り直してやり直す
  for (let attempt = 1; ; attempt++) {
    const last = await db
      .prepare(
        "SELECT id FROM inquiries WHERE id LIKE ?1 ORDER BY id DESC LIMIT 1",
      )
      .bind(`${prefix}%`)
      .first<{ id: string }>();
    const seq = last ? Number(last.id.slice(prefix.length)) + 1 : 1;
    const id = formatInquiryId(dateKey, seq);

    try {
      // D1はundefinedを受け付けないので、値がない項目はnullにする
      await db
        .prepare(INSERT_SQL)
        .bind(
          id,
          inquiry.conversation_id ?? null,
          inquiry.category,
          inquiry.priority,
          inquiry.summary,
          inquiry.order_number ?? null,
          inquiry.customer_name,
          inquiry.contact_method,
          inquiry.contact_value,
          inquiry.preferred_time ?? null,
          inquiry.product_id ?? null,
          inquiry.color ?? null,
          inquiry.size ?? null,
          inquiry.system_stock ?? null,
          inquiry.received_at,
          inquiry.due_at,
        )
        .run();
      return id;
    } catch (error) {
      const isDuplicate = String(error).includes("UNIQUE");
      if (!isDuplicate || attempt >= MAX_ATTEMPTS) throw error;
    }
  }
}

export async function updateInquiry(
  db: D1Database,
  id: string,
  record: InquiryRecord,
): Promise<void> {
  await db
    .prepare(UPDATE_SQL)
    .bind(
      id,
      record.status,
      record.hold_reason,
      record.hold_note,
      record.contact_record,
      record.stock_result,
      record.staff_memo,
      new Date().toISOString(),
    )
    .run();
}
