// 問い合わせ（inquiries）の保存
import { toJst } from "@/lib/business-days";
import type { CategoryCode, Priority } from "@/lib/categories";
import { formatInquiryId, inquiryIdPrefix } from "@/lib/inquiry-row";
import type { ContactMethod } from "@/lib/inquiry-status";

export type NewInquiry = {
  conversationId?: string;
  category: CategoryCode;
  priority: Priority;
  summary: string;
  orderNumber?: string;
  customerName: string;
  contactMethod: ContactMethod;
  contactValue: string;
  preferredTime?: string;
  productId?: string;
  color?: string;
  size?: string;
  systemStock?: number;
  receivedAt: string;
  dueAt: string;
};

const INSERT_SQL = `
  INSERT INTO inquiries (
    id, conversation_id, category, priority, summary, order_number, customer_name,
    contact_method, contact_value, preferred_time, product_id, color, size, system_stock,
    received_at, due_at, updated_at
  ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?15)
`;

/**
 * 受付番号（例：Q-261216-001。形はinquiry-row.tsのformatInquiryId）を採番して保存し、受付番号を返す。
 * 同時に受け付けて番号がぶつかったときは、番号を取り直して最大3回まで試す。
 */
export async function insertInquiry(
  db: D1Database,
  inquiry: NewInquiry,
): Promise<string> {
  const dateKey = toJst(new Date(inquiry.receivedAt)).dateKey;
  const prefix = inquiryIdPrefix(dateKey);

  for (let attempt = 1; ; attempt++) {
    const last = await db
      .prepare(
        "SELECT id FROM inquiries WHERE id LIKE ?1 ORDER BY id DESC LIMIT 1",
      )
      .bind(`${prefix}%`)
      .first<{ id: string }>();
    const next = last ? Number(last.id.slice(prefix.length)) + 1 : 1;
    const id = formatInquiryId(dateKey, next);

    try {
      // D1はundefinedを受け付けないので、値がない項目はnullにして渡す（?? nullの部分）
      await db
        .prepare(INSERT_SQL)
        .bind(
          id,
          inquiry.conversationId ?? null,
          inquiry.category,
          inquiry.priority,
          inquiry.summary,
          inquiry.orderNumber ?? null,
          inquiry.customerName,
          inquiry.contactMethod,
          inquiry.contactValue,
          inquiry.preferredTime ?? null,
          inquiry.productId ?? null,
          inquiry.color ?? null,
          inquiry.size ?? null,
          inquiry.systemStock ?? null,
          inquiry.receivedAt,
          inquiry.dueAt,
        )
        .run();
      return id;
    } catch (error) {
      const duplicated = String(error).includes("UNIQUE");
      if (!duplicated || attempt >= 3) throw error;
    }
  }
}
